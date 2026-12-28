/* The running line on the home page. Rates match the calculator's made-up sample plant.
   Material is released to match the constraint, so work queues in one place only. */
(() => {
  const svg = document.getElementById('line'); if (!svg) return;
  const NAMES = ['Batching', 'Forming', 'Spiral freezer', 'Packaging', 'Case packer'];
  const PRODUCTS = [['Lasagna tray', [521, 431, 250, 410, 595]], ['Single-serve bowl', [600, 522, 563, 360, 621]], ['Breakfast burrito', [556, 300, 484, 423, 600]], ['Mac and cheese', [310, 517, 564, 360, 620]]];
  const X = [120, 360, 600, 840, 1080], HALF = 66, SIZE = 17, SLOT = 21, SPEED = 150, BELT = 188;
  const items = svg.querySelector('#items'), machines = [...svg.querySelectorAll('.mach')], btns = [...document.querySelectorAll('.stations button')];
  const say = document.getElementById('say'), pause = document.getElementById('pause'), chips = [...document.querySelectorAll('[data-product]')];
  let product = 0, boost = -1, lim = 0, rates = [], belts, busy, running, last = 0, raf = 0, visible = true;

  const base = () => PRODUCTS[product][1];
  const limit = r => r.indexOf(Math.min(...r));
  function set() {
    rates = base().map((r, k) => (k === boost ? Math.round(r * 1.2) : r));
    lim = limit(rates);
    btns.forEach((b, k) => {
      b.classList.toggle('lim', k === lim); b.setAttribute('aria-pressed', k === boost);
      b.querySelector('.r').textContent = rates[k]; b.querySelector('.up').textContent = k === boost ? '20% faster' : k === lim ? 'Constraint' : '';
      b.setAttribute('aria-label', `${NAMES[k]}, ${rates[k]} cases an hour${k === lim ? ', the constraint' : ''}. ${k === boost ? 'Return to normal speed' : 'Speed up 20%'}`);
    });
    machines.forEach((m, k) => m.setAttribute('fill', k === lim ? '#ff5c28' : '#2c5a4a'));
    chips.forEach((c, i) => c.setAttribute('aria-pressed', i === product));
    const was = Math.min(...base()), now = Math.min(...rates), n = NAMES[limit(base())].toLowerCase();
    say.textContent = boost < 0 ? `The ${n} sets the pace: ${now} cases an hour. Select any station to speed it up 20%.`
      : now === was ? `${NAMES[boost]} is 20% faster. The line still ships ${now} cases an hour, because the ${n} sets the pace.`
      : `You sped up the constraint. The line goes from ${was} to ${now} cases an hour` + (lim !== limit(base()) ? `, and ${NAMES[lim].toLowerCase()} now sets the pace.` : '.');
  }
  const entry = k => (k < 5 ? X[k] - HALF - SIZE : 1300), exit = k => X[k] + HALF - SIZE;
  function reset() { belts = [[], [], [], [], [], []]; busy = [0, 0, 0, 0, 0].map(() => null); }
  function step(dt) {
    for (let k = 5; k >= 0; k--) {
      const b = belts[k];
      b.forEach((it, i) => { const stop = i ? b[i - 1] - SLOT : entry(k); b[i] = Math.min(it + SPEED * dt, Math.max(it, stop)); });
      if (k === 5) { while (b.length && b[0] > 1230) b.shift(); continue; }
      if (busy[k] !== null) {
        busy[k] -= dt; const next = belts[k + 1];
        if (busy[k] <= 0 && (!next.length || next[next.length - 1] - exit(k) >= SLOT)) { next.push(exit(k)); busy[k] = null; }
      }
      if (busy[k] === null && b.length && b[0] >= entry(k) - 0.5) { b.shift(); busy[k] = 260 / rates[k]; }
    }
    let up = 0; for (let k = 0; k <= lim; k++) up += belts[k].length + (k < lim && busy[k] !== null ? 1 : 0);
    const first = belts[0];
    if (up < (lim ? 4 + lim * 2 : 3) && (!first.length || first[first.length - 1] > -SIZE + SLOT)) first.push(-SIZE);
  }
  function draw() {
    const xs = belts.flat(); while (items.childNodes.length < xs.length) { const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); r.setAttribute('width', SIZE); r.setAttribute('height', SIZE); r.setAttribute('y', BELT - SIZE); items.append(r); }
    [...items.childNodes].forEach((r, i) => { if (i < xs.length) { r.setAttribute('x', xs[i].toFixed(1)); r.style.display = ''; } else r.style.display = 'none'; });
  }
  function tick(t) { raf = 0; if (!running) return; const dt = Math.min((t - last) / 1000, 0.05); last = t; step(dt); draw(); go(); }
  function go() { if (running && visible && !raf) raf = requestAnimationFrame(tick); }
  function run(on) { running = on; pause.textContent = on ? 'Pause the line' : 'Run the line'; last = performance.now(); go(); }

  btns.forEach((b, k) => b.addEventListener('click', () => { boost = boost === k ? -1 : k; set(); }));
  chips.forEach((c, i) => c.addEventListener('click', () => { product = i; boost = -1; set(); if (!running) { reset(); for (let n = 0; n < 900; n++) step(1 / 30); draw(); } }));
  pause.addEventListener('click', () => run(!running));
  new IntersectionObserver(e => { visible = e[0].isIntersecting; last = performance.now(); go(); }).observe(svg);
  reset(); set(); for (let n = 0; n < 900; n++) step(1 / 30); draw();
  run(!matchMedia('(prefers-reduced-motion: reduce)').matches);
})();
