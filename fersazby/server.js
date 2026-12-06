// FérSazby: statický web + poptávka ověřená SMS kódem → e-mail poradkyni.
// Node + Express + nodemailer (náš mailcow). SMS přes BulkGate, v náhledu SMS_PROVIDER=log.
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const nodemailer = require('nodemailer');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);
// Host bereme jen z hlavičky Host (Cloudflare tunel předá původní); X-Forwarded-Host jde podvrhnout (audit 2. 12.).
const hostOf = (req) => String(req.headers.host || '').split(':')[0].toLowerCase();
app.use(express.json({ limit: '64kb' }));

const PORT = Number(process.env.PORT || 80);
const CANONICAL_HOST = process.env.CANONICAL_HOST || 'fersazby.cz';
const MAIL_TO = process.env.MAIL_TO || 'info@fersazby.cz';
const MAIL_FROM = process.env.MAIL_FROM || 'FérSazby <info@fersazby.cz>';
const SMS_PROVIDER = process.env.SMS_PROVIDER || 'log';         // log | bulkgate
const IS_PREVIEW = (h) => h !== CANONICAL_HOST && h !== 'www.' + CANONICAL_HOST;

app.use((req, res, next) => {
  if (hostOf(req) === 'www.' + CANONICAL_HOST) return res.redirect(301, `https://${CANONICAL_HOST}${req.originalUrl}`);
  if (IS_PREVIEW(hostOf(req))) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  next();
});

// Čisté adresy: /neco.html → /neco, /index → /, koncové lomítko pryč.
app.use((req, res, next) => {
  if (req.method !== 'GET') return next();
  const p = req.path;
  const qs = req.originalUrl.slice(p.length);
  if (/\/index(\.html)?$/.test(p)) return res.redirect(301, p.replace(/index(\.html)?$/, '') + qs);
  if (p.endsWith('.html')) return res.redirect(301, p.slice(0, -5) + qs);
  if (p.length > 1 && p.endsWith('/')) return res.redirect(301, p.slice(0, -1) + qs);
  next();
});

// Pracovní stránky (návrhy hera, zálohy, původní verze) jen na náhledu; na ostré doméně je nikdo neuvidí (příprava spuštění 2. 12.).
const PRACOVNI = /^\/(navrh-hero(-\d+)?|puvodni|zaloha-2026-11-27)(\.html)?$|^\/(puvodni-soubory|zaloha-2026-11-27-soubory)\/|^\/hero-v[45]\.(css|js)$|^\/hero-v5\.js$/;
app.use((req, res, next) => (!IS_PREVIEW(hostOf(req)) && PRACOVNI.test(req.path) ? res.redirect(301, '/') : next()));

const GONE = { '/pojisteni-auta': '/', '/navrhy-loga': '/', '/ochrana-osobnich-udaju': '/obchodni-podminky.pdf' }; // GDPR stránka → PDF (Denisa 3. 12.)
app.get(Object.keys(GONE), (req, res) => res.redirect(301, GONE[req.path]));

app.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(IS_PREVIEW(hostOf(req))
    ? 'User-agent: *\nDisallow: /\n'
    : `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://${CANONICAL_HOST}/sitemap.xml\n`);
});

app.use(express.static(path.join(__dirname, 'public'), {
  extensions: ['html'],
  redirect: false,
  setHeaders: (res, file) => {
    if (/\.(woff2|webp|jpg|png|svg)$/.test(file)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    else if (/\.(css|js)$/.test(file)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    else res.setHeader('Cache-Control', 'public, max-age=300');
  },
}));

app.get('/api/health', (_req, res) => res.json({ ok: true }));

// ---------- ochrana ----------
const ALLOWED = new Set([CANONICAL_HOST, 'www.' + CANONICAL_HOST, 'localhost', '127.0.0.1', ...(process.env.EXTRA_HOSTS || '').split(',').filter(Boolean)]);
const originOk = (req) => {
  const o = req.get('origin') || req.get('referer') || '';
  try { return ALLOWED.has(new URL(o).hostname); } catch { return false; }
};
const buckets = new Map();
const limited = (key, max, ms) => {
  const now = Date.now();
  const arr = (buckets.get(key) || []).filter((t) => t > now - ms);
  if (arr.length >= max) { buckets.set(key, arr); return true; }
  arr.push(now); buckets.set(key, arr); return false;
};

// ---------- čekající poptávky (v paměti, platí 15 min) ----------
const pending = new Map();
const TTL = 15 * 60 * 1000;
setInterval(() => {
  const t = Date.now() - TTL;
  for (const [k, v] of pending) if (v.created < t) pending.delete(k);
  // IP adresy a rozsahy jen 1 hodinu (obchodní podmínky Denisy 3. 12. 2026), čísla kvůli denním limitům 24 h.
  for (const [k, v] of buckets) { const keep = /^(ip|net|kt):/.test(k) ? 3600e3 : 864e5; if (!v.some((x) => x > Date.now() - keep)) buckets.delete(k); }
}, 60e3).unref();

const normPhone = (v) => {
  const d = String(v || '').replace(/[^\d+]/g, '').replace(/^00/, '+');
  const m = d.match(/^(?:\+?420)?([67]\d{8})$/);
  return m ? '+420' + m[1] : null;
};
const code4 = () => String(crypto.randomInt(0, 10000)).padStart(4, '0');

// ---------- pojistky kreditu SMS (Vojta 2. 12.: robot nesmí vyčerpat kredit) ----------
// 1) Cloudflare Turnstile: bez platného tokenu SMS NEodejde (fail-closed; na Glampingu fail-open boty nezastavil).
// 2) Strop na celý web: max SMS_HOUR_MAX za hodinu a SMS_DAY_MAX za den, pak stop a jednou za den mail.
const TS_SECRET = process.env.TURNSTILE_SECRET || '';
async function humanOk(token, ip) {
  if (!TS_SECRET) return SMS_PROVIDER === 'log';           // ostrý provoz bez klíče = nic neposílat
  if (!token || typeof token !== 'string' || token.length > 2048) return false;
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ secret: TS_SECRET, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(8000),
    });
    const j = await r.json();
    // Token musí být vydaný pro naši doménu (testovací klíč 1x000… vrací example.com).
    if (j.success === true && j.hostname && !ALLOWED.has(j.hostname) && !TS_SECRET.startsWith('1x0000')) { console.warn('turnstile: cizí hostname', j.hostname); return false; }
    return j.success === true;
  } catch (e) { console.error('turnstile', e); return false; }
}
const SMS_DAY_MAX = Number(process.env.SMS_DAY_MAX || 40);
const SMS_HOUR_MAX = Number(process.env.SMS_HOUR_MAX || 12);
const smsLog = [];                                          // časy odeslaných SMS (posledních 24 h)
let alertDay = '';
const smsBudgetOk = () => {
  const now = Date.now();
  while (smsLog.length && now - smsLog[0] > 864e5) smsLog.shift();
  const hour = smsLog.filter((t) => now - t < 3600e3).length;
  return hour < SMS_HOUR_MAX && smsLog.length < SMS_DAY_MAX;
};
async function smsAlert() {
  const day = new Date().toISOString().slice(0, 10);
  if (alertDay === day) return;
  alertDay = day;
  try {
    await transport().sendMail({ from: MAIL_FROM, to: process.env.ALERT_MAIL_TO || MAIL_TO, subject: 'FérSazby: zastaveno posílání SMS (strop)',
      text: `Web dosáhl stropu ověřovacích SMS (${SMS_HOUR_MAX} za hodinu / ${SMS_DAY_MAX} za den), další SMS se teď neposílají. Pokud to nejsou skuteční zájemci, nejspíš to zkouší robot. Kredit je v bezpečí, zájemcům web nabízí telefon.` });
  } catch (e) { console.error('alert', e); }
}
class SmsCapError extends Error {}
const CAP_MSG = 'Ověřovací SMS teď nejde poslat. Zavolejte nám prosím na +420 737 202 797, nebo to zkuste později.';

async function sendSms(phone, text) {
  if (!smsBudgetOk()) { smsAlert(); throw new SmsCapError('cap'); }
  smsLog.push(Date.now());
  if (SMS_PROVIDER === 'bulkgate') {
    const r = await fetch('https://portal.bulkgate.com/api/1.0/simple/transactional', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        application_id: process.env.BULKGATE_APP_ID,
        application_token: process.env.BULKGATE_APP_TOKEN,
        number: phone.replace('+', ''), text, unicode: false, country: 'cz',
        sender_id: process.env.BULKGATE_SENDER_ID || 'gSystem',
        sender_id_value: process.env.BULKGATE_SENDER_VALUE || '',
      }),
      signal: AbortSignal.timeout(12000),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.error) throw new Error('sms: ' + (j.error || r.status));
    return;
  }
  console.log(`[sms:log] ${phone}: ${text}`);
}

const transport = () => process.env.MAIL_DRY === '1' ? { sendMail: async (m) => console.log('[mail:dry]', JSON.stringify({ to: m.to, subject: m.subject, replyTo: m.replyTo, text: m.text })) } : nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'mail.gomatela.cz',
  port: Number(process.env.SMTP_PORT || 465),
  secure: Number(process.env.SMTP_PORT || 465) === 465,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  connectionTimeout: 12000, greetingTimeout: 8000, socketTimeout: 20000,
});

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LABELS = {
  kategorie: 'Kategorie', jmeno: 'Jméno', prijmeni: 'Příjmení', email: 'E-mail', telefon: 'Telefon (ověřen SMS)',
  kalkulace: 'Kalkulace', prijem: 'Čistý měsíční příjem', zdroj: 'Zdroj příjmů', bydleni: 'Současné bydlení',
  nemovitost: 'Typ nemovitosti', ucel: 'Účel hypotéky', exekuce: 'Exekuce / insolvence', registr: 'Záznam v registru dlužníků',
  prodleni: 'Prodlení se splácením', kratkodoby: 'Nebankovní půjčka splatná příští měsíc', spz: 'SPZ', psc: 'PSČ',
  typ: 'Pojištění', vuz: 'Vůz', rok: 'Rok výroby', konec: 'Konec současné pojistky', stranka: 'Stránka',
};

async function sendLead(lead) {
  const d = lead.data;
  if (d.parametry && d.kategorie === 'Pojištění vozidla') Object.assign(d, { typ: d.parametry.typ, vuz: d.parametry.vuz, rok: d.parametry.rok, konec: d.parametry.konec });
  const rows = Object.keys(LABELS).filter((k) => d[k]).map((k) => [LABELS[k], k === 'prijem' ? d[k] + ' Kč' : k === 'telefon' ? lead.phone : d[k]]);
  const subject = `${lead.unverified ? 'NEOVĚŘENÁ ' : ''}Poptávka: ${d.kategorie} – ${d.jmeno} ${d.prijmeni}`;
  const text = `${lead.unverified ? 'Nová poptávka z fersazby.cz, TELEFON NEOVĚŘEN SMS (byl naplněn strop SMS, může jít i o robota)' : 'Nová ověřená poptávka z fersazby.cz'}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n`;
  const html = `<div style="font-family:Arial,sans-serif;color:#0D1F3A;line-height:1.5;font-size:15px">
<p style="margin:0 0 4px;color:#2D7A76;font-weight:bold;letter-spacing:.1em;font-size:12px;text-transform:uppercase">fersazby.cz · ${lead.unverified ? 'telefon NEOVĚŘEN SMS (naplněný strop SMS)' : 'telefon ověřen SMS'}</p>
<h2 style="margin:0 0 16px">${esc(d.kategorie)}: ${esc(d.jmeno)} ${esc(d.prijmeni)}</h2>
<table style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="padding:5px 16px 5px 0;color:#5b6b80;vertical-align:top">${esc(k)}</td><td style="padding:5px 0"><b>${esc(v)}</b></td></tr>`).join('')}</table>
<p style="margin-top:20px"><a href="tel:${esc(lead.phone)}" style="background:#0D1F3A;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none">Zavolat ${esc(lead.phone)}</a></p></div>`;
  await transport().sendMail({ from: MAIL_FROM, to: lead.preview ? (process.env.PREVIEW_MAIL_TO || MAIL_TO) : MAIL_TO, replyTo: d.email, subject: (lead.preview ? '[NÁHLED] ' : '') + subject, text, html });
  if (!lead.unverified) sendClientConfirm(lead).catch((e) => console.error('potvrzení klientovi', e));
}

// Potvrzení klientovi po ověřené poptávce (Denisa 6. 12.). Jen ověřené SMS, ať nikdo nemůže posílat maily na cizí adresy.
async function sendClientConfirm(lead) {
  const d = lead.data;
  const to = String(d.email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return;
  const phoneTxt = lead.phone.replace(/^\+420(\d{3})(\d{3})(\d{3})$/, '+420 $1 $2 $3');
  const sum = String(d.kalkulace || '').replace(/\s+/g, ' ').trim();
  const text = `Dobrý den${d.jmeno ? ', ' + d.jmeno : ''},

děkujeme za poptávku na FérSazby.cz. Máme ji u sebe a ozveme se vám co nejdříve na číslo ${phoneTxt}.

Co jste poptali: ${d.kategorie}${sum ? '\n' + sum : ''}

Kdybyste chtěli něco doplnit, odpovězte na tento e-mail nebo zavolejte na +420 737 202 797.

Tým FérSazby
https://fersazby.cz
`;
  const html = `<div style="font-family:Arial,sans-serif;color:#0D1F3A;line-height:1.55;font-size:15px;max-width:560px">
<p style="margin:0 0 18px;font-weight:bold;font-size:20px">Fér<span style="color:#2D7A76">Sazby</span><span style="color:#5b6b80">.cz</span></p>
<p>Dobrý den${d.jmeno ? ', ' + esc(d.jmeno) : ''},</p>
<p>děkujeme za poptávku. Máme ji u sebe a ozveme se vám co nejdříve na číslo <b>${esc(phoneTxt)}</b>.</p>
<table style="border-collapse:collapse;margin:18px 0;background:#F5F3EE;border-radius:12px"><tr><td style="padding:14px 18px"><span style="color:#5b6b80;font-size:13px">Co jste poptali</span><br><b>${esc(d.kategorie)}</b>${sum ? `<br><span style="color:#3d4c60">${esc(sum)}</span>` : ''}</td></tr></table>
<p>Kdybyste chtěli něco doplnit, odpovězte na tento e-mail nebo zavolejte na <a href="tel:+420737202797" style="color:#2D7A76">+420 737 202 797</a>.</p>
<p style="margin-top:22px">Tým FérSazby<br><a href="https://fersazby.cz" style="color:#2D7A76">fersazby.cz</a></p></div>`;
  await transport().sendMail({ from: MAIL_FROM, to: lead.preview ? (process.env.PREVIEW_MAIL_TO || MAIL_TO) : to, replyTo: MAIL_TO, subject: (lead.preview ? '[NÁHLED] ' : '') + 'Vaše poptávka na FérSazby.cz', text, html });
}

const fail = (res, code, message) => res.status(code).json({ ok: false, message });

app.post('/api/poptavka', async (req, res) => {
  if (!originOk(req)) return fail(res, 403, 'Odeslání se nepovedlo.');
  const ip = req.get('cf-connecting-ip') || req.ip;
  const d = req.body || {};
  // robot: vyplnil skryté pole, nebo odeslal do 4 s od načtení stránky (člověk kalkulačku tak rychle nevyplní) → tváříme se, že prošlo (Vojta 4. 12.)
  if (d.firma || Number(d.ms) < 4000) return res.json({ ok: true, id: 'x' });
  delete d.ms;
  const phone = normPhone(d.telefon);
  if (!phone) return fail(res, 400, 'Zadejte prosím české mobilní číslo.');
  if (!d.jmeno || !d.prijmeni || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(d.email || '').trim())) return fail(res, 400, 'Vyplňte prosím jméno, příjmení a e-mail.');
  if (!d.souhlas) return fail(res, 400, 'Zaškrtněte prosím, že vás můžeme kontaktovat.');
  if (/úvěr/i.test(String(d.kategorie || '')) && (d.exekuce === 'Ano' || d.registr === 'Ano')) return fail(res, 400, 'S exekucí nebo záznamem v registru dlužníků vám bohužel nový úvěr nezajistíme.'); // Denisa 6. 12.
  // Limity (2. 12., IP denní limit zrušen 3. 12. kvůli GDPR: IP jen 1 h): IP 6/h, číslo 3/h a 4/den, celá síť (IPv4 /24, IPv6 /64) 10/h – proti robotům, co střídají adresy z jednoho rozsahu.
  const net = ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip.split('.').slice(0, 3).join('.');
  if (limited('ip:' + ip, 6, 3600e3) || limited('net:' + net, 10, 3600e3)) return fail(res, 429, 'Příliš mnoho pokusů. Zkuste to prosím později nebo zavolejte.');
  if (!(await humanOk(d.ts, ip))) return fail(res, 403, 'Nepodařilo se ověřit, že nejste robot. Zkuste to prosím znovu, nebo zavolejte na +420 737 202 797.');
  // limit na číslo až po ověření člověka, aby robot nemohl zablokovat cizí číslo (audit 2. 12.)
  if (limited('tel:' + phone, 3, 3600e3) || limited('teld:' + phone, 4, 864e5)) return fail(res, 429, 'Příliš mnoho pokusů. Zkuste to prosím později nebo zavolejte.');
  delete d.ts;

  const clean = {};
  for (const [k, v] of Object.entries(d)) clean[k] = typeof v === 'string' ? v.trim().slice(0, 500) : v;
  const id = crypto.randomBytes(16).toString('hex');
  const code = code4();
  const preview = IS_PREVIEW(hostOf(req));
  pending.set(id, { data: clean, phone, code, tries: 0, sends: 1, lastSend: Date.now(), created: Date.now(), preview });
  try {
    await sendSms(phone, `FerSazby: vas overovaci kod je ${code}. Platí 15 minut.`.normalize('NFD').replace(/[̀-ͯ]/g, ''));
  } catch (e) {
    console.error(e); pending.delete(id);
    if (e instanceof SmsCapError) {
      // Strop SMS naplněný: poptávku nezahodit, poslat Denise bez ověření telefonu (Vojta 4. 12.)
      try { await sendLead({ data: clean, phone, preview, unverified: true }); } catch (e2) { console.error(e2); return fail(res, 502, 'Poptávku se nepodařilo doručit. Zavolejte prosím na +420 737 202 797.'); }
      return res.json({ ok: true, unverified: true });
    }
    return fail(res, 502, 'SMS se nepodařilo odeslat. Zkontrolujte číslo nebo zavolejte.');
  }
  res.json({ ok: true, id, ...(SMS_PROVIDER === 'log' && preview ? { devCode: code } : {}) });
});

app.post('/api/poptavka/overit', async (req, res) => {
  if (!originOk(req)) return fail(res, 403, 'Ověření se nepovedlo.');
  const { id, kod } = req.body || {};
  const lead = pending.get(String(id));
  if (!lead) return fail(res, 410, 'Platnost kódu vypršela. Odešlete prosím formulář znovu.');
  if (++lead.tries > 5) { pending.delete(id); return fail(res, 429, 'Příliš mnoho pokusů. Odešlete prosím formulář znovu.'); }
  if (String(kod) !== lead.code) return fail(res, 400, `Kód nesedí. Zbývá pokusů: ${5 - lead.tries}.`);
  if (lead.sending) return res.json({ ok: true });                // souběžné ověření stejným kódem = poslat jen jednou
  lead.sending = true;
  try { await sendLead(lead); } catch (e) { console.error(e); lead.sending = false; return fail(res, 502, 'Poptávku se nepodařilo doručit. Zavolejte prosím na +420 737 202 797.'); }
  pending.delete(id);
  res.json({ ok: true });
});

app.post('/api/poptavka/znovu', async (req, res) => {
  if (!originOk(req)) return fail(res, 403, 'Nepovedlo se.');
  const lead = pending.get(String((req.body || {}).id));
  if (!lead) return fail(res, 410, 'Platnost vypršela. Odešlete prosím formulář znovu.');
  if (lead.sends >= 3) return fail(res, 429, 'Kód už jsme poslali třikrát. Zavolejte nám prosím.');
  if (Date.now() - lead.lastSend < 40e3) return fail(res, 429, 'Chvilku počkejte, než pošleme další kód.');
  lead.code = code4(); lead.sends++; lead.lastSend = Date.now(); lead.tries = 0;
  try { await sendSms(lead.phone, `FerSazby: vas overovaci kod je ${lead.code}. Plati 15 minut.`); } catch (e) { console.error(e); return fail(res, e instanceof SmsCapError ? 503 : 502, e instanceof SmsCapError ? CAP_MSG : 'SMS se nepodařilo odeslat.'); }
  res.json({ ok: true, ...(SMS_PROVIDER === 'log' && lead.preview ? { devCode: lead.code } : {}) });
});

// ---------- kontakt (krátký formulář z hlavičky, bez SMS) ----------
const TEMATA = { uver: 'Nový úvěr', konsolidace: 'Konsolidace', hypoteka: 'Hypotéka', jine: 'Něco jiného' };
app.post('/api/kontakt', async (req, res) => {
  if (!originOk(req)) return fail(res, 403, 'Odeslání se nepovedlo.');
  const ip = req.get('cf-connecting-ip') || req.ip;
  const d = req.body || {};
  if (d.firma || Number(d.ms) < 2500) return res.json({ ok: true });            // robot: tváříme se, že prošlo
  const jmeno = String(d.jmeno || '').trim().slice(0, 120);
  const email = String(d.email || '').trim().slice(0, 200);
  const tel = String(d.telefon || '').replace(/[^\d+]/g, '').replace(/^00/, '+');
  const telOk = /^(\+?420)?\d{9}$/.test(tel) || /^\+\d{9,15}$/.test(tel);
  const tema = TEMATA[d.tema];
  const zprava = String(d.zprava || '').trim().slice(0, 2000);
  if (jmeno.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !telOk || !tema) return fail(res, 400, 'Vyplňte prosím jméno, e-mail, telefon a s čím potřebujete pomoct.');
  if (limited('kt:' + ip, 5, 3600e3)) return fail(res, 429, 'Zpráv je teď moc. Zkuste to prosím později nebo napište na info@fersazby.cz.');
  if (!(await humanOk(d.ts, ip))) return fail(res, 403, 'Nepodařilo se ověřit, že nejste robot. Zkuste to prosím znovu, nebo napište na info@fersazby.cz.');
  const phone = /^\+/.test(tel) ? tel : '+420' + tel.slice(-9);
  const phoneTxt = phone.replace(/^\+420(\d{3})(\d{3})(\d{3})$/, '+420 $1 $2 $3');
  const preview = IS_PREVIEW(hostOf(req));
  const rows = [['Jméno', jmeno], ['E-mail', email], ['Telefon', phoneTxt], ['S čím pomoct', tema], ['Zpráva', zprava || '—']];
  const subject = `${preview ? '[NÁHLED] ' : ''}Kontakt: ${tema} – ${jmeno}`;
  const text = `Nová zpráva z kontaktního formuláře fersazby.cz\n\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n`;
  const html = `<div style="font-family:Arial,sans-serif;color:#0D1F3A;line-height:1.5;font-size:15px">
<p style="margin:0 0 4px;color:#2D7A76;font-weight:bold;letter-spacing:.1em;font-size:12px;text-transform:uppercase">fersazby.cz · kontaktní formulář</p>
<h2 style="margin:0 0 16px">${esc(tema)}: ${esc(jmeno)}</h2>
<table style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="padding:5px 16px 5px 0;color:#5b6b80;vertical-align:top">${esc(k)}</td><td style="padding:5px 0;white-space:pre-wrap"><b>${esc(v)}</b></td></tr>`).join('')}</table>
<p style="margin-top:20px"><a href="tel:${esc(phone)}" style="background:#0D1F3A;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none">Zavolat ${esc(phoneTxt)}</a> &nbsp; <a href="mailto:${esc(email)}" style="color:#2D7A76">Odpovědět mailem</a></p></div>`;
  try {
    await transport().sendMail({ from: MAIL_FROM, to: preview ? (process.env.PREVIEW_MAIL_TO || MAIL_TO) : MAIL_TO, replyTo: email, subject, text, html });
  } catch (e) { console.error(e); return fail(res, 502, 'Zprávu se nepodařilo odeslat. Napište prosím na info@fersazby.cz.'); }
  res.json({ ok: true });
});

app.use((req, res) => res.status(404).sendFile(path.join(__dirname, 'public', '404.html')));

app.listen(PORT, () => console.log(`FérSazby běží na :${PORT} (sms: ${SMS_PROVIDER})`));
