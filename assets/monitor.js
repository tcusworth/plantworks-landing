/* Interactive sample line. Rates match the calculator's made-up sample plant.
   Material is released to match the constraint, so work queues in one place only. */
(() => {
  const $ = id => document.getElementById(id), mon = $('monitor'); if (!mon) return;
  const all = q => [...mon.querySelectorAll(q)], NS = 'http://www.w3.org/2000/svg';
  const NAMES = ['Batching', 'Forming', 'Spiral freezer', 'Packaging', 'Case packer'], S = [100, 320, 540, 760, 960], HALF = [58, 58, 72, 66, 60], TOP = [172, 150, 230, 182, 162];
  const PRODUCTS = [['Lasagna tray', [521, 431, 250, 410, 595]], ['Single-serve bowl', [600, 522, 563, 360, 621]], ['Breakfast burrito', [556, 300, 484, 423, 600]], ['Mac and cheese', [310, 517, 564, 360, 620]]];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = $('mstage'), svg = $('floor'), world = $('world'), tags = all('.tag'), card = $('mcard'), tabs = all('[data-z]'), picks = all('[data-p]'), machines = NAMES.map((_, k) => $('m' + k)), segs = [0, 1, 2, 3, 4, 5].map(k => $('seg' + k));
  let product = 0, speed = [100, 100, 100, 100, 100], off = [0, 0, 0, 0, 0], on = true, open = 2, lim = 2, rates = [], out = 250, total = 0, hist = Array(61).fill(250), log = [];
  const iso = (x, t, z) => [(x + t) * 0.866, (x - t) * 0.5 - z];

  // Line
  const PITCH = 30, entry = k => (k < 5 ? S[k] - HALF[k] - 14 : 1300), exit = k => S[k] + HALF[k] - 10;
  let belts = [[], [], [], [], [], []], busy = [null, null, null, null, null];
  const base = () => PRODUCTS[product][1], least = r => r.indexOf(Math.min(...r));
  function step(dt) {
    for (let k = 5; k >= 0; k--) {
      const b = belts[k];
      b.forEach((it, i) => { const stop = i ? b[i - 1] - PITCH : entry(k); b[i] = Math.min(it + 130 * dt, Math.max(it, stop)); });
      if (k === 5) { while (b.length && b[0] > 1195) b.shift(); continue; }
      if (busy[k] !== null && rates[k]) {
        busy[k] -= dt * rates[k] / 250; const next = belts[k + 1];
        if (busy[k] <= 0 && (!next.length || next[next.length - 1] - exit(k) >= PITCH)) { next.push(exit(k)); busy[k] = null; }
      }
      if (busy[k] === null && rates[k] && b.length && b[0] >= entry(k) - 0.5) { b.shift(); busy[k] = 1.15; }
    }
    let up = 0; for (let k = 0; k <= lim; k++) up += belts[k].length + (k < lim && busy[k] !== null ? 1 : 0);
    const first = belts[0]; if (up < (lim ? 3 + lim * 2 : 4) && (!first.length || first[first.length - 1] > -140 + PITCH)) first.push(-140);
  }
  function cartons() {
    segs.forEach((g, k) => { const b = belts[k];
      while (g.childNodes.length < b.length) { const u = document.createElementNS(NS, 'use'); u.setAttribute('href', '#carton'); g.append(u); }
      while (g.childNodes.length > b.length) g.lastChild.remove();
      b.forEach((t, i) => { const p = iso(0, t, 0); g.childNodes[i].setAttribute('transform', `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})`); });
    });
  }

  // Camera
  const HOME = [455, -300, 1], cam = [...HOME], aim = [...HOME]; let W = 1, H = 1, z0 = 1, ax = 0, ay = 0, zone = -1;
  function size() {
    W = svg.clientWidth; H = svg.clientHeight; const wide = innerWidth > 1200, gut = parseFloat(getComputedStyle(mon).getPropertyValue('--gut')) || 24;
    const g = wide ? document.querySelector('.mleft').offsetLeft : 0, l = wide ? g + 236 : 0, r = wide ? W - g - 326 : W;
    ax = (l + r) / 2; ay = H * (wide ? 0.5 : innerWidth > 640 ? 0.5 : 0.54); z0 = Math.min((r - l) / 1190, H / (wide ? 860 : 830)); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  }
  const at = (x, y) => [ax + (x - cam[0]) * z0 * cam[2], ay + (y - cam[1]) * z0 * cam[2]];
  function fly(k) { zone = k; if (k < 0) aim.splice(0, 3, ...HOME); else { const p = iso(0, S[k], TOP[k] * 0.45); aim.splice(0, 3, p[0] + (innerWidth > 640 ? 70 : 0), p[1], 1.9); } marks(); if (still) cam.splice(0, 3, ...aim); paint(); }
  function paint() {
    const k = z0 * cam[2]; world.setAttribute('transform', `translate(${ax - cam[0] * k} ${ay - cam[1] * k}) scale(${k})`);
    tags.forEach((t, i) => { const p = at(...iso(0, S[i], TOP[i] + 22)); t.style.transform = `translate(${p[0]}px,${p[1]}px) translate(-50%,-100%)`; });
    if (open < 0 || innerWidth <= 640) { $('lead').style.display = 'none'; return; }
    const p = at(...iso(70, S[open], 60)), cw = card.offsetWidth, ch = card.offsetHeight, g = innerWidth > 1200 ? document.querySelector('.mleft').offsetLeft : 12;
    const lo = innerWidth > 1200 ? g + 252 : 12, hi = innerWidth > 1200 ? W - g - 326 - 16 - cw : W - cw - 12;
    const x = Math.max(lo, hi), y = Math.max(12, H - ch - 78); // bottom right, clear of the line
    card.style.transform = `translate(${x}px,${y}px)`;
    $('lead').style.display = ''; $('lead').querySelector('path').setAttribute('d', `M${p[0]} ${p[1]}L${x + 2} ${y + 24}`); const c = $('lead').querySelector('circle'); c.setAttribute('cx', p[0]); c.setAttribute('cy', p[1]);
  }

  // Panels
  const set = (id, v) => { const e = $(id); if (e.textContent !== String(v)) e.textContent = v; };
  function marks() { tabs.forEach(t => (+t.dataset.z === zone ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'))); }
  function state(k) { return !on ? 'Line stopped' : off[k] ? 'Changeover' : k === lim ? 'Constraint' : k < lim ? 'Held back' : 'Waiting for work'; }
  function refresh() {
    rates = base().map((r, k) => (off[k] ? 0 : Math.round(r * speed[k] / 100))); lim = least(rates);
    machines.forEach((m, k) => { m.classList.toggle('lim', k === lim); m.classList.toggle('off', !!off[k] && k !== lim); });
    tags.forEach((t, k) => { t.classList.toggle('lim', k === lim); t.setAttribute('aria-expanded', k === open); t.querySelector('b').textContent = rates[k]; t.setAttribute('aria-label', `${NAMES[k]}, ${rates[k]} cases an hour${k === lim ? ', the constraint' : ''}`); });
    picks.forEach((p, i) => p.setAttribute('aria-pressed', i === product)); set('kcon', NAMES[lim]);
    card.hidden = open < 0;
    if (open >= 0) { const now = on ? Math.min(...rates) : 0; card.classList.toggle('lim', open === lim); set('mname', NAMES[open]); set('vcan', rates[open]); set('vrun', now); set('vstate', state(open)); $('spd').value = speed[open]; set('spdv', speed[open] + '%'); $('stop').setAttribute('aria-checked', !!off[open]); }
    mon.classList.toggle('live', on && !still); $('run').setAttribute('aria-pressed', on); set('run', on ? 'Running' : 'Stopped');
    paint();
  }
  let hush; function toast(t, good) { const e = $('toast'); e.textContent = t; e.classList.toggle('good', !!good); e.classList.add('on'); clearTimeout(hush); hush = setTimeout(() => e.classList.remove('on'), 4200); }
  function note(what, was, now) {
    const d = now - was; log.unshift([what, d ? (d > 0 ? '+' : '−') + Math.abs(d) + ' an hour' : 'No change', d > 0]); log = log.slice(0, 4);
    $('log').replaceChildren(...log.map(([a, b, up]) => { const r = document.createElement('tr'); [a, b].forEach((x, i) => { const c = document.createElement('td'); c.textContent = x; if (i && up) c.className = 'up'; r.append(c); }); return r; }));
  }
  const ship = () => Math.min(...rates);
  function tried(what, was, wasLim) {
    const now = ship(); note(what, was, now);
    toast(now > was ? `The line goes from ${was} to ${now} an hour.` + (lim !== wasLim ? ` Now ${NAMES[lim].toLowerCase()} sets the pace.` : '') : now < was ? `The line drops from ${was} to ${now} an hour. ${NAMES[lim]} sets the pace.` : `No change: still ${now} an hour. ${NAMES[lim]} sets the pace.`, now > was);
  }

  // Controls
  function show(k) { open = open === k ? -1 : k; refresh(); }
  tags.forEach((t, k) => t.addEventListener('click', () => show(k)));
  $('mclose').addEventListener('click', () => { const k = open; open = -1; refresh(); if (k >= 0) tags[k].focus(); });
  let from = null;
  $('spd').addEventListener('input', e => { if (!from) from = [ship(), speed[open], lim]; speed[open] = +e.target.value; refresh(); });
  $('spd').addEventListener('change', () => { if (!from) return; const [was, old, wl] = from; from = null; if (speed[open] !== old) tried(`${NAMES[open]} at ${speed[open]}%`, was, wl); });
  $('stop').addEventListener('click', () => { const was = ship(), wl = lim; off[open] = off[open] ? 0 : 1; refresh(); tried(`${NAMES[open]} ${off[open] ? 'stopped' : 'restarted'}`, was, wl); });
  $('run').addEventListener('click', () => { on = !on; refresh(); });
  $('kgo').addEventListener('click', () => { open = lim; refresh(); fly(lim); });
  picks.forEach((p, i) => p.addEventListener('click', () => { if (i === product) return; const old = lim; product = i; speed = [100, 100, 100, 100, 100]; off = [0, 0, 0, 0, 0]; log = []; refresh(); open = lim; refresh(); fly(-1);
    $('log').innerHTML = '<tr><td>Open a station and change its speed.</td><td></td></tr>'; toast(lim !== old ? `New product, new constraint: ${NAMES[lim].toLowerCase()}.` : `${NAMES[lim]} still sets the pace.`); }));
  tabs.forEach(t => t.addEventListener('click', () => { const k = +t.dataset.z; if (k >= 0) open = k; refresh(); fly(k); }));
  const zoom = f => { aim[2] = Math.max(1, Math.min(3, aim[2] * f)); if (aim[2] === 1) return fly(-1); if (still) { cam.splice(0, 3, ...aim); paint(); } };
  $('zin').addEventListener('click', () => zoom(1.4)); $('zout').addEventListener('click', () => zoom(1 / 1.4));
  let grab = null;
  stage.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || e.target.closest('button,.mcard,.tabs')) return; grab = [e.clientX, e.clientY, aim[0], aim[1]]; stage.setPointerCapture(e.pointerId); stage.classList.add('drag'); });
  stage.addEventListener('pointermove', e => { if (!grab) return; const k = z0 * cam[2]; aim[0] = Math.max(-100, Math.min(1080, grab[2] - (e.clientX - grab[0]) / k)); aim[1] = Math.max(-680, Math.min(100, grab[3] - (e.clientY - grab[1]) / k)); cam[0] = aim[0]; cam[1] = aim[1]; paint(); });
  const drop = () => { grab = null; stage.classList.remove('drag'); }; stage.addEventListener('pointerup', drop); stage.addEventListener('pointercancel', drop);

  // Chart
  const curve = $('curve');
  function chart() {
    const w = curve.clientWidth, h = 112, max = 600, y = v => h - 18 - v / max * (h - 26), n = hist.length - 1; if (!w) return;
    curve.setAttribute('viewBox', `0 0 ${w} ${h}`); let s = '';
    [0, 200, 400, 600].forEach(v => { s += `<path d="M30 ${y(v)}H${w}" stroke="#35504a"/><text x="0" y="${y(v) + 4}">${v}</text>`; });
    const pts = hist.map((v, i) => `${(30 + i / n * (w - 36)).toFixed(1)},${y(v).toFixed(1)}`);
    curve.innerHTML = s + `<polyline points="${pts.join(' ')}" fill="none" stroke="#ff5c28" stroke-width="3.5" stroke-linejoin="round"/><circle cx="${w - 6}" cy="${y(hist[n])}" r="5" fill="#ff5c28"/>`;
  }
  let last = 0, vis = false, sec = 0;
  function tick(t) {
    if (!vis) return; const dt = Math.max(0, Math.min(0.05, (t - last) / 1000)); last = t;
    if (on && !still) { step(dt); cartons(); }
    const goal = on ? ship() : 0; out += (goal - out) * (1 - Math.exp(-dt * 3)); if (Math.abs(goal - out) < 0.5) out = goal; total += out / 60 * dt; set('kout', Math.round(out)); set('ktot', Math.floor(total).toLocaleString('en-US'));
    sec += dt; if (sec >= 1) { sec = 0; hist.push(out); hist.shift(); chart(); }
    const e = 1 - Math.exp(-6 * dt); if (Math.abs(aim[0] - cam[0]) + Math.abs(aim[1] - cam[1]) + Math.abs(aim[2] - cam[2]) * 200 > 0.3) { for (let i = 0; i < 3; i++) cam[i] += (aim[i] - cam[i]) * e; paint(); }
    requestAnimationFrame(tick);
  }
  size(); refresh(); for (let n = 0; n < 1500; n++) step(1 / 30); cartons(); marks(); fly(-1); paint(); chart();
  addEventListener('resize', () => { size(); paint(); chart(); }); document.fonts.ready.then(paint);
  new IntersectionObserver(e => { const was = vis; vis = e[0].isIntersecting; if (vis && !was) { last = performance.now(); requestAnimationFrame(tick); } }).observe(mon);
})();
