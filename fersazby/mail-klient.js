// Potvrzovací e-mail klientovi po ověřené poptávce (Vojta 6. 12.: „víc do brandu“).
// Tabulky a inline styly kvůli Gmailu a Outlooku; písmo webu načte jen Apple Mail, jinde Arial.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SITE = 'https://fersazby.cz';
const NAVY = '#0D1F3A', TEAL = '#99C6C3', TEAL_D = '#2D7A76', CREAM = '#F7F5F0', MUTED = '#5B6B80';
const F = "'Plus Jakarta Sans',Arial,Helvetica,sans-serif";
const N = "'Poppins','Plus Jakarta Sans',Arial Black,Arial,sans-serif";

function clientMail({ jmeno, kategorie, kalkulace, phoneTxt }) {
  const sum = String(kalkulace || '').replace(/\s+/g, ' ').trim();
  const pay = (sum.match(/(?:splátka od|nově od)\s+([\d\s ]+Kč)/) || [])[1]?.trim() || '';
  const steps = [
    ['01', 'Ozveme se vám', 'Probereme vaši situaci a co přesně potřebujete.'],
    ['02', 'Porovnáme nabídky bank', 'Vyjednáme pro vás tu nejlepší sazbu.'],
    ['03', 'Vyřídíme to za vás', 'Podklady, žádost i komunikaci s bankou.'],
  ];

  const text = `Dobrý den,

děkujeme za poptávku na FérSazby.cz. Máme ji u sebe a ozveme se vám co nejdříve na číslo ${phoneTxt}.

Co jste poptali: ${kategorie}${sum ? '\n' + sum : ''}

Co bude dál:
${steps.map(([n, h, t]) => `${n} ${h}. ${t}`).join('\n')}

Kdybyste chtěli něco doplnit, odpovězte na tento e-mail nebo zavolejte na +420 737 202 797.

Tým FérSazby
${SITE}
`;

  const html = `<!DOCTYPE html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>Vaše poptávka na FérSazby.cz</title>
<style>
@font-face{font-family:'Plus Jakarta Sans';font-weight:200 800;src:url(${SITE}/fonts/plus-jakarta-sans-latin-ext.woff2) format('woff2')}
@font-face{font-family:'Poppins';font-weight:900;src:url(${SITE}/fonts/poppins-latin-ext.woff2) format('woff2')}
@media (max-width:620px){.px{padding-left:24px!important;padding-right:24px!important}.h1{font-size:28px!important}.big{font-size:34px!important}}
</style></head>
<body style="margin:0;padding:0;background:${CREAM}">
<div style="display:none;max-height:0;overflow:hidden">Poptávku máme u sebe, ozveme se vám co nejdříve.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CREAM}"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;border-collapse:separate">

<tr><td class="px" style="background:${NAVY};border-radius:22px 22px 0 0;padding:34px 44px 40px">
  <a href="${SITE}" style="text-decoration:none"><img src="${SITE}/mail/logo-light.png" width="159" height="30" alt="FérSazby.cz" style="display:block;border:0;width:159px;height:30px"></a>
  <p style="margin:40px 0 14px;font:700 12px/1 ${F};letter-spacing:.2em;text-transform:uppercase;color:${TEAL}">—&nbsp;&nbsp;Poptávka přijata</p>
  <h1 class="h1" style="margin:0;font:800 34px/1.12 ${F};letter-spacing:-.02em;color:#fff">Děkujeme, poptávku<br>máme <span style="color:${TEAL}">u&nbsp;sebe.</span></h1>
  <p style="margin:18px 0 0;font:400 16px/1.6 ${F};color:rgba(255,255,255,.72)">Dobrý den, ozveme se vám co nejdříve na číslo <b style="color:#fff;white-space:nowrap">${esc(phoneTxt)}</b>.</p>
</td></tr>

<tr><td class="px" style="background:#fff;padding:36px 44px 8px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CREAM};border-radius:18px"><tr><td style="padding:24px 26px">
    <p style="margin:0 0 10px;font:700 11px/1 ${F};letter-spacing:.18em;text-transform:uppercase;color:${TEAL_D}">Co jste poptali</p>
    <p style="margin:0;font:800 20px/1.3 ${F};color:${NAVY}">${esc(kategorie)}</p>
    ${pay ? `<p style="margin:16px 0 0;font:500 13px/1 ${F};color:${MUTED}">Měsíční splátka od</p>
    <p class="big" style="margin:6px 0 0;font:900 40px/1.05 ${N};letter-spacing:-.02em;color:${NAVY}">${esc(pay)}</p>` : ''}
    ${sum ? `<p style="margin:14px 0 0;padding-top:14px;border-top:1px solid rgba(13,31,58,.1);font:400 14px/1.55 ${F};color:${MUTED}">${esc(sum)}</p>` : ''}
  </td></tr></table>
</td></tr>

<tr><td class="px" style="background:#fff;padding:28px 44px 8px">
  <p style="margin:0 0 18px;font:800 20px/1.2 ${F};color:${NAVY}">Co bude dál</p>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
  ${steps.map(([n, h, t], i) => `<tr>
    <td width="44" valign="top" style="padding:0 0 ${i < 2 ? 18 : 0}px"><div style="width:36px;height:36px;border-radius:50%;background:${NAVY};color:#fff;font:800 13px/36px ${F};text-align:center">${n}</div></td>
    <td valign="top" style="padding:0 0 ${i < 2 ? 18 : 0}px 6px"><p style="margin:0;font:700 16px/1.3 ${F};color:${NAVY}">${h}</p><p style="margin:3px 0 0;font:400 14px/1.5 ${F};color:${MUTED}">${t}</p></td>
  </tr>`).join('')}
  </table>
</td></tr>

<tr><td class="px" style="background:#fff;border-radius:0 0 22px 22px;padding:30px 44px 38px">
  <table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:${TEAL};border-radius:999px">
    <a href="tel:+420737202797" style="display:inline-block;padding:15px 28px;font:700 15px/1 ${F};color:${NAVY};text-decoration:none">Zavolat +420 737 202 797</a>
  </td></tr></table>
  <p style="margin:16px 0 0;font:400 14px/1.6 ${F};color:${MUTED}">Chcete něco doplnit? Stačí odpovědět na tento e-mail.</p>
  <p style="margin:26px 0 0;font:700 15px/1.4 ${F};color:${NAVY}">Tým FérSazby</p>
</td></tr>

<tr><td class="px" style="padding:22px 44px 0;text-align:center">
  <p style="margin:0;font:400 12px/1.6 ${F};color:${MUTED}">Sazby a splátky z kalkulačky jsou orientační, konečnou nabídku určuje banka.<br><a href="${SITE}" style="color:${TEAL_D};text-decoration:none;font-weight:700">fersazby.cz</a></p>
</td></tr>

</table></td></tr></table></body></html>`;
  return { text, html };
}

module.exports = { clientMail };
