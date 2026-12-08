// Cookie lišta + Google Consent Mode v2 (8. 12. 2026). Do souhlasu se Google nenačte vůbec (viz hlavička stránky),
// tady se ukáže lišta, uloží volba a po souhlasu se měření zapne. Volba platí 12 měsíců, změnit jde v patičce.
(() => {
  const KEY = 'fs-souhlas', ROK = 365 * 864e5;
  const read = () => { try { const c = JSON.parse(localStorage.getItem(KEY)); return c && Date.now() - c.t < ROK ? c : null; } catch { return null; } };
  // Souhlas → načíst Google a měřit (window.fsMereni je v hlavičce stránky). Odvolání souhlasu: Google už načtený
  // dostane „denied“ a po obnovení stránky se nenačte vůbec.
  const apply = (c) => {
    if (c.a || c.m) window.fsMereni?.(c);
    else if (window.fsGtag) window.gtag?.('consent', 'update', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  };
  const save = (a, m) => { const c = { a, m, t: Date.now() }; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {} apply(c); close(); };

  let box = null, last = null;
  const close = () => { box?.remove(); box = null; last?.focus?.(); };
  const open = (detail = false) => {
    if (box) return;
    last = document.activeElement;
    const c = read() || { a: false, m: false };
    box = document.createElement('section');
    box.className = 'cc'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-labelledby', 'cc-h'); box.setAttribute('aria-live', 'polite');
    box.innerHTML = `
      <p class="cc-h" id="cc-h">Soubory cookies</p>
      <p class="cc-t">Nezbytné cookies potřebuje web, aby fungoval. S&nbsp;Vaším souhlasem použijeme i analytické cookies, abychom věděli, jak se web používá, a marketingové, abychom mohli měřit reklamu. <a href="/obchodni-podminky.pdf" target="_blank" rel="noopener">Více o&nbsp;osobních údajích</a></p>
      <div class="cc-opt"${detail ? '' : ' hidden'}>
        <label><input type="checkbox" checked disabled><span><b>Nezbytné</b>Chod webu a&nbsp;ochrana formulářů. Vždy zapnuté.</span></label>
        <label><input type="checkbox" name="a"${c.a ? ' checked' : ''}><span><b>Analytické</b>Google Analytics, anonymní statistiky návštěvnosti.</span></label>
        <label><input type="checkbox" name="m"${c.m ? ' checked' : ''}><span><b>Marketingové</b>Google Ads, měření úspěšnosti reklamy.</span></label>
      </div>
      <div class="cc-btns">
        <button type="button" class="cc-b cc-yes" data-cc="all">Přijmout vše</button>
        <button type="button" class="cc-b" data-cc="none">Odmítnout</button>
        <button type="button" class="cc-b cc-link" data-cc="${detail ? 'save' : 'more'}">${detail ? 'Uložit výběr' : 'Nastavení'}</button>
      </div>`;
    box.addEventListener('click', (e) => {
      const k = e.target.closest('[data-cc]')?.dataset.cc;
      if (k === 'all') save(true, true);
      else if (k === 'none') save(false, false);
      else if (k === 'save') save(box.querySelector('[name=a]').checked, box.querySelector('[name=m]').checked);
      else if (k === 'more') { box.querySelector('.cc-opt').hidden = false; e.target.dataset.cc = 'save'; e.target.textContent = 'Uložit výběr'; }
    });
    document.body.appendChild(box);
    if (detail) box.querySelector('[data-cc]').focus();
  };

  const c = read();
  if (!c) open();
  document.addEventListener('click', (e) => { if (e.target.closest('[data-cookies]')) { e.preventDefault(); open(true); } });
})();
