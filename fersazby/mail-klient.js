// Potvrzovací e-mail klientovi po ověřené poptávce (Vojta 6. 12.: „víc do brandu“).
// Tabulky a inline styly kvůli Gmailu a Outlooku; písmo webu načte jen Apple Mail, jinde Arial.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SITE = 'https://fersazby.cz';
const NAVY = '#0D1F3A', TEAL = '#99C6C3', TEAL_D = '#2D7A76', CREAM = '#F7F5F0', MUTED = '#5B6B80';
const F = "'Plus Jakarta Sans',Arial,Helvetica,sans-serif";
const N = "'Poppins','Plus Jakarta Sans',Arial Black,Arial,sans-serif";

function clientMail({ jmeno, kategorie, kalkulace, phoneTxt }) {
  // Částky se nikdy nesmí rozdělit na dva řádky („9 / 500 Kč“, Vojta 8. 12.): mezery v číslech a před Kč/% jsou nezlomitelné.
  const nb = (t) => t.replace(/(\d)[ \u00a0](?=\d{3}\b)/g, '$1\u00a0').replace(/(\d)[ \u00a0](?=(Kč|%|měs))/g, '$1\u00a0');
  const sum = nb(String(kalkulace || '').replace(/\s+/g, ' ').trim());
  const pay = (sum.match(/(?:splátka od|nově od)\s+([\d\s ]+Kč)/) || [])[1]?.trim() || '';
  const steps = [
    ['01', 'Ozveme se vám', 'Probereme vaši situaci a co přesně potřebujete.'],
    ['02', 'Porovnáme nabídky bank', 'Vyjednáme pro vás tu nejlepší sazbu.'],
    ['03', 'Vyřídíme to za vás', 'Podklady, žádost i komunikaci s bankou.'],
    ['04', 'Dlouhodobá péče', 'Průběžné hlídání výhodnějších podmínek.'],   // Denisa 7. 12.
  ];

  const text = `Dobrý den,

děkujeme za poptávku na FérSazby.cz. Máme ji u sebe a ozveme se vám co nejdříve na číslo ${phoneTxt}.

Co jste poptali: ${kategorie}${sum ? '\n' + sum : ''}

Co bude dál:
${steps.map(([n, h, t]) => `${n} ${h}. ${t}`).join('\n')}

Kdybyste chtěli něco doplnit, stačí odpovědět na tento e-mail.

Tým FérSazby
${SITE}
`;

  const html = `<!DOCTYPE html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>Vaše poptávka na FérSazby.cz</title>
<style>
/* latin i latin-ext s unicode-range: dřív jen latin-ext, takže „K“ bralo Arial a „č“ Poppins (Denisa 7. 12.) */
@font-face{font-family:'Plus Jakarta Sans';font-weight:200 800;src:url(${SITE}/fonts/plus-jakarta-sans-latin.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:'Plus Jakarta Sans';font-weight:200 800;src:url(${SITE}/fonts/plus-jakarta-sans-latin-ext.woff2) format('woff2');unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
@font-face{font-family:'Poppins';font-weight:900;src:url(${SITE}/fonts/poppins-latin.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:'Poppins';font-weight:900;src:url(${SITE}/fonts/poppins-latin-ext.woff2) format('woff2');unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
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
    <p class="big" style="margin:6px 0 0;font:900 40px/1.05 ${N};letter-spacing:-.02em;color:${NAVY};white-space:nowrap">${esc(pay)}</p>` : ''}
    ${sum ? `<p style="margin:14px 0 0;padding-top:14px;border-top:1px solid rgba(13,31,58,.1);font:400 14px/1.55 ${F};color:${MUTED}">${esc(sum)}</p>` : ''}
  </td></tr></table>
</td></tr>

<tr><td class="px" style="background:#fff;padding:28px 44px 8px">
  <p style="margin:0 0 18px;font:800 20px/1.2 ${F};color:${NAVY}">Co bude dál</p>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
  ${steps.map(([n, h, t], i) => `<tr>
    <td width="44" valign="top" style="padding:0 0 ${i < steps.length - 1 ? 18 : 0}px"><div style="width:36px;height:36px;border-radius:50%;background:${NAVY};color:#fff;font:800 13px/36px ${F};text-align:center">${n}</div></td>
    <td valign="top" style="padding:0 0 ${i < steps.length - 1 ? 18 : 0}px 6px"><p style="margin:0;font:700 16px/1.3 ${F};color:${NAVY}">${h}</p><p style="margin:3px 0 0;font:400 14px/1.5 ${F};color:${MUTED}">${t}</p></td>
  </tr>`).join('')}
  </table>
</td></tr>

<tr><td class="px" style="background:#fff;border-radius:0 0 22px 22px;padding:30px 44px 38px">
  <!-- Denisa 7. 12.: tlačítko s telefonem pryč -->
  <p style="margin:0;font:400 14px/1.6 ${F};color:${MUTED}">Chcete něco doplnit? Stačí odpovědět na tento e-mail.</p>
  <p style="margin:26px 0 0;font:700 15px/1.4 ${F};color:${NAVY}">Tým FérSazby</p>
</td></tr>

<tr><td class="px" style="padding:22px 44px 0;text-align:center">
  <p style="margin:0;font:400 12px/1.6 ${F};color:${MUTED}">Sazby a splátky z kalkulačky jsou orientační, konečnou nabídku určuje banka.<br><a href="${SITE}" style="color:${TEAL_D};text-decoration:none;font-weight:700">fersazby.cz</a></p>
</td></tr>

</table></td></tr></table></body></html>`;
  return { text, html };
}

module.exports = { clientMail };
