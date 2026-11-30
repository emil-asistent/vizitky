// NÁVRH hera: kartotéka bank (Vojta 30. 11. 2026). Čte hodnoty z kalkulačky v heru
// a za výsledkem ukazuje, kolik byste za totéž platili u jednotlivých bank.
(() => {
  const RATES = window.FS_RATES || {}, LOGOS = window.FS_LOGOS || {};
  const hero = document.querySelector('.hv'), deck = document.querySelector('.kx-deck'), kx = document.querySelector('.kx');
  if (!hero || !deck) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const num = (v) => +String(v || '').replace(/[^\d]/g, '') || 0;
  const fmt = (x) => Math.round(x).toLocaleString('cs-CZ').replace(/\s/g, ' ');
  const pct = (x) => x.toFixed(2).replace('.', ',') + ' %';
  const pmt = (P, rate, n) => { const r = rate / 100 / 12; if (!P || !n) return 0; return r ? P * r / (1 - (1 + r) ** -n) : P / n; };

  const read = () => {
    const f = [...hero.querySelectorAll('form.hv-calc')].find((x) => !x.hidden);
    if (!f) return null;
    const el = f.elements, cat = f.dataset.cat;
    const n = el.roky ? num(el.roky.value) * 12 : num(el.mesice?.value);
    const fix = el.fixace ? (f.querySelector('input[name=fixace]:checked') || {}).value : '';
    const set = (RATES[cat]?.fix && RATES[cat].fix[fix]) || RATES[cat];
    return { cat, fix, P: num(el.castka.value), n, set };
  };

  // Plynulé dopočítání čísla (místo skoku), ať je vidět, že se karta přepočítává.
  const tween = (b, to) => {
    const from = +b.dataset.v || to; b.dataset.v = to;
    if (reduce || from === to) { b.textContent = fmt(to); return; }
    const t0 = performance.now(), d = 420;
    cancelAnimationFrame(b._r);
    const tick = (t) => { const k = Math.min(1, (t - t0) / d), e = 1 - (1 - k) ** 3; b.textContent = fmt(from + (to - from) * e); if (k < 1) b._r = requestAnimationFrame(tick); };
    b._r = requestAnimationFrame(tick);
  };

  const card = (name, rate) => {
    const [f, h] = LOGOS[name] || [];
    const c = document.createElement('div');
    c.className = 'kx-c'; c.dataset.bank = name;
    c.innerHTML = `<div class="kx-row">${f ? `<img src="/assets/banky/${f}" alt="" style="--h:${h}">` : ''}<span class="kx-name">${name}</span><span class="kx-rate">${pct(rate)}</span><span class="kx-pay"><b>0</b> Kč</span></div><p class="kx-more"><span>${name}</span><span>o <b>0 Kč</b> víc než s FérSazby</span></p>`;
    return c;
  };
  // Karty vyrenderované serverem doplnit o řádek s rozdílem.
  deck.querySelectorAll('.kx-c').forEach((c) => {
    const p = document.createElement('p'); p.className = 'kx-more';
    p.innerHTML = `<span>${c.dataset.bank}</span><span>o <b>0 Kč</b> víc než s FérSazby</span>`; c.append(p);
    const b = c.querySelector('.kx-pay b'); b.dataset.v = num(b.textContent);
  });

  // Rozteč karet podle výšky hera: nejvyšší karta končí kousek pod hlavičkou.
  const mobile = matchMedia('(max-width: 860px)');
  const fit = (n) => {
    if (mobile.matches) { kx.style.removeProperty('--step'); kx.style.removeProperty('--ft'); return; }
    // Přední karta vykoukne nad kalkulačku o jednu rozteč, nejvyšší končí kousek pod hlavičkou.
    const k = kx.getBoundingClientRect(), body = hero.querySelector('.hv-body').getBoundingClientRect();
    const head = document.querySelector('.site-head, header');
    const topT = (head ? head.getBoundingClientRect().bottom : 100) + 26 - k.top;
    const bodyTop = body.top - k.top;
    const step = Math.max(30, Math.min(84, (bodyTop - 10 - topT) / n));
    kx.classList.toggle('roomy', step >= 64);
    const ft = bodyTop - step - 10;
    kx.style.setProperty('--step', step.toFixed(1) + 'px');
    kx.style.setProperty('--ft', ft.toFixed(1) + 'px');
    kx.style.setProperty('--ch', Math.max(80, body.bottom - k.top - ft - 34).toFixed(0) + 'px');
    kx.style.setProperty('--capY', (ft - (n - 1) * step - 12).toFixed(0) + 'px');
  };
  addEventListener('resize', () => fit(deck.children.length));
  let lastSet = null, sig = '';
  const update = (force) => {
    const s = read(); if (!s || !s.set) return;
    const key = `${s.cat}|${s.fix}|${s.P}|${s.n}`;
    if (key === sig && !force) return; sig = key;
    const banks = [...s.set.banks].sort((a, b) => a[1] - b[1]);
    const our = pmt(s.P, s.set.our, s.n);
    const switched = lastSet && lastSet.cat !== s.cat;
    lastSet = s;
    const place = () => {
      const have = new Map([...deck.children].map((c) => [c.dataset.bank, c]));
      banks.forEach(([name, rate], i) => {
        let c = have.get(name);
        if (!c) { c = card(name, rate); c.classList.add('in'); c.style.setProperty('--i', i); deck.append(c); c.getBoundingClientRect(); setTimeout(() => c.classList.remove('in'), 30 + (banks.length - i) * 45); }
        have.delete(name);
        c.style.setProperty('--i', i);
        c.style.zIndex = 100 - i;
        // každá karta stojí v kartotéce trochu jinak, jako skutečný papír
        const hsh = [...name].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 997, 7);
        c.style.setProperty('--rot', ((hsh % 9) - 4) * .16 + 'deg');
        c.querySelector('.kx-rate').textContent = pct(rate);
        const pay = pmt(s.P, rate, s.n);
        tween(c.querySelector('.kx-pay b'), Math.round(pay));
        c.querySelector('.kx-more b').textContent = fmt(Math.max(0, pay - our)) + ' Kč';
        c.classList.toggle('is-max', i === banks.length - 1);
      });
      have.forEach((c) => { c.classList.add('out'); setTimeout(() => c.remove(), 500); });
      kx.style.setProperty('--n', banks.length);
      fit(banks.length);
      const cap = kx.querySelector('.kx-cap span');
      if (cap) cap.textContent = s.cat === 'hypoteka' ? 'Stejná hypotéka napřímo u banky' : s.cat === 'konsolidace' ? 'Stejná konsolidace napřímo u banky' : 'Stejný úvěr napřímo u banky';
    };
    if (switched && !reduce) {
      // nová záložka: staré karty vyletí nahoru a nové dopadnou do kartotéky
      [...deck.children].forEach((c, i) => setTimeout(() => c.classList.add('out'), i * 25));
      setTimeout(() => { deck.replaceChildren(); place(); }, 420);
    } else place();
  };

  // První příchod: karty dopadnou jedna po druhé.
  if (!reduce) {
    const cs = [...deck.children];
    cs.forEach((c) => c.classList.add('in'));
    deck.getBoundingClientRect();
    cs.forEach((c, i) => setTimeout(() => c.classList.remove('in'), 200 + (cs.length - 1 - i) * 65));
  }
  kx.classList.add('ready');
  update(true);
  // Kalkulačka mění hodnoty i bez událostí (podržené +/−), proto krátké hlídání.
  setInterval(() => { if (!document.hidden) update(); }, 90);

  // Jemné natočení kartotéky za myší.
  if (!reduce && matchMedia('(hover: hover)').matches) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      deck.style.setProperty('--mx', (x * -5).toFixed(2));
    });
    hero.addEventListener('pointerleave', () => deck.style.setProperty('--mx', 0));
  }
})();
