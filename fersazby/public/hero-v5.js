// NÁVRH 3 hera „bankovka“ (Vojta 30. 11. 2026): obří číslo, kolik klient ušetří proti nejdražší bance
// za celou splatnost. Čte hodnoty z kalkulačky v heru, stejné sazby jako zbytek webu (window.FS_RATES).
(() => {
  const RATES = window.FS_RATES || {};
  const hero = document.querySelector('.hv'), sv = document.querySelector('.sv');
  if (!hero || !sv) return;
  const $ = (k) => sv.querySelector(`[data-sv="${k}"]`);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const num = (v) => +String(v || '').replace(/[^\d]/g, '') || 0;
  const fmt = (x) => Math.round(x).toLocaleString('cs-CZ').replace(/\s/g, ' ');
  const pmt = (P, rate, n) => { const r = rate / 100 / 12; if (!P || !n) return 0; return r ? P * r / (1 - (1 + r) ** -n) : P / n; };
  const pl = (n, a, b, c) => (n === 1 ? a : n >= 2 && n <= 4 ? b : c);
  const term = (n) => n % 12 === 0 ? `za ${n / 12} ${pl(n / 12, 'rok', 'roky', 'let')}` : `za ${n} ${pl(n, 'měsíc', 'měsíce', 'měsíců')}`;

  const read = () => {
    const f = [...hero.querySelectorAll('form.hv-calc')].find((x) => !x.hidden);
    if (!f) return null;
    const el = f.elements, cat = f.dataset.cat;
    const n = el.roky ? num(el.roky.value) * 12 : num(el.mesice?.value);
    const fix = el.fixace ? (f.querySelector('input[name=fixace]:checked') || {}).value : '';
    const set = (RATES[cat]?.fix && RATES[cat].fix[fix]) || RATES[cat];
    return { P: num(el.castka.value), n, set };
  };

  // Číslo se dopočítává plynule (jako počítadlo), ne skokem.
  const big = $('total'); let shown = 0, raf = 0;
  const animate = (to, d) => {
    cancelAnimationFrame(raf);
    if (reduce) { shown = to; big.textContent = fmt(to); return; }
    const from = shown, t0 = performance.now();
    const tick = (t) => { const k = Math.min(1, (t - t0) / d), e = 1 - (1 - k) ** 4; shown = from + (to - from) * e; big.textContent = fmt(shown); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
  };

  let sig = '', first = true;
  const update = () => {
    const s = read(); if (!s || !s.set) return;
    const key = `${s.P}|${s.n}|${s.set.our}`;
    if (key === sig) return; sig = key;
    const our = pmt(s.P, s.set.our, s.n);
    const worst = Math.max(...s.set.banks.map(([, r]) => pmt(s.P, r, s.n)));
    const total = Math.max(0, (worst - our) * s.n);
    $('term').textContent = term(s.n);
    $('our').textContent = fmt(our) + ' Kč';
    $('worst').textContent = fmt(worst) + ' Kč';
    animate(total, first ? 1800 : 600); first = false;
  };
  setTimeout(update, 250);
  // Kalkulačka mění hodnoty i bez událostí (podržené +/−), proto krátké hlídání.
  setInterval(() => { if (!document.hidden) update(); }, 100);
})();
