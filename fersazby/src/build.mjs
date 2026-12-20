// Sestaví statické stránky do public/. Spuštění: node src/build.mjs
import { writeFileSync, readFileSync, existsSync, unlinkSync } from 'node:fs';
import { SITE, RATES, CATS, ACTIVE, HYPO_FIX_DEFAULT } from './data.mjs';
import { REVIEWS } from './recenze.mjs';
import { CONTENT } from './obsah.mjs';

const LOGO = JSON.parse(readFileSync(new URL('./logo/logo-a1.json', import.meta.url)));
const OUT = new URL('../public/', import.meta.url);
const V = Date.now().toString(36); // cache-busting css/js

// ---------- pomocníci ----------
const pmt = (P, ratePct, n) => { const r = ratePct / 100 / 12; return r ? P * r / (1 - (1 + r) ** -n) : P / n; };
const kc = (x) => Math.round(x).toLocaleString('cs-CZ').replace(/\s/g, ' ') + ' Kč';
const pct = (x) => x.toFixed(2).replace('.', ',') + ' %';
const fmt = (x) => Math.round(x).toLocaleString('cs-CZ').replace(/\s/g, ' ');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const initials = (name) => name.split(/\s+/).map((w) => w[0]).join('');

// Pevné mezery za jednopísmennými předložkami a spojkami (jen v textu, ne v tazích).
const typo = (html) => html.replace(/>([^<]+)</g, (m, t) =>
  '>' + t.replace(/(^|[\s(])([vkszouaiVKSZOUAI])\s+/g, '$1$2 ') + '<');

const ICONS = {
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7"/><path d="M12 17h.01"/>',
  wallet: '<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v3h-4a2 2 0 0 0 0 4h4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5"/>',
  layers: '<path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  car: '<path d="M5 17h14M6 17v2M18 17v2"/><path d="M3 13l2-5.5A2 2 0 0 1 6.9 6h10.2a2 2 0 0 1 1.9 1.5L21 13v4H3z"/><circle cx="7.5" cy="13.5" r="1"/><circle cx="16.5" cy="13.5" r="1"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  arrow: '<path d="M5 12h14M13 5l7 7-7 7"/>',
  back: '<path d="M19 12H5M11 19l-7-7 7-7"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.2L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  send: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  flip: '<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/>',
  tools: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
  sofa: '<path d="M4 11V8a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v3"/><path d="M2 13a2 2 0 0 1 4 0v2h12v-2a2 2 0 0 1 4 0v5H2z"/><path d="M5 18v2M19 18v2"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  percent: '<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
  coins: '<path d="M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17"/><path d="m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"/><path d="m2 16 6 6"/><circle cx="16" cy="9" r="2.9"/><circle cx="6" cy="5" r="3"/>',
  handshake: '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>',
  gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
};
const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

// Logo A1 („FérSazby.cz“): jedna definice na stránku (<symbol>), barvy přes CSS proměnné.
// Samotný znak (procento s fajfkou) pro hero, mapu a další drobnosti.
const MARK_INNER = '<circle cx="24" cy="23" r="12.5" fill="none" class="lm-r" stroke-width="9.7"/><circle cx="77" cy="78" r="12.5" fill="none" class="lm-r" stroke-width="9.7"/><path d="M12 56 L33 77 L84 13" fill="none" class="lm-t" stroke-width="13.5" stroke-linecap="round" stroke-linejoin="round"/>';
const logoSprite = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="logo-a1" viewBox="${LOGO.viewBox}">${LOGO.inner}</symbol><symbol id="logo-mark" viewBox="2 2 96 96">${MARK_INNER}</symbol></svg>`;
const markSvg = (cls = '') => `<svg class="mark-svg ${cls}" viewBox="0 0 96 96" aria-hidden="true"><use href="#logo-mark"/></svg>`;
// Vnější viewBox začíná v 0 0: <use> kreslí symbol do výřezu od počátku.
const LOGO_WH = LOGO.viewBox.split(' ').slice(2).join(' ');
const logoSvg = (cls = '') => `<svg class="logo-svg ${cls}" viewBox="0 0 ${LOGO_WH}" role="img" aria-label="FérSazby.cz"><use href="#logo-a1"/></svg>`;
const logo = (cls = '') => `<a href="/" class="logo ${cls}" aria-label="FérSazby.cz, úvod">${logoSvg()}</a>`;

// ---------- hlava, hlavička, patička ----------
const head = ({ title, desc, path, extraHead = '', noindex = false }) => `<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="google-site-verification" content="OGRAdg9jHg97UGEyA1lSvplT40d8SUMj3Z-dKhIC_yc">
<title>${title}</title>
<meta name="description" content="${desc}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE.url}${path}">`}
<meta name="theme-color" content="#0D1F3A">
<meta property="og:type" content="website">
<meta property="og:locale" content="cs_CZ">
<meta property="og:site_name" content="FérSazby.cz">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${SITE.url}${path}">
<meta property="og:image" content="${SITE.url}/assets/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-96.png" sizes="96x96" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/fonts/plus-jakarta-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/poppins-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/styles.css?v=${V}">
<script>
/* Google Consent Mode v2 (8. 12. 2026, Vojta): dokud návštěvník v cookie liště nesouhlasí, Google se vůbec nenačte
   a nic se neměří. Po souhlasu (teď, nebo uloženém z dřívějška) se značka načte. Měří se jen na ostré doméně. */
window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'});
gtag('set','ads_data_redaction',true);
window.fsMereni=function(c){if(!c||!(c.a||c.m))return;gtag('consent','update',{analytics_storage:c.a?'granted':'denied',ad_storage:c.m?'granted':'denied',ad_user_data:c.m?'granted':'denied',ad_personalization:c.m?'granted':'denied'});
if(window.fsGtag||location.hostname!=='fersazby.cz')return;window.fsGtag=1;gtag('js',new Date());gtag('config','G-V39ZWMG4YR');var s=document.createElement('script');s.async=1;s.src='https://www.googletagmanager.com/gtag/js?id=G-V39ZWMG4YR';document.head.appendChild(s)};
try{var c=JSON.parse(localStorage.getItem('fs-souhlas'));if(c&&Date.now()-c.t<31536e6)fsMereni(c)}catch(e){}
</script>
${extraHead}
</head>`;

// Menu podle Denisy (WhatsApp 27. 11. 22:33): Úvěr na cokoliv, Konsolidace, Hypotéka, Jak to funguje, Kdo za tím stojí,
// Časté dotazy, Kontakt. V mobilním menu bez telefonu, jen e-mail.
const MENU_EXTRA = [['jak-to-funguje', 'Jak to funguje', 'spark'], ['kdo-za-tim-stoji', 'Kdo za tím stojí', 'handshake'], ['caste-dotazy', 'Časté dotazy', 'help']];
// Denisa 3. 12. 2026 (2. kolo): mobilní menu zpátky na původní rozbalovací (4 položky s ikonami, Napsat, Zavolat, e-mail). MENU_MOBILE = pořadí s Recenzemi pro sloupec v patičce.
const MENU_MOBILE = [MENU_EXTRA[0], ['recenze', 'Recenze klientů', 'chat'], MENU_EXTRA[1], MENU_EXTRA[2]];
// Jednostránkový web (Denisa 27. 11. 2026): menu na úvodu sjíždí na sekce, z podstránek vede na úvod s kotvou.
// home = true → odkazy jen „#kotva“ (Lenis je odroluje plynule), jinak „/#kotva“.
const header = (active = '', solid = false, home = false) => {
  const b = home ? '' : '/';
  return `
${logoSprite()}
<a class="skip" href="#obsah">Přeskočit na obsah</a>
<header class="site-head${solid ? ' is-solid' : ''}" id="hlavicka">
  <div class="head-in">
    ${logo()}
    <nav class="head-nav" aria-label="Hlavní nabídka">
      ${ACTIVE.map((c) => `<a href="${b}#${c.anchor}" data-spy="${c.anchor}"${active === c.key ? ' aria-current="page"' : ''}>${c.short}</a>`).join('')}
      ${MENU_EXTRA.map(([id, l]) => `<a class="nav-x" href="${b}#${id}" data-spy="${id}">${l}</a>`).join('')}
    </nav>
    <div class="head-act">
      <a class="head-cta" href="${b}#kontakt" data-spy="kontakt">${icon('chat')}<span>Kontakt</span></a>
    </div>
    <button class="head-burger" type="button" aria-expanded="false" aria-controls="mobmenu" aria-label="Menu"><span></span><span></span></button>
  </div>
  <div class="mobmenu" id="mobmenu" hidden>
    <!-- Denisa 6. 12.: obsah jako dřív v modrém menu (služby se sazbou, Jak to funguje, Kdo za tím stojí, Časté dotazy) + Recenze, vzhled bílý -->
    ${ACTIVE.map((c) => `<a class="mm-svc" href="${b}#${c.anchor}">${icon(c.icon)}<span>${c.name}<small>sazba od ${pct(RATES[c.key].our)}</small></span>${icon('arrow', 'ic-go')}</a>`).join('')}
    ${MENU_MOBILE.map(([id, l, ic]) => `<a class="mm-x" href="${b}#${id}">${icon(ic)}<span>${l}</span>${icon('arrow', 'ic-go')}</a>`).join('')}
    <a class="mobmenu-cta" href="${b}#kontakt">${icon('send')} Napsat přes Kontakt</a>
    <!-- Denisa 7. 12.: telefon z menu pryč -->
    <a class="mobmenu-mail" href="mailto:${SITE.email}">${SITE.email}</a>
  </div>
</header>`;
};

// Patička podle Denisy 27. 11.: vlevo jen značka a jedna věta, vpravo tři služby a tlačítko na Kontakt.
// Údaje o zprostředkovateli jsou na stránce Ochrana osobních údajů (odkaz dole).
// Patička (Vojta 2. 12.: „ta patička je příšerná“): všechny části webu, služby se sazbou od, kontakt, právní informace
// o vázaném zástupci, GDPR, copyright a Gomatela. Max. zhruba třetina obrazovky na počítači.
const footer = (home = false) => {
  const b = home ? '' : '/';
  const yr = new Date().getFullYear();
  return `
<footer class="site-foot ff">
  <div class="wrap ff-top">
    <div class="ff-brand">
      ${logo('logo-light')}
      <p class="ff-claim">Srovnání nových úvěrů, konsolidací a&nbsp;hypoték.</p>
      <div class="ff-act">
        <a class="btn ff-btn" href="${b}#kontakt">${icon('send')}<span>Napsat nám</span></a>
        <a class="ff-mail" href="mailto:${SITE.email}">${SITE.email}</a>
      </div>
    </div>
    <nav class="ff-col" aria-label="Služby">
      <h2>Služby</h2>
      ${ACTIVE.map((c) => `<a href="${b}#${c.anchor}"><span>${c.name}</span><small>od ${pct(RATES[c.key].our)}</small></a>`).join('')}
    </nav>
    <nav class="ff-col" aria-label="FérSazby">
      <h2>FérSazby</h2>
      ${MENU_MOBILE.map(([id, l]) => `<a href="${b}#${id}"><span>${l}</span></a>`).join('')}
      <a href="${b}#kontakt"><span>Kontakt</span></a>
    </nav>
    <nav class="ff-col" aria-label="Právní informace">
      <h2>Právní informace</h2>
      <!-- Denisa 3. 12. 2026: v patičce jen obchodní podmínky (PDF obsahuje i GDPR, údaje o zprostředkovateli a reklamační řád) -->
      <a href="/obchodni-podminky.pdf" target="_blank" rel="noopener"><span>Obchodní podmínky, zásady ochrany osobních údajů a&nbsp;reklamační řád</span></a>
    </nav>
  </div>
  <div class="wrap ff-legal">
    <p><span class="l-long">Sazby a&nbsp;splátky na webu jsou orientační, konečnou nabídku vždy určuje banka po posouzení žádosti.</span><span class="l-short">Sazby na webu jsou orientační, konečnou nabídku určuje banka.</span></p>
  </div>
  <div class="ff-sig">
    <div class="wrap ff-sig-in">
      <span>© ${yr} FérSazby.cz · <a href="#" data-cookies>Nastavení cookies</a></span>
      <a href="https://gomatela.cz" target="_blank" rel="noopener">Web od <b>Gomatela.cz</b></a>
    </div>
  </div>
</footer>`;
};

// Denisa 6. 12.: podmínky SAB servis zakazují loga bank bez souhlasu bank → všude jen název banky textem. Mapa log zůstává jen pro případ souhlasu.
// Loga bank ve srovnání sazeb (Denisa 27. 11.: „k těm, co ukazujeme úroky, přidat logo banky“). [soubor, výška v px]
const OFFER_LOGOS = {
  'mBank': ['mbank.svg', 20], 'Raiffeisenbank': ['raiffeisenbank.webp', 22], 'Trinity Bank': ['trinity-bank.svg', 10],
  'Zonky': ['zonky.svg', 19], 'Komerční banka': ['kb.webp', 20], 'Česká spořitelna': ['ceska-sporitelna.webp', 26],
  'UniCredit Bank': ['unicredit-bank.webp', 16], 'ČSOB': ['csob.svg', 26], 'Cofidis': ['cofidis.svg', 18],
  'ČSOB Hypoteční banka': ['csob-hypotecni-banka.svg', 28],
};
const scripts = () => `
<script>window.FS_RATES=${JSON.stringify(RATES)};window.FS_LOGOS={};</script>
<script src="/lenis.min.js?v=1.1.20" defer></script>
<script src="/app.js?v=${V}" defer></script>
<script src="/souhlas.js?v=${V}" defer></script>
</body>
</html>`;

// ---------- kalkulačka ----------
const money = (name, label, val, min, max, step) => `
<div class="fld">
  <label class="fld-l" for="${name}-%ID%">${label}</label>
  <div class="money" data-min="${min}" data-max="${max}" data-step="${step}">
    <button type="button" class="money-btn" data-dir="-1" aria-label="Méně">${icon('minus')}</button>
    <input id="${name}-%ID%" name="${name}" class="money-in" type="text" inputmode="numeric" autocomplete="off" value="${fmt(val)}">
    <span class="money-u">Kč</span>
    <button type="button" class="money-btn" data-dir="1" aria-label="Více">${icon('plus')}</button>
  </div>
  <input class="range" type="range" min="${min}" max="${max}" step="${step}" value="${val}" data-for="${name}" aria-label="${label}, posuvník" tabindex="-1">
</div>`;

const term = (name, label, val, min, max, unit) => `
<div class="fld">
  <div class="fld-row">
    <label class="fld-l" for="${name}-%ID%">${label}</label>
    <span class="term-in"><input id="${name}-%ID%" name="${name}" type="number" inputmode="numeric" min="${min}" max="${max}" value="${val}" aria-describedby="${name}-%ID%-u"><span id="${name}-%ID%-u">${unit}</span></span>
  </div>
  <input class="range" type="range" min="${min}" max="${max}" step="1" value="${val}" data-for="${name}" aria-label="${label}, posuvník">
  <div class="range-ends"><span>${min} ${unit}</span><span>${max} ${unit}</span></div>
</div>`;

// Nejnižší částka úvěru i konsolidace 100 000 Kč (Denisa, WhatsApp čt 10. 12. 13:35, fotka IMG_5787).
const calcFields = {
  uver: () => `
    ${money('castka', 'Kolik potřebujete?', 300000, 100000, 2500000, 10000)}
    ${term('mesice', 'Splatnost', 240, 12, 240, 'měs.')}`,
  konsolidace: () => `
    ${money('castka', 'Kolik celkem dlužíte?', 500000, 100000, 3000000, 10000)}
    ${money('splatka', 'Kolik teď měsíčně splácíte?', 9500, 500, 80000, 100)}
    ${term('mesice', 'Nová splatnost', 240, 12, 240, 'měs.')}`,
  hypoteka: () => `
    <div class="fld-2">
    ${money('cena', 'Cena nemovitosti', 5000000, 500000, 30000000, 100000)}
    ${money('castka', 'Výše hypotéky', 4000000, 300000, 25000000, 100000)}
    </div>
    ${term('roky', 'Splatnost', 30, 5, 30, 'let')}
    <div class="fld fld-fix">
      <span class="fld-l" id="fix-%ID%">Fixace</span>
      <div class="seg" role="radiogroup" aria-labelledby="fix-%ID%">
        ${[3, 5, 7, 10].map((y) => `<label><input type="radio" name="fixace" value="${y}"${y === HYPO_FIX_DEFAULT ? ' checked' : ''}><span>${y} ${y === 3 ? 'roky' : 'let'}</span></label>`).join('')}
      </div>
    </div>`,
};

const result = (key) => key === 'konsolidace'
  ? `<div class="calc-res"><div><span>Nová splátka od</span> <b data-out="splatka">—</b></div><div class="calc-save"><span>Ušetříte až</span> <b data-out="uspora">—</b></div></div>`
  : `<div class="calc-res"><div><span>Splátka od</span> <b data-out="splatka">—</b></div><div><span>Sazba od</span> <b data-out="sazba">${pct(RATES[key].our)}</b></div></div>`;

const calcPanel = (c, id, mode) => `
<form class="calc" data-cat="${c.key}" data-slug="${c.slug}" data-mode="${mode}" id="calc-${id}" ${mode === 'home' && c.key !== ACTIVE[0].key ? 'hidden' : ''} novalidate>
  <div class="calc-fields">${calcFields[c.key]().replaceAll('%ID%', id)}</div>
  <div class="calc-side">
  ${result(c.key)}
  <button class="btn btn-go" type="submit"><span>${mode === 'home' ? c.cta : 'Chci vidět nabídky'}</span>${icon('arrow')}</button>
  </div>
</form>`;

const homeCalc = () => `
<div class="calc-card" id="spocitat">
  <div class="tabs" role="tablist" aria-label="Co chcete spočítat">
    ${ACTIVE.map((c, i) => `<button type="button" role="tab" id="tab-${c.key}" aria-controls="calc-h-${c.key}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-tab="${c.key}">${icon(c.icon)}<span>${c.short}</span></button>`).join('')}
  </div>
  ${ACTIVE.map((c) => calcPanel(c, `h-${c.key}`, 'home').replace('<form ', `<form aria-labelledby="tab-${c.key}" `)).join('')}
  <p class="calc-note">${icon('lock')} Nezávazně a zdarma. Údaje nikam neposíláme, dokud sami nechcete.</p>
</div>`;

// ---------- hero úvodu v2 (23. 11. 2026 večer) ----------
// Vychází z původního hera (fotka rodiny přes celou výšku, bílá kalkulačka dole), jen dotažené:
// jedna značka nahoře (velké logo je přímo v hlavičce), velký nadpis, slib od Denisy
// a kalkulačka jako kartotéka: tři záložky se sazbou, stejně stavěná pole a tmavý výsledek s tlačítkem.
const hvBox = (name, label, val, min, max, step, unit, id, ends, cls = '') => `
<div class="hv-f ${cls}">
  <label class="hv-l" for="${name}-${id}">${label}</label>
  <div class="money hv-box" data-min="${min}" data-max="${max}" data-step="${step}">
    <button type="button" class="money-btn" data-dir="-1" aria-label="Méně">${icon('minus')}</button>
    <input id="${name}-${id}" name="${name}" class="money-in" type="text" inputmode="numeric" autocomplete="off" value="${fmt(val)}">
    <span class="money-u">${unit}</span>
    <button type="button" class="money-btn" data-dir="1" aria-label="Více">${icon('plus')}</button>
  </div>
  <input class="range" type="range" min="${min}" max="${max}" step="${unit === 'Kč' ? step : 1}" value="${val}" data-for="${name}" aria-label="${label}, posuvník" tabindex="-1">
  <div class="range-ends"><span>${ends[0]}</span><span>${ends[1]}</span></div>
</div>`;
const HV = {
  uver: (id) => hvBox('castka', 'Kolik potřebujete?', 300000, 100000, 2500000, 10000, 'Kč', id, ['100 tis.', '2,5 mil.'])
    + hvBox('mesice', 'Splatnost', 240, 12, 240, 1, 'měs.', id, ['12 měs.', '240 měs.']),
  konsolidace: (id) => hvBox('castka', 'Kolik celkem dlužíte?', 500000, 100000, 3000000, 10000, 'Kč', id, ['100 tis.', '3 mil.'])
    + hvBox('splatka', 'Kolik teď měsíčně splácíte?', 9500, 500, 80000, 100, 'Kč', id, ['500 Kč', '80 tis.'])
    + hvBox('mesice', 'Nová splatnost', 240, 12, 240, 1, 'měs.', id, ['12 měs.', '240 měs.']),
  hypoteka: (id) => hvBox('cena', 'Cena nemovitosti', 5000000, 500000, 30000000, 100000, 'Kč', id, ['0,5 mil.', '30 mil.'], 'hv-slim')
    + hvBox('castka', 'Výše hypotéky', 4000000, 300000, 25000000, 100000, 'Kč', id, ['0,3 mil.', '25 mil.'], 'hv-slim')
    + hvBox('roky', 'Splatnost', 30, 5, 30, 1, 'let', id, ['5 let', '30 let'], 'hv-slim hv-roky')
    + `
<div class="hv-f hv-fix">
  <span class="hv-l" id="fix-${id}">Fixace <small>v letech</small></span>
  <div class="seg" role="radiogroup" aria-labelledby="fix-${id}">
    ${[3, 5, 7, 10].map((y) => `<label><input type="radio" name="fixace" value="${y}"${y === HYPO_FIX_DEFAULT ? ' checked' : ''}><span>${y}</span></label>`).join('')}
  </div>
  <span class="hv-fix-n">Jak dlouho vám banka sazbu podrží.</span>
</div>`,
};
const HV_INIT = { uver: [300000, 240], konsolidace: [500000, 240], hypoteka: [4000000, 360] };
const MIN_RATE = Math.min(...ACTIVE.map((c) => RATES[c.key].our));
const HV_BANKS = new Set(ACTIVE.flatMap((c) => RATES[c.key].banks.map((b) => b[0]))).size;
const hvRes = (c) => {
  const k = c.key, r = RATES[k], [P, n] = HV_INIT[k];
  const pay = pmt(P, r.our, n);
  const worst = Math.max(...r.banks.map(([, x]) => pmt(P, x, n)));
  const second = k === 'konsolidace'
    ? `<p class="hv-diff hv-save" data-hv="uspora"><span>Ušetříte až</span><b>${kc(9500 - pay)}<small>/měs.</small></b></p>`
    : `<p class="hv-diff"><span>Méně než u&nbsp;nejdražší banky</span><b><span data-out="rozdil">${kc(worst - pay)}</span><small>/měs.</small></b></p>`;
  return `
  <div class="hv-res">
    <div class="hv-res-top">
      <div class="hv-pay"><span class="hv-k">${k === 'konsolidace' ? 'Nová splátka od' : 'Splátka od'}</span><span class="hv-big"><b class="hv-n" data-roll="splatka">${fmt(pay)}</b><i>Kč</i></span></div>
      <div class="hv-rate"><span class="hv-k">Sazba od</span><b data-out="sazba">${pct(r.our)}</b></div>
    </div>
    ${second}
    <button class="btn btn-go" type="submit"><span>${c.cta}</span>${icon('arrow')}</button>
  </div>`;
};
const hvPanel = (c) => {
  const id = 'h-' + c.key;
  return `
<form class="calc hv-calc hv-${c.key}" data-cat="${c.key}" data-slug="${c.slug}" data-mode="home" id="calc-${id}" aria-labelledby="tab-${c.key}"${c.key !== ACTIVE[0].key ? ' hidden' : ''} novalidate>
  <div class="hv-main">
    <div class="hv-fields">${HV[c.key](id)}</div>
    <p class="hv-note">${icon('lock')}<span>Nezávazně a&nbsp;zdarma</span><span>Srovnání ${HV_BANKS} bank</span><span>Údaje nikam neposíláme, dokud sami nechcete</span></p>
  </div>
  ${hvRes(c)}
</form>`;
};
const heroV2 = () => `
<section class="hv">
  <div class="hv-bg">
    <picture class="hv-pic">
      <source media="(max-width: 860px)" srcset="/assets/hero-pokoj-m-900.webp">
      <img src="/assets/hero-pokoj-1536.webp" alt="" width="1536" height="1024" fetchpriority="high">
    </picture>
  </div>
  <div class="wrap hv-in">
    <div class="hv-txt">
      <p class="hv-brand">${logoSvg('logo-hero')}</p>
      <h1>Sazba, která<br class="hv-br"> je k&nbsp;vám<br class="hv-br"> <em>prostě&nbsp;fér.</em></h1>
      <div class="hv-perks">
        <!-- Denisa 6. 12.: tři body Srovnání na míru, Nezávazně, Rychlá odezva; „Tým FérSazby“ pryč -->
        <ul>${[['percent', 'Srovnání na míru'], ['handshake', 'Nezávazně'], ['gauge', 'Rychlá odezva']].map(([i, t]) => `<li>${icon(i)}<span>${t}</span></li>`).join('')}</ul>
      </div>
    </div>
    <div class="hv-card" id="spocitat">
      <div class="hv-tabs tabs" role="tablist" aria-label="Co chcete spočítat">
        ${ACTIVE.map((c, i) => `<button type="button" role="tab" id="tab-${c.key}" aria-controls="calc-h-${c.key}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-tab="${c.key}">${icon(c.icon)}<span class="hv-tn"><span class="hv-tl">${c.name}</span><span class="hv-ts">${c.short}</span></span><span class="hv-tr">od ${pct(RATES[c.key].our)}</span></button>`).join('')}
      </div>
      <div class="hv-body">
        ${ACTIVE.map(hvPanel).join('')}
      </div>
    </div>
  </div>
</section>`;

// ---------- sdílené sekce ----------
const STEPS = [
  ['Spočítejte si to', 'Kalkulačka hned ukáže, jak vychází splátka u jednotlivých bank.'],
  ['Vyplňte pár údajů', 'Stačí základní informace, abychom věděli, s čím vám můžeme pomoct.'],
  ['Ozveme se vám', 'Probereme vaši situaci a vyjednáme u bank tu nejlepší sazbu.'],
  ['Vyřídíme to za vás', 'Podklady, žádost i komunikace s bankou. Provedeme vás celým procesem.'],
  ['Hlídáme to dál', 'Až se objeví výhodnější nabídka nebo končí fixace, ozveme se sami.'],
];
const steps = () => `
<section class="sec steps" id="jak-to-funguje">
  <div class="wrap">
    <div class="sec-head">
      <p class="eyebrow">Jak to funguje</p>
      <h2 class="h2">Od kalkulačky k&nbsp;podpisu<br>v&nbsp;pěti krocích</h2>
    </div>
    <ol class="road">
      ${STEPS.map(([h, p], i) => `<li><span class="road-n">${String(i + 1).padStart(2, '0')}</span><h3>${h}</h3><p>${p}</p></li>`).join('')}
    </ol>
  </div>
</section>`;

// Loga bank a spořitelen, se kterými tým spolupracuje (Denisa 27. 11., obrázek + Trinity, Zonky, Cofidis, RSTS, Buřinka; 1. 12. Modrá pyramida, logo z kb.cz/cs/modra-pyramida).
// [soubor, název, výška v px]: výšky vyrovnávají vizuální váhu log, ne jejich rámeček.
const BANK_LOGOS = [
  ['kb.webp', 'Komerční banka', 36], ['csob.svg', 'ČSOB', 42], ['raiffeisenbank.webp', 'Raiffeisenbank', 40],
  ['ceska-sporitelna.webp', 'Česká spořitelna', 46], ['mbank.svg', 'mBank', 34], ['oberbank.svg', 'Oberbank', 30],
  ['unicredit-bank.webp', 'UniCredit Bank', 26], ['csob-hypotecni-banka.svg', 'ČSOB Hypoteční banka', 46],
  ['trinity-bank.svg', 'Trinity Bank', 14], ['zonky.svg', 'Zonky', 28], ['cofidis.svg', 'Cofidis', 28],
  ['raiffeisen-stavebni-sporitelna.svg', 'Raiffeisen stavební spořitelna', 34], ['burinka.svg', 'Stavební spořitelna České spořitelny – Buřinka', 46], ['modra-pyramida.svg', 'Modrá pyramida stavební spořitelna', 54],
];
const bankLogos = () => `
<section class="banky" aria-labelledby="banky-h">
  <div class="wrap banky-in">
    <h2 class="banky-h" id="banky-h">Spolupracujeme s&nbsp;prověřenými bankami, stavebními spořitelnami a&nbsp;poskytovateli úvěrů</h2>
    <ul class="banky-list banky-txt">${BANK_LOGOS.map(([, n]) => `<li>${n.replace(' – Buřinka', '').replace(' stavební spořitelna', ' <br>stavební spořitelna')}</li>`).join('')}</ul>
  </div>
</section>`;

// Kdo za tím stojí: místo Denisiny fotky tým po celé ČR (Denisa 27. 11.: mapa, místo fotek poradců logo FérSazby).
const MAPA = JSON.parse(readFileSync(new URL('./mapa-cr.json', import.meta.url)));
const mapSection = () => `
<section class="sec tm" id="kdo-za-tim-stoji">
  <div class="wrap tm-grid">
    <div class="tm-txt">
      <p class="eyebrow eyebrow-light">Kdo za tím stojí</p>
      <!-- Denisa 6. 12.: nadpis „Působíme po celé České republice“ (popisek pod mapou pryč) a její text -->
      <h2 class="h2">Působíme po celé <em>České republice</em></h2>
      <p>Portál FérSazby srovnává nabídky bank a&nbsp;dalších poskytovatelů za vás. Je jedno, jestli bydlíte v&nbsp;Praze, nebo na malé vesnici. Ozveme se vám, probereme vaši situaci a celou žádost vyřídíme za vás.</p>
      <dl class="tm-stats">
        <div><dt>${SITE.clients.replace('+', '<small>+</small>')}</dt><dd>spokojených klientů</dd></div>
        <div><dt>${SITE.volume.replace('+', '<small>+</small>')}</dt><dd>Kč v&nbsp;úvěrech, konsolidacích a&nbsp;hypotékách</dd></div>
        <div><dt>${BANK_LOGOS.length}</dt><dd>bank a&nbsp;spořitelen</dd></div>
        <div><dt>15<small>+</small></dt><dd>let praxe</dd></div>
      </dl>
    </div>
    <figure class="tm-map">
      <svg viewBox="0 0 ${MAPA.w} ${MAPA.h}" role="img" aria-label="Mapa České republiky s poradci FérSazby ve všech krajích">
        <g class="tm-kraje">${MAPA.paths.map((p) => `<path d="${p.d}"/>`).join('')}</g>
        <g class="tm-pins">${MAPA.cities.map((c, i) => `<g class="tm-pin" style="--d:${(i * 0.21).toFixed(2)}s" transform="translate(${c.x} ${c.y})"><circle class="tm-pulse" r="22"/><circle class="tm-dot" r="22"/><use href="#logo-mark" x="-12" y="-12" width="24" height="24"/></g>`).join('')}</g>
      </svg>
    </figure>
  </div>
</section>`;

// Otázky a pořadí přesně podle Denisy (WhatsApp 27. 11. 2026), stejné na úvodu i podstránkách.
const FAQ = [
  ['Kolik mě srovnání a poradenství stojí?', 'Nic. Srovnání nabídek i poradenství poskytujeme zcela bezúplatně a nezávazně.'],
  ['Zavazuje mě vyplnění formuláře k něčemu?', 'Ne, je zcela nezávazné. Poslouží jen k orientačnímu porovnání možností podle vaší situace.'],
  ['Proč po mně chcete ověřovací SMS?', 'Kód ověří, že telefon je opravdu váš a že poptávku posíláte vy. Díky tomu se vám ozveme my, ne nikdo cizí, a nikdo jiný nemůže vaším jménem nic poslat.'],
  ['Jsou sazby v kalkulačce konečné?', 'Jsou orientační. Konečnou sazbu stanoví banka podle vašich příjmů, výdajů a dalších okolností. Naším úkolem je vyjednat co nejlepší podmínky.'],
  ['Jak rychle se mi ozvete a jak to celé probíhá?', 'Obvykle do 24 hodin v pracovní dny. Krátce probereme situaci, porovnáme nabídky a při zájmu pomůžeme s vyřízením.'],
  ['Musím někam jezdit podepisovat do banky?', 'Nemusíte, většinu zvládneme pohodlně online.'],
  ['Co se děje po sjednání úvěru nebo hypotéky?', 'Jsme k dispozici i dál – třeba při dotazech ke splátkám, pojištění nebo při budoucím refinancování.'],
  ['Na co si můžu úvěr vzít?', 'U spotřebitelských úvěrů typicky na cokoliv (neúčelově pro vaši potřebu, na rekonstrukci, auto, vybavení, cesty), u hypoték na bydlení na nemovitost.'],
  ['Co všechno můžu sloučit?', 'Spotřebitelské úvěry, kreditní karty, kontokorenty i půjčky od nebankovních společností. Výsledkem je jedna splátka u jedné banky.'],
  ['Co když mi v bance zamítli úvěr, půjde to u vás řešit?', 'Ano, u nás již zamítnutý úvěr v bance není žádným problémem.'],
  ['Co když vím, že nemám dostatečný příjem?', 'I s tímto si poradíme – známe metodiky jednotlivých bank, které příjmy i výdaje započítávají různě, a prověříme, kde to lze nastavit tak, aby žádost dávala smysl.'],
  // Denisa 20. 12.: „Dejte to tam do těch častých dotazů. Zkusíme to.“ (aby Google poznal i „fér sazby“ dvěma slovy)
  ['Kde najdu fér sazby na úvěr?', 'Fér sazby hledáme u bank i dalších poskytovatelů za vás. Stačí vyplnit krátkou poptávku a ozveme se vám.'],
];

const faq = (key) => `
<section class="sec faq" id="caste-dotazy">
  <div class="wrap faq-grid">
    <div><p class="eyebrow">Časté dotazy</p><h2 class="h2">Na co se lidé ptají</h2><p class="faq-side">Nenašli jste odpověď? <a href="${key === 'home' ? '' : '/'}#kontakt">Napište nám</a> a ozveme se.</p></div>
    <div class="faq-list">
      ${FAQ.map(([q, a]) => `<details><summary>${q}<span aria-hidden="true"></span></summary><p>${a}</p></details>`).join('')}
    </div>
  </div>
</section>`;

// Pruh na konci podstránek: jen cesta na krátký formulář, bez telefonu (Denisa 27. 11.).
const contactBand = (tema = '') => `
<section class="cband">
  <div class="wrap cband-in">
    <div>
      <p class="cband-h">Raději se nejdřív na něco zeptat?</p>
      <p class="cband-p">Napište pár slov a&nbsp;ozveme se vám.</p>
    </div>
    <a class="btn cband-btn" href="/${tema ? '?tema=' + tema : ''}#kontakt">${icon('send')}<span>Napsat přes Kontakt</span></a>
  </div>
</section>`;

// ---------- recenze ----------
const CAT_LABEL = { konsolidace: 'Konsolidace', uver: 'Úvěr', hypoteka: 'Hypotéka' };   // konsolidace první (Denisa 6. 12.)
const reviewCard = (r) => `
<article class="rv-card" data-cat="${r.cat}">
  <p class="rv-tag">${CAT_LABEL[r.cat]}</p>
  <h3>${esc(r.title)}</h3>
  <blockquote><p>${esc(r.text)}</p></blockquote>
  <button type="button" class="rv-more" hidden aria-expanded="false">Celý příběh</button>
  <footer><span class="rv-av" aria-hidden="true">${initials(r.name)}</span><cite>${esc(r.name)}</cite></footer>
</article>`;

const reviews = (cat) => {
  const list = cat ? REVIEWS.filter((r) => r.cat === cat) : REVIEWS;
  const counts = Object.fromEntries(Object.keys(CAT_LABEL).map((k) => [k, REVIEWS.filter((r) => r.cat === k).length]));
  const hd = cat
    ? { h: CONTENT[cat]?.reviewsH || 'Co říkají klienti', p: `${list.length} příběhů lidí, kteří to řešili před vámi.` }
    : { h: 'Lidé, kterým se <span class="u">ulevilo</span>', p: `${REVIEWS.length} příběhů klientů. Vyberte si, co řešíte vy.` };
  return `
<section class="sec rv" id="recenze">
  <div class="wrap">
    <div class="rv-head">
      <div>
        <p class="eyebrow eyebrow-ink">Recenze klientů</p>
        <h2 class="h2">${hd.h}</h2>
      </div>
      <div class="rv-side">
        <p>${hd.p}</p>
        <div class="rv-nav"><button type="button" class="rv-arr" data-dir="-1" aria-label="Předchozí recenze">${icon('back')}</button><button type="button" class="rv-arr" data-dir="1" aria-label="Další recenze">${icon('arrow')}</button></div>
      </div>
    </div>
    ${cat ? '' : `<div class="rv-filter" role="group" aria-label="Filtrovat recenze">
      <button type="button" aria-pressed="true" data-f="">Všechny <small>${REVIEWS.length}</small></button>
      ${Object.entries(CAT_LABEL).map(([k, l]) => `<button type="button" aria-pressed="false" data-f="${k}">${l} <small>${counts[k]}</small></button>`).join('')}
    </div>`}
  </div>
  <div class="rv-rail" tabindex="0" role="region" aria-label="Recenze, posouvejte do strany">
    ${list.map(reviewCard).join('')}
  </div>
  <div class="wrap"><div class="rv-bar" aria-hidden="true"><span></span></div></div>
</section>`;
};

// ---------- formulář poptávky ----------
// stop = odpověď Ano poptávku zastaví (Denisa 6. 12., jako na nejsazby: s exekucí nebo záznamem v registru úvěr nedostane)
const yesno = (name, q, stop = false) => `
<fieldset class="yn"><legend>${q}</legend>
  <label><input type="radio" name="${name}" value="Ano" required${stop ? ` data-stop="${name}"` : ''}><span>Ano</span></label>
  <label><input type="radio" name="${name}" value="Ne" required><span>Ne</span></label>
</fieldset>`;
const pick = (name, label, opts, req = true) => `
<fieldset class="pick"><legend>${label}</legend>
  ${opts.map((o) => `<label><input type="radio" name="${name}" value="${o}"${req ? ' required' : ''}><span>${o}</span></label>`).join('')}
</fieldset>`;

const leadExtra = {
  // Denisa 7. 12.: znění otázek doslova z jejích obrázků, stop = Ano poptávku zastaví (nedojde k SMS)
  uver: () => `${yesno('registr', 'Máte už negativní záznam v registru dlužníků?', true)}${yesno('exekuce', 'Máte nebo měl/a jste exekuci nebo insolvenci v posledních 5 letech?', true)}${yesno('prodleni', 'Jste nebo byl/a jste někdy v prodlení se splácením úvěru?')}`,
  konsolidace: () => `${yesno('prodleni', 'Jste nebo byl/a jste v prodlení se splácením úvěru?')}${yesno('exekuce', 'Máte nebo měl/a jste exekuci nebo insolvenci v posledních 5 letech?', true)}${yesno('kratkodoby', 'Máte jednorázovou krátkodobou nebankovní půjčku se splatností do 1 měsíce?', true)}`,
  hypoteka: () => `${yesno('spoluzadatel', 'Máte spolužadatele?')}${pick('nemovitost', 'Typ nemovitosti', ['Byt', 'Rodinný dům', 'Pozemek'])}${pick('ucel', 'Účel hypotéky', ['Koupě', 'Stavba', 'Rekonstrukce', 'Refinancování', 'Americká hypotéka', 'Vypořádání'])}${yesno('exekuce', 'Máte nebo měl/a jste exekuci nebo insolvenci v posledních 5 letech?', true)}`,
};

// c = kategorie podstránky; na úvodu (c = null) si klient službu vybere a doplňující otázky se přepnou.
const leadForm = (c) => {
  const multi = !c, first = c || ACTIVE[0];
  const extra = multi
    ? ACTIVE.map((x) => `<div class="lead-extra" data-for-cat="${x.key}"${x.key === first.key ? '' : ' hidden'}><fieldset class="lead-extra-in"${x.key === first.key ? '' : ' disabled'}>${leadExtra[x.key]()}</fieldset></div>`).join('')
    : leadExtra[c.key]();
  return `
<section class="sec lead" id="formular">
  <div class="wrap lead-grid">
    <div class="lead-side">
      <p class="eyebrow">Poslední krok</p>
      <h2 class="h2">Vyjednáme vám<br>tu nejlepší sazbu</h2>
      <p>S těmito údaji lépe pochopíme vaši situaci a můžeme rovnou začít srovnávat nabídky.</p>
      <ul class="ticks">
        <li>${icon('check')} Nezávazně</li>
        <li>${icon('check')} Bez zbytečných poplatků</li>
        <li>${icon('check')} Údaje chráníme podle zákona GDPR</li>
      </ul>
    </div>
    <div class="lead-card">
      <form class="lead-form" data-cat="${first.key}" novalidate>
        <input type="hidden" name="kategorie" value="${first.name}">
        ${multi ? `<fieldset class="pick lead-cat"><legend>Co řešíte?</legend>
          ${ACTIVE.map((x) => `<label><input type="radio" name="sluzba" value="${x.key}" data-name="${x.name}"${x.key === first.key ? ' checked' : ''}><span>${icon(x.icon)}${x.name}</span></label>`).join('')}
        </fieldset>` : ''}
        <div class="lead-summary" data-summary hidden></div>
        <div class="fld-2">
          <div class="fld"><label class="fld-l" for="jmeno">Jméno</label><input class="txt" id="jmeno" name="jmeno" autocomplete="given-name" required></div>
          <div class="fld"><label class="fld-l" for="prijmeni">Příjmení</label><input class="txt" id="prijmeni" name="prijmeni" autocomplete="family-name" required></div>
        </div>
        <div class="fld-2">
          <div class="fld"><label class="fld-l" for="email">E-mail</label><input class="txt" id="email" name="email" type="email" autocomplete="email" required></div>
          <div class="fld"><label class="fld-l" for="telefon">Mobil</label><input class="txt" id="telefon" name="telefon" type="tel" autocomplete="tel" inputmode="tel" placeholder="777 123 456" required></div>
        </div>
        <div class="fld"><label class="fld-l" for="prijem">Čistý měsíční příjem</label><div class="money money-plain"><input class="money-in" id="prijem" name="prijem" type="text" inputmode="numeric" required placeholder="35 000"><span class="money-u">Kč</span></div></div>
        ${pick('zdroj', 'Zdroj příjmů', ['Zaměstnání', 'OSVČ', 'Jiné'])}
        ${extra}
        ${pick('bydleni', 'Současné bydlení', ['Vlastní', 'Nájem', 'Jiné'])}
        <input type="text" name="firma" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
        <label class="consent"><input type="checkbox" name="souhlas" required><span>Chci, abyste mě kvůli nezávazné nabídce kontaktovali. Souhlasím s <a href="/obchodni-podminky.pdf" target="_blank" rel="noopener">obchodními podmínkami</a> a beru na vědomí, <a href="/obchodni-podminky.pdf" target="_blank" rel="noopener">jak nakládáte s osobními údaji</a>.</span></label>
        <div class="ts-box" data-ts data-sitekey="0x4AAAAAAGcvLdat7T0gWP2-"></div>
        <p class="form-err" role="alert" hidden></p>
        <div class="lead-stop" role="alert" hidden>${icon('shield')}<div><b>Tady vám bohužel nepomůžeme</b><p data-msg="obecne">Podle zadaných údajů vám v&nbsp;tuto chvíli nemůžeme nabídnout vhodné řešení ani přijmout poptávku (například při exekuci/insolvenci, záznamu v&nbsp;registrech). Pokud jste některou odpověď zadali omylem, stačí ji upravit.</p><p data-msg="kratkodoby" hidden>S&nbsp;aktivní krátkodobou nebankovní půjčkou (na 1&nbsp;měsíc) se nabídka obvykle nedaří získat nebo schválit, proto poptávku v&nbsp;tomto kroku neodesíláme. Pokud jste odpověď zadali omylem, stačí ji upravit.</p></div></div>
        <button class="btn btn-go btn-wide" type="submit"><span>Chci nejlepší sazbu</span>${icon('arrow')}</button>
        <p class="form-fine">Na mobil vám pošleme ověřovací kód. Poptávka odejde až po jeho zadání.</p>
      </form>

      <form class="sms-form" hidden novalidate>
        <p class="sms-step">Krok 2 ze 2 · ověření telefonu</p>
        <div class="sms-ic">${icon('lock')}</div>
        <h3>Opište kód z SMS</h3>
        <p class="sms-lead">Čtyřmístný kód jsme poslali na číslo <b data-sms-phone></b>. Platí 15 minut.</p>
        <div class="otp">
          <input name="kod" inputmode="numeric" autocomplete="one-time-code" maxlength="4" pattern="[0-9]{4}" aria-label="Kód z SMS" required>
          <div class="otp-cells" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
        </div>
        <p class="sms-dev" hidden></p>
        <p class="form-err" role="alert" hidden></p>
        <button class="btn btn-go btn-wide" type="submit"><span>Ověřit a odeslat</span>${icon('arrow')}</button>
        <p class="sms-links"><button type="button" class="link" data-sms-resend disabled>Poslat kód znovu</button><span aria-hidden="true">·</span><button type="button" class="link" data-sms-back>Změnit číslo</button></p>
      </form>

      <div class="done" hidden tabindex="-1">
        <div class="done-ic">${icon('check')}</div>
        <h3>Hotovo, děkujeme!</h3>
        <p>Poptávku máme u sebe a ozveme se vám co nejdříve.</p>
        <p class="done-sign">Tým FérSazby</p>
      </div>
    </div>
  </div>
</section>`;
};

// ---------- srovnání nabídek ----------
const offers = (c) => `
<section class="sec offers${c.home ? ' offers-home' : ''}" id="nabidky">
  <div class="wrap">
    <div class="offers-head">
      <div>
        <p class="eyebrow">Srovnání nabídek</p>
        <h2 class="h2">Kolik byste platili<br>u jednotlivých bank</h2>
      </div>
      <p class="offers-for" data-offers-for></p>
    </div>
    <div class="offers-grid" data-nosnippet>   <!-- čísla z kalkulačky Google neukazuje v popisku výsledku, bere popis stránky (Denisa 19. 12.); mezery mezi prvky níž jsou kvůli strojovému čtení -->
      <article class="offer-ours">
        <p class="offer-tag" data-o="tag">${c.home ? c.name : 'Fér sazba'}</p>
        <p class="offer-rate"><span data-o="our-rate">${pct(RATES[c.key].our)}</span> <small>úroková sazba od</small></p>
        <p class="offer-pay"><span>Měsíční splátka od</span> <b data-o="our-pay">—</b></p>
        <p class="offer-diff" data-o="our-save"></p>
        <a class="btn btn-go" href="#formular"><span>Mám zájem o fér sazbu</span>${icon('arrow')}</a>
      </article>
      <div class="offer-box">
        <div class="offer-legend" aria-hidden="true"><span class="lg-base">Splátka s fér sazbou</span><span class="lg-over">Co byste u banky platili navíc</span></div>
        <ol class="offer-list" data-o="list"></ol>
        <button type="button" class="offer-more" data-o="more" hidden>Ukázat všechny banky</button>
      </div>
    </div>
    <p class="fine fine-params">Doba splatnosti je od 12 do 360&nbsp;měsíců podle typu úvěru. RPSN od 4,04&nbsp;% do 22,2&nbsp;%.</p>   <!-- Denisa st 9. 12. 20:06 a 20:09 (fotky IMG_5785–5786); 14. 12. 9:50 (IMG_5788) obecně bez rozlišení typu, spotřebitelský jde přes stavební spoření až na 300 měsíců, kalkulačka 240. Google Ads (osobní půjčky) chce na stránce nejkratší a nejdelší splatnost a nejvyšší RPSN, viditelně a odděleně od reprezentativního příkladu; hypotéky do té zásady nespadají. -->
    ${[['spotreb', c.key !== 'hypoteka', 'Reprezentativní příklad: spotřebitelský úvěr ve výši 300&nbsp;000&nbsp;Kč, doba splatnosti 96&nbsp;měsíců, úroková sazba 3,97&nbsp;%, RPSN 4,04&nbsp;%, měsíční splátka 3&nbsp;653&nbsp;Kč, celková částka splatná spotřebitelem 350&nbsp;688&nbsp;Kč. Uvedené informace jsou pouze orientační, konečné parametry se mohou lišit v&nbsp;závislosti na vaší schopnosti splácet a&nbsp;dalších podmínkách.'],
       ['hypoteka', c.key === 'hypoteka', 'Reprezentativní příklad: hypoteční úvěr ve výši 4&nbsp;000&nbsp;000&nbsp;Kč, doba splatnosti 360&nbsp;měsíců, úroková sazba 5,19&nbsp;%, RPSN 5,32&nbsp;%, měsíční splátka 21&nbsp;940&nbsp;Kč, celková částka splatná spotřebitelem 7&nbsp;898&nbsp;258&nbsp;Kč. Úvěr je zajištěn nemovitostí, sazby se fixují na omezenou dobu. Uvedené informace jsou pouze orientační, konečné parametry se mohou lišit v&nbsp;závislosti na vaší schopnosti splácet a&nbsp;dalších podmínkách.']]
      .map(([k, on, t]) => `<p class="fine fine-ex" data-ex="${k}"${on ? '' : ' hidden'}>${t}</p>`).join('')}   <!-- texty doslova od Denisy 7. 12. (oba obsahují i obecnou větu, samostatná .fine-gen pryč; „splátka“ opraveno na „splatná“, Vojta 7. 12.) -->
  </div>
</section>`;

// ---------- pruh s čísly (prvek šablony money2u) ----------
const statBand = (c) => `
<section class="stats" aria-label="FérSazby v číslech">
  <div class="wrap stats-in">
    <div><b>${pct(RATES[c.key].our).replace(' %', '<small>%</small>')}</b> <span>sazba od</span></div>
    <div><b>${RATES[c.key].banks.length}</b> <span>bank ve srovnání</span></div>
    <div><b>${SITE.clients.replace('+', '<small>+</small>')}</b> <span>spokojených klientů</span></div>
    <div><b>${SITE.volume.replace('+', '<small>+</small>')}</b> <span>Kč v&nbsp;úvěrech a&nbsp;hypotékách</span></div>
  </div>
</section>`;

const usesGrid = (c, u) => `
    <div class="uses-grid">
      ${u.items.map((it, i) => {
        const n = it.roky ? it.roky * 12 : it.mesice;
        return `
      <article class="flip" data-castka="${it.castka}" ${it.roky ? `data-roky="${it.roky}"` : `data-mesice="${it.mesice}"`}>
        <div class="flip-in">
          <div class="flip-front">
            <div class="flip-top"><span class="flip-ic">${icon(it.icon)}</span><span class="flip-n">0${i + 1}</span></div>
            <h3>${it.name}</h3>
            <p>${it.front}</p>
            <button type="button" class="flip-go" aria-expanded="false">Otočit${icon('flip')}</button>
          </div>
          <div class="flip-back" aria-hidden="true" inert>
            <p class="flip-k">Třeba takhle</p>
            <p class="flip-sum">${fmt(it.castka)}&nbsp;Kč <span>na ${it.roky ? it.roky + ' let' : it.mesice + ' měsíců'}</span></p>
            <p class="flip-pay"><span>splátka od</span>${kc(pmt(it.castka, RATES[c.key].our, n))}</p>
            <p class="flip-txt">${it.back}</p>
            <div class="flip-act">
              <button type="button" class="flip-calc">${CONTENT[c.key]?.flipCta || 'Spočítat moje číslo'}${icon('arrow')}</button>
              <button type="button" class="flip-close" aria-label="Otočit zpět">${icon('x')}</button>
            </div>
          </div>
        </div>
      </article>`;
      }).join('')}
    </div>`;

// ---------- na co to bude (otočné karty, prvek šablony money2u) ----------
const uses = (c) => {
  const u = CONTENT[c.key]?.uses; if (!u) return '';
  return `
<section class="sec uses" id="na-co">
  <div class="wrap">
    <div class="sec-head sec-head-split">
      <div>
        <p class="eyebrow">${u.kicker}</p>
        <h2 class="h2">${u.h}</h2>
      </div>
      <p class="sec-lead">${u.p}</p>
    </div>
    ${usesGrid(c, u)}
  </div>
</section>`;
};

// ---------- sami v bance × s FérSazby ----------
const versus = (c) => `
<section class="sec vs" id="proc-fersazby">
  <div class="wrap">
    <div class="sec-head">
      <p class="eyebrow eyebrow-light">Proč přes FérSazby</p>
      <h2 class="h2">Sami na pobočce,<br>nebo <em>s námi</em>?</h2>
    </div>
    <div class="vs-table" role="table" aria-label="Srovnání: sami v bance a s FérSazby">
      <div class="vs-row vs-top" role="row"><span role="columnheader" class="vs-k"><span class="sr">Co</span></span><span role="columnheader" class="vs-a">Sami v bance</span><span role="columnheader" class="vs-b">S FérSazby</span></div>
      ${(CONTENT[c.key]?.versus || CONTENT.versus).map(([k, a, b]) => `<div class="vs-row" role="row"><span role="rowheader" class="vs-k">${k}</span><span role="cell" class="vs-a">${icon('x')}<span>${a}</span></span><span role="cell" class="vs-b">${icon('check')}<span>${b.replace('%RATE%', pct(c.home ? MIN_RATE : RATES[c.key].our))}</span></span></div>`).join('')}
    </div>
  </div>
</section>`;

// ---------- citace v úvodu podstránky ----------
const heroQuote = (c) => {
  const q = CONTENT[c.key]?.heroQuote; if (!q) return '';
  return `<figure class="hq"><span class="rv-av" aria-hidden="true">${initials(q.name)}</span><div><blockquote><p>${q.text}</p></blockquote><figcaption>${q.name} · <a href="#recenze">další recenze</a></figcaption></div></figure>`;
};

// ---------- úvodní stránka: sekce služeb (jedna stránka, menu sjíždí sem) ----------
const EX = {
  uver: () => `Úvěr 300&nbsp;000&nbsp;Kč na 10 let: splátka od <b>${kc(pmt(300000, RATES.uver.our, 120))}</b>`,
  konsolidace: () => `Dluh 500&nbsp;000&nbsp;Kč, dnes splácíte 9&nbsp;500&nbsp;Kč: nově od <b>${kc(pmt(500000, RATES.konsolidace.our, 120))}</b>`,
  hypoteka: () => `Hypotéka 4&nbsp;mil.&nbsp;Kč na 30 let: splátka od <b>${kc(pmt(4000000, RATES.hypoteka.our, 360))}</b>`,
};
const catSection = (c, i) => {
  const u = CONTENT[c.key]?.uses;
  return `
<section class="sec svc svc-${c.key}${i % 2 ? ' svc-flip' : ''}" id="${c.anchor}" data-cat="${c.key}">
  <div class="wrap">
    <div class="svc-head">
      <figure class="svc-img"><picture><source media="(max-width: 700px)" srcset="/assets/${c.photo}-700.webp"><img src="/assets/${c.photo}-1200.webp" alt="" loading="lazy" width="1200" height="900"></picture>
        <figcaption class="svc-rate"><span>sazba od</span><b>${pct(RATES[c.key].our)}</b></figcaption>
      </figure>
      <div class="svc-txt">
        <p class="eyebrow"><span class="svc-n">0${i + 1}</span>${c.name}</p>
        <h2 class="h2">${c.h1}</h2>
        <p class="svc-lead">${c.lead}</p>
        <p class="svc-ex">${EX[c.key]()}</p>
        <a class="btn btn-go svc-go" href="#spocitat" data-pick="${c.key}"><span>${c.cta}</span>${icon('arrow')}</a>
      </div>
    </div>
    ${u ? `<div class="svc-uses">
      <div class="svc-uses-h"><h3>${u.h.replace(/<br>/g, ' ')}</h3><p>${u.p}</p></div>
      ${usesGrid(c, u)}
    </div>` : ''}
  </div>
</section>`;
};

// Strukturovaná data pro Google, Bing, Seznam a AI vyhledávače (SEO/GEO 8. 12. 2026, Vojta).
// Jen fakta, která jsou na webu nebo v obchodních podmínkách; FAQ přesně podle viditelných dotazů.
const strip = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const ORG = SITE.url + '/#org', WEB = SITE.url + '/#web';
// Lidé hledají i „fer sazby“ dvěma slovy (Denisa 19. 12.), Google to opravuje na „fed sazby“.
const ALT = ['FérSazby', 'Fér sazby', 'Fer sazby', 'fersazby.cz'];
const ld = ({ path = '/', title, desc, crumb, svc = null, faqOn = true } = {}) => {
  const url = SITE.url + (path === '/' ? '/' : path);
  const graph = [
    { '@type': 'FinancialService', '@id': ORG, name: 'FérSazby.cz', alternateName: ALT, url: SITE.url + '/',
      logo: SITE.url + '/icon-512.png', image: SITE.url + '/assets/og.jpg', email: SITE.email, telephone: SITE.phone.replace(/\s/g, ''),
      description: 'Zprostředkování a srovnání spotřebitelských úvěrů, konsolidací půjček a hypoték u bank v České republice. Konzultace online i telefonicky po celé ČR.',
      address: { '@type': 'PostalAddress', streetAddress: 'U Nemocnice 2388', addressLocality: 'Frýdek-Místek', postalCode: '738 01', addressCountry: 'CZ' },
      areaServed: { '@type': 'Country', name: 'Česká republika' }, inLanguage: 'cs', currenciesAccepted: 'CZK',
      knowsAbout: ['konsolidace půjček', 'sloučení půjček', 'refinancování úvěrů', 'spotřebitelský úvěr', 'hypotéka', 'refinancování hypotéky'],
      contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', telephone: SITE.phone.replace(/\s/g, ''), email: SITE.email, areaServed: 'CZ', availableLanguage: 'cs' },
      hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Služby FérSazby', itemListElement: ACTIVE.map((c) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: c.name, url: `${SITE.url}/${c.slug}` } })) } },
    { '@type': 'WebSite', '@id': WEB, url: SITE.url + '/', name: 'FérSazby.cz', alternateName: ALT, inLanguage: 'cs', publisher: { '@id': ORG } },
    { '@type': 'WebPage', '@id': url + '#stranka', url, name: title, description: desc, inLanguage: 'cs', isPartOf: { '@id': WEB }, about: { '@id': ORG },
      ...(crumb ? { breadcrumb: { '@id': url + '#drobecky' } } : {}), ...(svc ? { mainEntity: { '@id': url + '#sluzba' } } : {}) },
  ];
  if (crumb) graph.push({ '@type': 'BreadcrumbList', '@id': url + '#drobecky', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'FérSazby', item: SITE.url + '/' }, { '@type': 'ListItem', position: 2, name: crumb, item: url }] });
  if (svc) graph.push({ '@type': 'Service', '@id': url + '#sluzba', name: svc.name, serviceType: svc.type, description: strip(svc.desc), url,
    provider: { '@id': ORG }, areaServed: { '@type': 'Country', name: 'Česká republika' }, audience: { '@type': 'Audience', audienceType: 'spotřebitelé' } });
  if (faqOn) graph.push({ '@type': 'FAQPage', '@id': url + '#dotazy', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: strip(q), acceptedAnswer: { '@type': 'Answer', text: strip(a) } })) });
  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>`;
};
const SVC_TYPE = { konsolidace: 'Konsolidace půjček a úvěrů', uver: 'Spotřebitelský úvěr', hypoteka: 'Hypoteční úvěr' };

// Jedna stránka (Denisa 27. 11.): kalkulačka → loga bank (Denisa 2. 12.: „přehoďte banky zpátky, jak to bylo“) → srovnání bank → poptávka,
// pak JEN jedna služba podle výběru v menu nebo v kalkulačce (ne všechny tři pod sebou), Proč přes FérSazby, Jak to funguje,
// recenze, Kdo za tím stojí, časté dotazy a kontakt (pořadí podle Denisy, WhatsApp 27. 11. 22:03).
const home = () => typo(`${head({ title: 'FérSazby.cz | Konsolidace půjček, úvěr a hypotéka za fér sazbu', desc: `Konsolidace půjček, úvěr na cokoliv i hypotéka. Spočítejte si splátku a podívejte se, kolik byste platili u jednotlivých bank. Fér sazby od ${pct(MIN_RATE)}.`, path: '/', extraHead: ld({ path: '/', title: 'FérSazby.cz | Konsolidace půjček, úvěr a hypotéka za fér sazbu', desc: `Konsolidace půjček, úvěr na cokoliv i hypotéka. Spočítejte si splátku a podívejte se, kolik byste platili u jednotlivých bank. Fér sazby od ${pct(MIN_RATE)}.` }) + '\n<link rel="preload" as="image" fetchpriority="high" href="/assets/hero-pokoj-1536.webp" media="(min-width: 861px)">\n<link rel="preload" as="image" fetchpriority="high" href="/assets/hero-pokoj-m-900.webp" media="(max-width: 860px)">' })}
<body class="pg-home">
${header('', false, true)}
<main id="obsah">
  ${heroV2()}
  ${bankLogos()}
  ${offers({ ...ACTIVE[0], home: true })}
  ${leadForm(null)}
  <div class="svc-sw">${ACTIVE.map(catSection).join('')}</div>
  ${versus({ key: 'home', home: true })}
  ${steps()}
  ${reviews()}
  ${mapSection()}
  ${faq('home')}
  ${contactSection(true)}
</main>
${footer(true)}
${scripts()}`);

// ---------- stránka kategorie ----------
const catPage = (c) => typo(`${head({ title: c.title, desc: c.desc, path: '/' + c.slug, extraHead: ld({ path: '/' + c.slug, title: c.title, desc: c.desc, crumb: c.name, svc: { name: c.name, type: SVC_TYPE[c.key], desc: c.lead } }) })}
<body class="pg-cat pg-${c.key}">
${header(c.key)}
<main id="obsah">
  <section class="phero">
    <div class="phero-bg" style="--img:url(/assets/${c.photo}-1200.webp)" aria-hidden="true"></div>
    <div class="wrap phero-in">
      <div class="phero-txt">
        <nav class="crumbs" aria-label="Drobečková navigace"><a href="/">FérSazby</a><span>/</span><span aria-current="page">${c.name}</span></nav>
        <h1>${c.h1}</h1>
        <p class="hero-lead">${c.lead}</p>
        <ul class="ticks ticks-light">
          <li>${icon('check')} Srovnání bank zdarma</li>
          <li>${icon('check')} Vyjednáme lepší podmínky</li>
          <li>${icon('check')} Vyřídíme to za vás</li>
        </ul>
        ${heroQuote(c)}
      </div>
      <div class="calc-card calc-card-single" id="kalkulacka">
        <p class="calc-title">${icon(c.icon)} ${c.cta}</p>
        ${calcPanel(c, 'p', 'page')}
      </div>
    </div>
  </section>
  ${statBand(c)}
  ${offers(c)}
  ${reviews(c.key)}
  ${leadForm(c)}
  ${uses(c)}
  ${versus(c)}
  ${steps()}
  ${faq(c.key)}
  ${contactBand(c.key)}
</main>
${footer()}
${scripts()}`);

// ---------- kontakt (sekce na úvodu, stejná i na /kontakt) ----------
const TEMATA = [['konsolidace', 'Konsolidace', 'layers'], ['uver', 'Nový úvěr', 'wallet'], ['hypoteka', 'Hypotéka', 'home'], ['jine', 'Něco jiného', 'chat']];
const contactSection = (home) => `
  <section class="kt" id="kontakt">
    <div class="wrap kt-grid">
      <div class="kt-txt">
        <p class="eyebrow eyebrow-light">Kontakt</p>
        ${home ? '<h2 class="kt-h">' : '<h1>'}Napište, s čím<br><em>potřebujete pomoct</em>${home ? '</h2>' : '</h1>'}
        <p class="kt-lead">Čtyři políčka a jedno tlačítko. Zpráva nám přijde rovnou do mailu a ozveme se vám. Žádný e-mail si psát nemusíte.</p>
        <ul class="kt-ticks">
          <li>${icon('check')} Ozveme se vám co nejdříve</li>
          <li>${icon('mail')} Raději e-mailem? <a href="mailto:${SITE.email}">${SITE.email}</a></li>
        </ul>
      </div>
      <div class="kt-card">
        <form class="kt-form" novalidate>
          <div class="fld"><label class="fld-l" for="k-jmeno">Jméno a příjmení</label><input class="txt" id="k-jmeno" name="jmeno" autocomplete="name" required></div>
          <div class="fld-2">
            <div class="fld"><label class="fld-l" for="k-email">E-mail</label><input class="txt" id="k-email" name="email" type="email" autocomplete="email" inputmode="email" required></div>
            <div class="fld"><label class="fld-l" for="k-tel">Telefon</label><input class="txt" id="k-tel" name="telefon" type="tel" autocomplete="tel" inputmode="tel" placeholder="777 123 456" required></div>
          </div>
          <fieldset class="kt-topics"><legend>S čím potřebujete pomoct?</legend>
            ${TEMATA.map(([v, l, ic]) => `<label><input type="radio" name="tema" value="${v}" required><span>${icon(ic)}${l}</span></label>`).join('')}
          </fieldset>
          <div class="fld"><label class="fld-l" for="k-zprava">Chcete něco dodat? <small>(nepovinné)</small></label><textarea class="txt" id="k-zprava" name="zprava" rows="3" maxlength="2000" placeholder="Třeba kolik potřebujete nebo kdy se vám hodí zavolat"></textarea></div>
          <input type="text" name="firma" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
          <div class="ts-box" data-ts data-sitekey="0x4AAAAAAGcvLdat7T0gWP2-"></div>
          <p class="form-err" role="alert" hidden></p>
          <button class="btn btn-go btn-wide" type="submit"><span>Odeslat</span>${icon('send')}</button>
          <p class="form-fine">Odesláním souhlasíte s <a href="/obchodni-podminky.pdf" target="_blank" rel="noopener">obchodními podmínkami</a> a s tím, že vás kvůli zprávě kontaktujeme. <a href="/obchodni-podminky.pdf" target="_blank" rel="noopener">Jak nakládáme s osobními údaji</a></p>
        </form>
        <div class="done kt-done" hidden tabindex="-1">
          <div class="done-ic">${icon('check')}</div>
          <h2>Děkujeme, zprávu máme</h2>
          <p>Ozveme se vám co nejdříve na <b data-kt-mail></b> nebo na telefon.</p>
          <p class="done-sign">Tým FérSazby</p>
          <a class="link" href="${home ? '' : '/'}#spocitat">Zpět na kalkulačky</a>
        </div>
      </div>
    </div>
  </section>`;
const contactPage = () => typo(`${head({ title: 'Kontakt | FérSazby.cz', desc: 'Napište nám, s čím potřebujete pomoct. Krátký formulář, zpráva přijde rovnou na info@fersazby.cz.', path: '/kontakt', extraHead: ld({ path: '/kontakt', title: 'Kontakt | FérSazby.cz', desc: 'Kontakt na FérSazby.cz', crumb: 'Kontakt', faqOn: false }).replace('"@type":"WebPage"', '"@type":"ContactPage"') })}
<body class="pg-kontakt">
${header('kontakt', true)}
<main id="obsah">
${contactSection(false)}
</main>
${footer()}
${scripts()}`);

// Údaje o zprostředkovateli sem přesunuté z patičky (Denisa 27. 11.). Správce musí být jmenovitě uvedený (GDPR).
const privacy = () => typo(`${head({ title: 'Ochrana osobních údajů | FérSazby.cz', desc: 'Jak zpracováváme osobní údaje z formulářů na webu FérSazby a kdo službu zprostředkovává.', path: '/ochrana-osobnich-udaju' })}
<body class="pg-text">
${header('', true)}
<main id="obsah" class="sec text-page"><div class="wrap narrow">
<h1 class="h2">Ochrana osobních údajů</h1>
<p>Tady najdete, jaké osobní údaje na webu FérSazby.cz zpracováváme, proč, jak dlouho a jaká máte práva.</p>
<h2>Kdo údaje zpracovává</h2>
<p>Správcem osobních údajů je ${SITE.person}, IČ ${SITE.ico}, se sídlem ${SITE.address}, provozovatelka webu FérSazby.cz. Napsat nám můžete na <a href="mailto:${SITE.email}">${SITE.email}</a>.</p>
<h2>Jaké údaje a proč</h2>
<p>Z poptávky u kalkulačky zpracováváme jméno, příjmení, e-mail, telefon a údaje, které sami vyplníte: výši a druh úvěru, čistý příjem a jeho zdroj, bydlení a odpovědi na otázky o exekucích, záznamech v registru dlužníků a prodlení se splácením. Z kontaktního formuláře zpracováváme jméno, e-mail, telefon, téma a text zprávy.</p>
<p>Údaje používáme jen k tomu, abychom vás kontaktovali, posoudili vaši situaci, porovnali nabídky bank a připravili nezávaznou nabídku. Právním základem je provedení opatření před uzavřením smlouvy na vaši žádost (čl. 6 odst. 1 písm. b) GDPR). Bez těchto údajů vám nabídku připravit nemůžeme. Vyplnění je dobrovolné a nikdo vás k němu nenutí.</p>
<h2>Ověření telefonu a ochrana proti zneužití</h2>
<p>U poptávky z kalkulačky odešleme na zadané číslo jednorázový kód v SMS. Kód ověří, že poptávku posíláte vy a že nikdo nepoužil cizí číslo. Abychom web ochránili před roboty a hromadným odesíláním, krátce si pamatujeme IP adresu, ze které formulář přišel (nejdéle hodinu). Děláme to z oprávněného zájmu na bezpečnosti webu (čl. 6 odst. 1 písm. f) GDPR).</p>
<h2>Jak dlouho údaje uchováváme</h2>
<p>Pokud spolupráce nevznikne, údaje smažeme nejpozději do 12 měsíců od poslední komunikace. Pokud vznikne, uchováváme je po dobu, kterou nám ukládají předpisy o zprostředkování úvěrů a o opatřeních proti legalizaci výnosů z trestné činnosti.</p>
<h2>Komu údaje předáváme</h2>
<p>Vaši poptávku vyřizuje finanční poradce z týmu FérSazby. Pokud si to přejete, předáme údaje bance nebo stavební spořitelně, u které o úvěr žádáte, a společnosti ${SITE.represented}, jejímž jménem úvěry zprostředkováváme.</p>
<p>Technicky nám pomáhají zpracovatelé, kteří s údaji smějí nakládat jen podle našich pokynů: provozovatel webu a e-mailu (Gomatela), poskytovatel SMS brány BulkGate (TOPefekt s.r.o.) a Cloudflare, přes který web běží, který chrání jeho bezpečnost a u poptávkového formuláře ověřuje, že ho neposílá robot. Cloudflare může údaje zpracovávat i mimo EU, a to na základě rámce EU–USA pro ochranu osobních údajů a standardních smluvních doložek.</p>
<h2>Cookies a měření</h2>
<p>Web nepoužívá žádné cookies ani nástroje na měření návštěvnosti nebo reklamu. Pokud je v budoucnu přidáme, zeptáme se vás nejdřív na souhlas.</p>
<h2>Vaše práva</h2>
<p>Máte právo na přístup ke svým údajům, jejich opravu, výmaz, omezení zpracování a přenositelnost. Proti zpracování z oprávněného zájmu můžete vznést námitku. Automatizované rozhodování ani profilování nepoužíváme. Stačí napsat na <a href="mailto:${SITE.email}">${SITE.email}</a>, odpovíme nejpozději do měsíce. Stížnost můžete podat u Úřadu pro ochranu osobních údajů, Pplk. Sochora 27, 170 00 Praha 7, <a href="https://uoou.gov.cz" rel="noopener">uoou.gov.cz</a>.</p>
<h2 id="zprostredkovatel">Informace o zprostředkovateli</h2>
<p>${SITE.person}, IČ ${SITE.ico}, se sídlem ${SITE.address}, je vázanou zástupkyní společnosti ${SITE.represented}, IČ ${SITE.representedIco}, se sídlem ${SITE.representedAddress}, a je zapsaná v registru zprostředkovatelů České národní banky (<a href="https://jerrs.cnb.cz/apljerrsdad/JERRS.WEB07.INTRO_PAGE?p_lang=cz" rel="noopener">ověření v registru ČNB</a>). Uvedené sazby a splátky jsou orientační, konečné podmínky stanoví banka podle vaší situace.</p>
<p class="form-fine">Platí od 1. 12. 2026.</p>
</div></main>
${footer()}
${scripts()}`);

// index.html se zapisuje až níž: úvod má hero 5 (předání domečku s perem), vybrala Denisa 2. 12.
// ---------- NÁVRH pozadí hera (Vojta 30. 11. 2026), jen /navrh-hero, ostrý úvod beze změny ----------
// Stejné texty a kalkulačka jako ostrý úvod. Jiná fotka: dům za modré hodinky, nebe je tmavé samo,
// takže nadpis i menu leží na něm bez přechodu přes fotku. Výhody v jednom řádku, poznámky pod tlačítkem.
const NOTE_RE = /<p class="hv-note">[\s\S]*?<\/p>/g;
const homeV3 = () => home()
  .replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex">')
  .replace(/\n<link rel="preload" as="image"[^>]*>/g, '\n<link rel="preload" as="image" fetchpriority="high" href="/assets/hero-zapad-2400.webp" media="(min-width: 861px)">\n<link rel="preload" as="image" fetchpriority="high" href="/assets/hero-zapad-m-1000.webp" media="(max-width: 860px)">')
  .replace('</head>', `<link rel="stylesheet" href="/hero-v3.css?v=${V}">\n</head>`)
  .replace('<body class="pg-home">', '<body class="pg-home hv3">')
  .replace(/<picture class="hv-pic">[\s\S]*?<\/picture>/, `<picture class="hv-pic">
      <source media="(max-width: 860px)" srcset="/assets/hero-zapad-m-1000.webp">
      <source media="(max-width: 1600px)" srcset="/assets/hero-zapad-1600.webp">
      <img src="/assets/hero-zapad-2400.webp" alt="" width="2400" height="1350" fetchpriority="high">
    </picture>`)
  .replace(/<p><b>Tým FérSazby<\/b><\/p>/, `<p class="hv-team">${markSvg('hv-team-mark')}<b>Tým FérSazby</b></p>`)
  .replace(NOTE_RE, '')
  .replace(/(<button class="btn btn-go" type="submit">[\s\S]*?<\/button>)/g, '$1\n    <p class="hv-res-note">Nezávazně · Údaje slouží jen k&nbsp;poptávce</p>');
writeFileSync(new URL('navrh-hero.html', OUT), homeV3());
// ---------- NÁVRH 2 hera (Vojta 30. 11. 2026): tmavě modré hero, hlavní motiv 3D znak FérSazby (světlou verzi Vojta odmítl) ----------
// Znak (procento s fajfkou) vyrenderovaný v Blenderu (scratchpad b3d/mark.py), krémové pozadí, tmavé písmo,
// výhody jako tři odznaky, kalkulačka stejná. Jen /navrh-hero-2, ostrý úvod beze změny.
const homeV4 = () => home()
  .replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex">')
  .replace(/\n<link rel="preload" as="image"[^>]*>/g, '\n<link rel="preload" as="image" fetchpriority="high" href="/assets/znak-3d-modry-1200.webp">')
  .replace('</head>', `<link rel="stylesheet" href="/hero-v4.css?v=${V}">\n</head>`)
  .replace('<body class="pg-home">', '<body class="pg-home hv4">')
  .replace(/<picture class="hv-pic">[\s\S]*?<\/picture>/, `<div class="hv-3d" aria-hidden="true"><img src="/assets/znak-3d-modry-1200.webp" srcset="/assets/znak-3d-modry-600.webp 418w, /assets/znak-3d-modry-1200.webp 837w" sizes="(max-width: 860px) 70vw, 34vw" alt="" width="837" height="936" fetchpriority="high"></div>`)
  .replace(/<p><b>Tým FérSazby<\/b><\/p>/, `<p class="hv-team">${markSvg('hv-team-mark')}<b>Tým FérSazby</b></p>`)
  .replace(NOTE_RE, '')
  .replace(/(<button class="btn btn-go" type="submit">[\s\S]*?<\/button>)/g, '$1\n    <p class="hv-res-note">Nezávazně · Údaje slouží jen k&nbsp;poptávce</p>')
  .replace('</body>', `<script>(()=>{const h=document.querySelector('.hv'),m=document.querySelector('.hv-3d');if(!h||!m||matchMedia('(prefers-reduced-motion: reduce)').matches||!matchMedia('(hover: hover)').matches)return;h.addEventListener('pointermove',e=>{const r=h.getBoundingClientRect();m.style.setProperty('--x',((e.clientX-r.left)/r.width-.5).toFixed(3));m.style.setProperty('--y',((e.clientY-r.top)/r.height-.5).toFixed(3))});h.addEventListener('pointerleave',()=>{m.style.setProperty('--x',0);m.style.setProperty('--y',0)})})();</script>\n</body>`);
writeFileSync(new URL('navrh-hero-2.html', OUT), homeV4());
// ---------- NÁVRH 3 hera (Vojta 30. 11. 2026): „bankovka“ ----------
// Za heroem ochranná rozeta jako na penězích (gilošé, počítané křivky), hlavní motiv obří živé číslo,
// kolik klient ušetří proti nejdražší bance za celou splatnost. Texty a kalkulačka stejné. Jen /navrh-hero-3.
// Gilošé jako na bankovce: pásy z vlnitých linek r = R + A·sin(n·t + φ), dvě proti sobě posunuté rodiny se prolínají.
// Linky jsou v samostatném souboru (/assets/rozeta.svg, ať HTML nebobtná), mikrotext po obvodu je inline.
const rozetaSvg = () => {
  const band = (R, A, n, K, pts) => {
    const out = [];
    for (const fam of [0, 1]) for (let k = 0; k < K; k++) {
      const ph = (k / K) * Math.PI * 2 / n * (fam ? -1 : 1) + (fam ? Math.PI / n : 0);
      let d = '';
      for (let i = 0; i <= pts; i++) {
        const t = (i / pts) * Math.PI * 2;
        const r = R + A * Math.sin(n * t + ph * n) * (fam ? 1 : 1);
        d += (i ? 'L' : 'M') + Math.round(r * Math.cos(t) * 2) / 2 + ' ' + Math.round(r * Math.sin(t) * 2) / 2;
      }
      out.push(`<path class="b${fam}" d="${d}Z"/>`);
    }
    return out.join('');
  };
  const circ = (r, c = 'c') => `<circle class="${c}" r="${r}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-560 -560 1120 1120"><style>path,circle{fill:none;stroke-width:1.1}.b0{stroke:#99C6C3;stroke-opacity:.5}.b1{stroke:#BFDCDA;stroke-opacity:.32}.c{stroke:#99C6C3;stroke-opacity:.55}.c2{stroke:#99C6C3;stroke-opacity:.3}</style>
${band(494, 16, 90, 7, 1440)}${circ(516)}${circ(472)}
${band(370, 34, 54, 9, 1200)}${circ(410, 'c2')}${circ(330, 'c2')}
${band(250, 30, 36, 8, 900)}${circ(214, 'c2')}
</svg>`;
};
writeFileSync(new URL('assets/rozeta.svg', OUT), rozetaSvg());
const guilloche = () => {
  const text = 'FÉRSAZBY · FÉR SAZBA · ÚVĚR · KONSOLIDACE · HYPOTÉKA · ';
  return `<img class="g-img" src="/assets/rozeta.svg?v=${V}" alt="" width="1120" height="1120">
<svg class="g-svg" viewBox="-560 -560 1120 1120" aria-hidden="true">
  <defs><path id="g-tp" d="M-441 0a441 441 0 1 1 882 0a441 441 0 1 1 -882 0"/></defs>
  <text class="g-t"><textPath href="#g-tp">${text.repeat(3)}</textPath></text>
</svg>`;
};
const homeV5 = () => home()
  .replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex">')
  .replace(/\n<link rel="preload" as="image"[^>]*>/g, '')
  .replace('</head>', `<link rel="stylesheet" href="/hero-v5.css?v=${V}">\n</head>`)
  .replace('<body class="pg-home">', '<body class="pg-home hv5">')
  .replace(/<picture class="hv-pic">[\s\S]*?<\/picture>/, `<div class="g-wrap">${guilloche()}</div>`)
  .replace('<div class="wrap hv-in">', `<div class="wrap hv-in">
    <div class="sv" aria-live="polite">
      <p class="sv-k">Tolik můžete ušetřit</p>
      <p class="sv-n"><b data-sv="total">0</b><i>Kč</i></p>
      <p class="sv-s"><span data-sv="term">za 20 let</span> proti nejdražší bance</p>
      <p class="sv-cmp"><span>S FérSazby <b data-sv="our">0 Kč</b> měsíčně</span><span>U nejdražší banky <s data-sv="worst">0 Kč</s></span></p>
    </div>`)
  .replace(/<p><b>Tým FérSazby<\/b><\/p>/, `<p class="hv-team">${markSvg('hv-team-mark')}<b>Tým FérSazby</b></p>`)
  .replace(NOTE_RE, '')
  .replace(/(<button class="btn btn-go" type="submit">[\s\S]*?<\/button>)/g, '$1\n    <p class="hv-res-note">Nezávazně · Údaje slouží jen k&nbsp;poptávce</p>')
  .replace('</body>', `<script src="/hero-v5.js?v=${V}" defer></script>\n</body>`);
writeFileSync(new URL('navrh-hero-3.html', OUT), homeV5());
// ---------- NÁVRHY 4 a 5 hera (Denisa 1. 12. 2026: „můžeme na pozadí zkusit tento typ?“, poslala dvě fotky s domečkem v dlani) ----------
// Stavba jako /navrh-hero (fotka přes celé hero, stejné texty a kalkulačka), jen jiná fotka.
// Fotky jsou vlastní (GPT podle jejích předloh), ne stažené fotobanky: foto-src/hero-ruka-dum.webp, hero-predani-dum.webp.
const homeFoto = (k, cls) => homeV3()
  .replace(/\n<link rel="preload" as="image"[^>]*>/g, '')
  .replace('</head>', `<link rel="preload" as="image" fetchpriority="high" href="/assets/hero-${k}-1672.webp" media="(min-width: 861px)">\n<link rel="preload" as="image" fetchpriority="high" href="/assets/hero-${k}-m-1000.webp" media="(max-width: 860px)">\n<link rel="stylesheet" href="/hero-foto.css?v=${V}">\n</head>`)
  .replace('<body class="pg-home hv3">', `<body class="pg-home hv3 ${cls}">`)
  .replace(/<picture class="hv-pic">[\s\S]*?<\/picture>/, `<picture class="hv-pic">
      <source media="(max-width: 860px)" srcset="/assets/hero-${k}-m-1000.webp">
      <source media="(max-width: 1300px)" srcset="/assets/hero-${k}-1200.webp">
      <img src="/assets/hero-${k}-1672.webp" alt="" width="1672" height="941" fetchpriority="high">
    </picture>`);
writeFileSync(new URL('navrh-hero-4.html', OUT), homeFoto('ruka', 'hv-ruka'));
writeFileSync(new URL('navrh-hero-5.html', OUT), homeFoto('predani', 'hv-predani'));
// Úvodní stránka = hero 5 (Denisa 2. 12. 2026 poslala screenshot hera 5: „pro tohle pozadí se rozhodla“). Na rozdíl od návrhu je indexovaná.
const HOME_CANON = home().match(/<link rel="canonical"[^>]*>/)[0];
writeFileSync(new URL('index.html', OUT), homeFoto('predani', 'hv-predani').replace('<meta name="robots" content="noindex">', HOME_CANON));



for (const c of ACTIVE) writeFileSync(new URL(c.slug + '.html', OUT), catPage(c));
for (const c of CATS.filter((x) => x.active === false)) { const f = new URL(c.slug + '.html', OUT); if (existsSync(f)) unlinkSync(f); }
writeFileSync(new URL('kontakt.html', OUT), contactPage());
// Stránka ochrany osobních údajů zrušena 3. 12. 2026 (vše v PDF obchodních podmínek, /ochrana-osobnich-udaju → 301 na PDF v server.js).
writeFileSync(new URL('404.html', OUT), typo(`${head({ title: 'Stránka nenalezena | FérSazby.cz', desc: 'Tahle stránka neexistuje.', path: '/404', noindex: true })}
<body class="pg-text">
${header('', true)}
<main id="obsah" class="sec text-page"><div class="wrap narrow"><p class="eyebrow">Chyba 404</p><h1 class="h2">Tahle stránka tu není</h1><p>Zkuste začít kalkulačkou na <a href="/">úvodní stránce</a> nebo nám <a href="/#kontakt">napište</a>.</p></div></main>
${footer()}
${scripts()}`));
writeFileSync(new URL('sitemap.xml', OUT), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['', ...ACTIVE.map((c) => c.slug), 'kontakt'].map((p) => `  <url><loc>${SITE.url}/${p}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>`).join('\n')}
</urlset>
`);
// llms.txt: přehled webu pro AI vyhledávače a asistenty (ChatGPT, Claude, Perplexity, Gemini), SEO/GEO 8. 12. 2026.
// Bez sazeb a částek (reklama na úvěr s číslem musí mít reprezentativní příklad), čísla jsou v kalkulačce na webu.
writeFileSync(new URL('llms.txt', OUT), `# FérSazby.cz

> FérSazby.cz pomáhá lidem v České republice ke spotřebitelskému úvěru, konsolidaci půjček a hypotéce s výhodnou úrokovou sazbou. Kalkulačka na webu ukáže orientační splátku u jednotlivých bank, tým FérSazby pak nabídky bank porovná, vyjedná podmínky a celou žádost vyřídí s klientem online nebo po telefonu, po celé ČR.

## Služby

${ACTIVE.map((c) => `- [${c.name}](${SITE.url}/${c.slug}): ${strip(c.lead)}`).join('\n')}

## Jak to funguje

${STEPS.map(([h, p], i) => `${i + 1}. ${h}: ${p}`).join('\n')}

## Časté dotazy

${FAQ.map(([q, a]) => `- ${strip(q)} ${strip(a)}`).join('\n')}

## Spolupracující banky a spořitelny

${BANK_LOGOS.map((b) => b[1]).join(', ')}.

## Kontakt a provozovatel

- Telefon: ${SITE.phone}
- E-mail: ${SITE.email}
- Formulář: ${SITE.url}/kontakt
- Provozovatel: ${SITE.person}, IČO ${SITE.ico}, ${SITE.address}. Vázaný zástupce samostatného zprostředkovatele ${SITE.represented}, IČO ${SITE.representedIco}, zapsaný v registru České národní banky.
- [Obchodní podmínky, ochrana osobních údajů a reklamační řád](${SITE.url}/obchodni-podminky.pdf)

Sazby a splátky na webu jsou orientační, konečnou nabídku vždy určuje banka po posouzení žádosti.
`);
console.log('hotovo', V);
