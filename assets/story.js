/* Home page scroll story. Drawn in code, no video. Every value is a function of scroll, so it plays both ways.
   The numbers are the calculator's made-up sample plant: 62% running, 38% lost, 8 points recoverable. */
(() => {
  const root = document.getElementById('approach'), film = document.getElementById('film');
  if (!film || !document.documentElement.classList.contains('cine')) return;
  const $ = id => document.getElementById(id), NS = 'http://www.w3.org/2000/svg';
  const el = (tag, at, to) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); to.append(e); return e; };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ramp = (s, a, b) => { const x = clamp((s - a) / (b - a)); return x * x * (3 - 2 * x); };
  const mix = (a, b, x) => a + (b - a) * x;
  const LEN = 7, INK = [16, 36, 30], HOT = [255, 92, 40], ENAMEL = [44, 90, 74];
  const tint = (a, b, x) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], x)))})`;

  // Line: rates appear as the scan passes. Cases queue in front of the constraint.
  const X = [120, 360, 600, 840, 1080], RATES = [521, 431, 250, 410, 595];
  const rest = $('rest'), shell = $('shell'), coil = $('coil'), scan = $('scan'), cam = $('cam');
  const tags = X.map((x, k) => { const t = el('text', { class: 'n', x, y: -40, 'text-anchor': 'middle', 'font-size': 44 }, k === 2 ? cam : $('tags')); t.textContent = RATES[k]; return t; });
  const queue = Array.from({ length: 5 }, () => el('rect', { width: 17, height: 17, y: 171 }, $('queue')));
  const out = Array.from({ length: 12 }, () => el('rect', { width: 17, height: 17, y: 171 }, $('queue')));

  // One hundred cases. The first 62 are output, the rest are lost.
  // Name, short name for phones, share before, share after, cases, cases won back.
  const LOSS = [['Changeovers', 'Changeovers', '10.5%', '7.4%', 10, 3], ['Minor stops and slow running', 'Slow running', '8%', '6.5%', 8, 2], ['Unplanned stops', 'Unplanned stops', '7%', '5.6%', 7, 1], ['Waiting on other stations', 'Waiting', '5%', '3%', 5, 2], ['Everything else', 'Everything else', '7.5%', '7.5%', 8, 0]];
  const slot = i => [554.6 + (i % 10) * 9.2, 161 - Math.floor(i / 10) * 14.4];
  const GX = 684, gy = g => 22 + g * 35, cells = [];
  for (let i = 0; i < 62; i++) cells.push({ home: slot(i), i });
  let n = 62, back = 62;
  LOSS.forEach(([, , , , size, rec], g) => { for (let j = 0; j < size; j++) { const won = j >= size - rec; cells.push({ home: slot(n), away: [GX + j * 9.2, gy(g) + 8], back: won ? slot(back++) : null, i: n++, g }); } });
  cells.forEach(c => { c.e = el('rect', { width: 7.8, height: 12.6 }, $('cells')); });
  const label = (t, cls) => { const e = el('text', { x: GX, class: cls || '' }, $('marks')); e.textContent = t; return e; };
  const names = LOSS.map(() => label(''));
  const rule = [0, 1].map(() => el('path', { fill: 'none', stroke: '#10241e' }, $('marks')));
  const top = label('Full Potential'), topN = label('100%', 'n'), now = label('Running today'), nowN = label('62%', 'n');

  const caps = [...root.querySelectorAll('.cap')], band = root.querySelector('.band'), ticks = [...root.querySelectorAll('[data-go]')], made = root.querySelector('.made');
  const WIN = [[-1, 0.7], [0.95, 1.85], [2.2, 3], [3.2, 4.1], [4.3, 5.15], [5.35, 6.1], [6.6, 99]], HOLD = [0, 1.5, 2.85, 3.75, 4.95, 5.95, 7];
  let W = 1, H = 1, phone = false;
  function size() { W = film.clientWidth; H = film.clientHeight; phone = W <= 800 || W <= H; film.setAttribute('viewBox', `0 0 ${W} ${H}`); }

  function draw(s) {
    // Camera: whole line, into the constraint, back out.
    const zoom = ramp(s, 1.8, 2.35) * (1 - ramp(s, 6.1, 6.65)), end = ramp(s, 6.1, 6.65);
    const wide = phone ? W / 600 : W / 1200, wideX = phone ? mix(mix(250, 600, ramp(s, 0.5, 1.4)), 600, end) : 600;
    const near = phone ? Math.min(W / 278, H * 0.46 / 216) : Math.min(H * 0.76 / 200, W * 0.56 / 252);
    const k = mix(wide, near, zoom), cx = mix(wideX, phone ? 662 : 657, zoom), cy = mix(250, 100, zoom);
    const farY = mix(phone ? H * 0.56 : H * 0.9, H * (phone ? 0.38 : 0.42), end);
    const px = mix(W / 2, phone ? W / 2 : W * 0.68, zoom), py = mix(farY, H * (phone ? 0.33 : 0.47), zoom);
    cam.setAttribute('transform', `translate(${px - cx * k} ${py - cy * k}) scale(${k})`);
    rest.setAttribute('opacity', 1 - ramp(zoom, 0.25, 0.8));

    // Step 1: scan down the line.
    const sweep = ramp(s, 0.5, 1.4), sx = mix(-160, 600, sweep), found = ramp(s, 1.35, 1.55), inside = ramp(zoom, 0.3, 0.9);
    scan.setAttribute('transform', `translate(${sx} 0)`); scan.setAttribute('opacity', s > 0.45 ? 1 - inside - end : 0);
    tags.forEach((t, j) => { t.setAttribute('opacity', (j <= 2 ? clamp((sx - X[j] + 60) / 50) : found) * (j === 2 ? 1 - Math.max(inside, end) : 1 - end)); });
    shell.setAttribute('fill', inside > 0 ? tint(HOT, INK, inside) : tint(ENAMEL, HOT, found)); coil.setAttribute('opacity', 1 - inside);
    queue.forEach((q, j) => q.setAttribute('x', mix(400, 517 - j * 21, end ? 1 - end : ramp(s, j * 0.24 - 0.3, j * 0.24 + 0.2))));
    out.forEach((q, j) => { const on = j < mix(2, 12, end); q.setAttribute('x', 672 + ((j * 60 + s * 260) % 720)); q.setAttribute('opacity', on ? 1 : 0); });

    // Steps 2 to 5: the hundred cases.
    const apart = c => ramp(s, 3.05 + c.g * 0.05, 3.45 + c.g * 0.05), stay = 1 - ramp(s, 5.95, 6.15);
    cells.forEach(c => {
      const lost = c.i >= 62, a = ramp(s, lost ? 2.62 : 2.2 + c.i * 0.005, lost ? 2.8 : 2.32 + c.i * 0.005);
      let [x, y] = c.home, fill = lost ? tint(HOT, HOT, 0) : tint(INK, INK, 0), o = a * stay * inside;
      if (!lost) y -= (1 - a) * 40;
      else {
        const m = apart(c); x = mix(x, c.away[0], m); y = mix(y, c.away[1], m) - Math.sin(m * Math.PI) * 10;
        if (c.back) { const r = ramp(s, 4.4 + (c.back[0] - 554) * 0.002, 4.75 + (c.back[0] - 554) * 0.002); x = mix(x, c.back[0], r); y = mix(y, c.back[1], r) - Math.sin(r * Math.PI) * 14; fill = tint(HOT, INK, r); }
        else o *= 1 - ramp(s, 5.1, 5.3);
      }
      c.e.setAttribute('x', x); c.e.setAttribute('y', y); c.e.setAttribute('fill', fill); c.e.setAttribute('opacity', o);
    });

    // Labels keep a constant size on screen.
    const f = (phone ? 13.5 : 18) / k, big = (phone ? 30 : 54) / k;
    names.forEach((t, g) => { const L = LOSS[g]; t.textContent = `${L[W < 1200 ? 1 : 0]}, ${L[s > 4.6 ? 3 : 2]}`; t.setAttribute('font-size', f); t.setAttribute('y', gy(g) + 4); t.setAttribute('opacity', ramp(s, 3.35 + g * 0.05, 3.5 + g * 0.05) * (1 - ramp(s, 5.1, 5.25))); });
    const m2 = ramp(s, 2.6, 2.75) * (1 - ramp(s, 3, 3.1)), m5 = ramp(s, 5.3, 5.4) * stay, lift = ramp(s, 5.5, 5.75), y62 = 173.6 - 0.62 * 144, y70 = 173.6 - 0.7 * 144, ly = mix(y62, y70, lift);
    const line = (p, y, o) => { p.setAttribute('d', `M648 ${y}H${GX - 4}`); p.setAttribute('stroke-width', 4 / k); p.setAttribute('opacity', o); };
    const pair = (t, v, y, o) => { t.setAttribute('font-size', f); v.setAttribute('font-size', big); v.setAttribute('y', y + big * 0.34); t.setAttribute('y', y + big * 0.34 + f * 1.35); t.setAttribute('opacity', o); v.setAttribute('opacity', o); };
    line(rule[0], 29.6, m2); pair(top, topN, 29.6, m2); line(rule[1], ly, Math.max(m2, m5)); pair(now, nowN, ly, Math.max(m2, m5));
    now.textContent = s < 4 ? 'Running today' : lift > 0.5 ? 'New baseline' : 'Old baseline'; nowN.textContent = Math.round(mix(62, 70, s < 4 ? 0 : lift)) + '%';

    // Words.
    caps.forEach((c, j) => {
      const [a, b] = WIN[j], i = ramp(s, a, a + 0.18), o = ramp(s, b, b + 0.16), v = i * (1 - o);
      c.style.opacity = v; c.style.pointerEvents = v > 0.6 ? '' : 'none';
      c.style.transform = `translateY(calc(${j > 1 && j < 6 && !phone ? '-50%' : '0px'} + ${(1 - i) * 28 - o * 28}px))`;
    });
    band.style.transform = `translateY(${(1 - ramp(s, 6.2, 6.7)) * 100}%)`;
    const step = s < 0.95 ? 0 : s < 2.1 ? 1 : s < 3.1 ? 2 : s < 4.2 ? 3 : s < 5.25 ? 4 : s < 6.2 ? 5 : 0;
    ticks.forEach((t, j) => { if (j + 1 === step) t.setAttribute('aria-current', 'step'); else t.removeAttribute('aria-current'); });
    const show = 1 - ramp(s, 6.1, 6.3); ticks[0].parentNode.style.opacity = made.style.opacity = show; ticks[0].parentNode.style.visibility = show < 0.05 ? 'hidden' : '';
  }

  const goal = () => clamp((scrollY - root.offsetTop) / Math.max(1, (root.offsetHeight - H) / LEN), 0, LEN);
  const go = (j, soft) => scrollTo({ top: root.offsetTop + HOLD[j] * (root.offsetHeight - H) / LEN, behavior: soft ? 'smooth' : 'auto' });
  let s = 0, last = 0, on = false;
  function tick(t) {
    if (!on || !document.documentElement.classList.contains('cine')) { on = false; return; } const g = goal(), dt = Math.min(64, t - last); last = t;
    s += (g - s) * (1 - Math.exp(-dt / 120)); if (Math.abs(g - s) < 0.0005) s = g;
    draw(s); requestAnimationFrame(tick);
  }
  size(); s = goal(); draw(s);
  // Too short for the story (a phone on its side): fall back to the plain list.
  addEventListener('resize', () => {
    const fits = innerHeight >= 480; document.documentElement.classList.toggle('cine', fits);
    if (!fits) return [...caps, band].forEach(c => c.removeAttribute('style'));
    size(); s = goal(); draw(s); if (!on) { on = true; last = performance.now(); requestAnimationFrame(tick); }
  });
  new IntersectionObserver(e => { const was = on; on = e[0].isIntersecting && document.documentElement.classList.contains('cine'); if (on && !was) { last = performance.now(); requestAnimationFrame(tick); } }).observe(root);
  ticks.forEach((t, j) => t.addEventListener('click', () => go(j + 1, true)));
  // Tabbing to the button at the end brings its scene into view.
  root.querySelector('.band a').addEventListener('focus', () => { if (goal() < 6.7) go(6); });
})();
