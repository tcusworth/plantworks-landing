(() => {
  const $ = id => document.getElementById(id);
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const num = v => Math.round(v).toLocaleString('en-US');
  const usd = v => '$' + num(v);
  const short = v => (v >= 999500 ? '$' + (v / 1e6).toFixed(2) + 'M' : usd(v));
  const show = v => (Number.isFinite(v) ? v.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '');
  const parse = t => { const c = t.replace(/[$,%\s]/g, ''); if (c === '') return null; const x = Number(c); return Number.isFinite(x) && x >= 0 ? x : null; };
  let s = ZLA.sample(), q = ZLA.quickBlank(), mode = 'quick', previous = null, r, qr;

  const box = (path, value, label, text) => `<input aria-label="${esc(label)}" data-path="${path}" ${text ? 'data-text maxlength="60"' : 'inputmode="decimal"'} autocomplete="off" value="${esc(text ? value : show(value))}">`;
  const field = (path, label, text) => `<label>${label}${box(path, s[path], label, text)}</label>`;

  function build() {
    $('plant').innerHTML = field('name', 'Plant name', 1) + field('scheduled', 'Scheduled line-hours a year, all lines, including overtime') + field('overtime', 'Overtime line-hours a year') +
      field('crew', 'Overtime crew size') + field('wage', 'Loaded wage, $ per hour') + field('premium', 'Overtime pay multiple');
    $('capex').innerHTML = field('capexName', 'Equipment', 1) + field('capex', 'Purchase price, $') + field('wacc', 'Cost of capital, % a year') + field('months', 'Months deferred');
    $('products').innerHTML = `<thead><tr><th>Product</th><th>Cases wanted a year</th><th>Throughput per case, $</th>${s.stations.map((x, k) => `<th class="st">${box('stations.' + k, x, 'Station ' + (k + 1) + ' name', 1)}${s.stations.length > 2 ? `<button class="x" type="button" data-rs="${k}" aria-label="Remove ${esc(x)}">Remove</button>` : ''}</th>`).join('')}<th>Value per constraint hour</th><th></th></tr></thead><tbody>` +
      s.products.map((p, i) => { const n = p.name || 'Product ' + (i + 1); return `<tr><td>${box(`products.${i}.name`, p.name, 'Product ' + (i + 1) + ' name', 1)}</td><td class="num"><span class="m">Cases wanted a year</span>${box(`products.${i}.demand`, p.demand, n + ' cases wanted a year')}</td><td class="num"><span class="m">Throughput per case, $</span>${box(`products.${i}.tpc`, p.tpc, n + ' throughput per case')}</td>` +
        s.stations.map((x, k) => `<td class="st" data-cell="${i}.${k}"><span class="m" data-sn="${k}"></span>${box(`products.${i}.rates.${k}`, p.rates[k], n + ' rate at ' + x)}</td>`).join('') +
        `<td class="out"><span class="m">Value per constraint hour</span><span data-tph="${i}"></span></td><td class="rm">${s.products.length > 1 ? `<button class="x" type="button" data-rp="${i}" aria-label="Remove ${esc(n)}">Remove</button>` : ''}</td></tr>`; }).join('') + '</tbody>';
    $('losses').innerHTML = '<thead><tr><th>Loss</th><th>% of scheduled time</th><th>Hours lost a year</th><th>% you can recover</th><th>Hours recovered</th><th>Annual value</th></tr></thead><tbody>' +
      s.losses.map((l, i) => `<tr><td>${esc(l.name)}</td><td><span class="m">% of scheduled time</span>${box(`losses.${i}.pct`, l.pct, l.name + ', percent of scheduled time')}</td><td><span class="m">Hours lost a year</span><span data-lh="${i}"></span></td><td><span class="m">% you can recover</span>${box(`losses.${i}.rec`, l.rec, l.name + ', percent recoverable')}</td><td><span class="m">Hours recovered</span><span data-lr="${i}"></span></td><td><span class="m">Annual value</span><span data-lv="${i}"></span></td></tr>`).join('') +
      '</tbody><tfoot><tr><td>Total</td><td><span class="m">% of scheduled time</span><span id="tp"></span></td><td><span class="m">Hours lost a year</span><span id="th"></span></td><td></td><td><span class="m">Hours recovered</span><span id="tr"></span></td><td><span class="m">Annual value</span><span id="tv"></span></td></tr></tfoot>';
    $('addP').disabled = s.products.length >= 12; $('addS').disabled = s.stations.length >= 6;
    update();
  }

  function ledger() {
    const rows = r.fills.map(f => ['Fill unmet demand: ' + f.p.label, `${num(f.hours)} hours × ${usd(f.p.tph)} an hour`, usd(f.value)]);
    if (s.overtime > 0) rows.push(['Cut overtime', `${num(r.otCut)} hours × ${usd(r.otRate)} an hour`, usd(r.otValue)]);
    rows.push(['Hours left over', `${num(r.released)} hours, not sold or cut`, '$0']);
    return rows;
  }
  const headline = () => {
    if (r.gap > 0.5) { const a = r.unfilled[0]; return `Demand needs ${num(r.demandHours)} line-hours and the plant has ${num(s.scheduled)}. The ${num(r.gap)}-hour gap leaves about ${num(r.unfilled.reduce((t, u) => t + u.hours * u.p.eff, 0) / 1000)},000 cases unfilled, ${r.unfilled.length > 1 ? 'starting with' : 'all of them'} ${a.p.label}.`.replace(/about 0,000 cases/, 'under 1,000 cases'); }
    return `The plant has enough hours to meet demand, so a recovered hour adds no new sales. It is worth only the cost it saves.`;
  };

  function update() {
    r = ZLA.calc(s); describe();
    $('notice').textContent = s.isSample ? 'You’re viewing a made-up sample plant, not client data. Change any number to see its effect.' : '';
    s.stations.forEach((x, k) => document.querySelectorAll(`[data-sn="${k}"]`).forEach(e => { e.textContent = x || 'Station ' + (k + 1); }));
    r.products.forEach(p => {
      s.stations.forEach((_, k) => document.querySelector(`[data-cell="${p.i}.${k}"]`).classList.toggle('lim', p.limits.includes(k)));
      document.querySelector(`[data-tph="${p.i}"]`).textContent = p.ready && r.oee > 0 && r.lossPct > 0 ? usd(p.tph) : '–';
    });
    $('short').innerHTML = '<option value="-1">Lowest-value product</option>' + r.products.map(p => `<option value="${p.i}">${esc(p.label)}</option>`).join('');
    $('short').value = s.short;
    s.losses.forEach((_, i) => { const l = r.ok && r.losses[i]; for (const [k, v] of [['lh', l && num(l.hours)], ['lr', l && num(l.recovered)], ['lv', l && usd(l.value)]]) document.querySelector(`[data-${k}="${i}"]`).textContent = l ? v : '–'; });
    $('tp').textContent = r.lossPct.toFixed(1) + '%';
    $('th').textContent = r.ok ? num(s.scheduled * r.lossPct / 100) : '–'; $('tr').textContent = r.ok ? num(r.recovered) : '–'; $('tv').textContent = r.ok ? usd(r.base) : '–';
    $('pdf').disabled = !r.ok; $('pdfmsg').textContent = '';
    $('answer').classList.toggle('bad', !r.ok);
    if (!r.ok) {
      $('answer').innerHTML = `<h2 id="ah">Still needed for a result</h2><ul>${r.issues.slice(0, 5).map(t => `<li>${esc(t)}</li>`).join('')}${r.issues.length > 5 ? `<li>And ${r.issues.length - 5} more</li>` : ''}</ul>`;
      $('ledger').innerHTML = '<p>Your results will appear here once the inputs are complete.</p>'; $('defer').textContent = ''; return;
    }
    const top = Math.max(...r.stationHours);
    $('answer').innerHTML = `<div><h2 id="ah">Value of the hours you can recover</h2><div class="big">${short(r.base)} a year</div><p>${esc(headline())}</p>
      <dl class="facts"><div><dt>Hours short</dt><dd>${num(r.gap)}</dd></div><div><dt>Hours recoverable</dt><dd>${num(r.recovered)}</dd></div><div><dt>Running at</dt><dd>${(r.oee * 100).toFixed(0)}% of rated</dd></div></dl></div>
      <div><h2>Share of line-hours each station limits</h2>${s.stations.map((x, k) => { const pc = r.stationHours[k] / r.demandHours * 100; return `<div class="bar ${r.stationHours[k] === top ? 'top1' : ''}"><span>${esc(x || 'Station ' + (k + 1))}</span><i style="width:${pc / (top / r.demandHours)}%"></i><b>${pc.toFixed(0)}%</b></div>`; }).join('')}
      <p>${esc(stationNote())}</p></div>`;
    $('ledger').innerHTML = '<table><thead><tr><th>Use of recovered hours</th><th>Calculation</th><th>Annual value</th></tr></thead><tbody>' + ledger().map(a => `<tr>${a.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('') + `<tr class="tot"><td>Total</td><td>${num(r.recovered)} hours</td><td>${usd(r.base)}</td></tr></tbody></table>`;
    $('defer').textContent = (r.deferral > 0 ? `Waiting is worth about ${usd(r.deferral)} once. It isn’t part of the annual total.` : 'Fill these in if recovered hours could delay an equipment purchase.') + (r.otIdle > 0.5 ? ` ${num(r.otIdle)} overtime hours aren’t needed to meet demand now, so cutting them isn’t credited to recovery.` : '');
  }
  function stationNote() {
    const never = s.stations.filter((_, k) => r.stationHours[k] === 0);
    return never.length ? `${never.join(', ')} never ${never.length > 1 ? 'set' : 'sets'} the pace, so extra speed there adds no output.` : 'Every station sets the pace for at least one product.';
  }

  function swap(next) { previous = s; s = next; $('undo').hidden = false; build(); stale(); }
  $('blank').onclick = () => { swap(ZLA.blank()); document.querySelector('[data-path="name"]').focus(); };
  $('sample').onclick = () => swap(ZLA.sample());
  $('undo').onclick = () => { const t = previous; previous = null; s = t; $('undo').hidden = true; build(); stale(); };
  $('addP').onclick = () => { s.products.push({ name: '', demand: null, tpc: null, rates: s.stations.map(() => null) }); build(); document.querySelector(`[data-path="products.${s.products.length - 1}.name"]`).focus(); };
  $('addS').onclick = () => { s.stations.push('Station ' + (s.stations.length + 1)); s.products.forEach(p => p.rates.push(null)); build(); document.querySelector(`[data-path="stations.${s.stations.length - 1}"]`).focus(); };
  $('short').onchange = e => { s.short = +e.target.value; update(); stale(); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-rp],[data-rs]'); if (!b) return;
    const next = structuredClone(s);
    if (b.dataset.rp) { const i = +b.dataset.rp; next.products.splice(i, 1); next.short = next.short === i ? -1 : next.short > i ? next.short - 1 : next.short; }
    else { const k = +b.dataset.rs; next.stations.splice(k, 1); next.products.forEach(p => p.rates.splice(k, 1)); }
    swap(next); $('undo').focus();
  });
  document.addEventListener('input', e => {
    if (e.target.dataset.q) { q[e.target.dataset.q] = parse(e.target.value); quick(); stale(); return; }
    const path = e.target.dataset.path; if (!path) return;
    const keys = path.split('.'), last = keys.pop();
    keys.reduce((o, k) => o[k], s)[last] = 'text' in e.target.dataset ? e.target.value : parse(e.target.value);
    update(); stale();
  });
  document.addEventListener('focusout', e => { if (e.target.dataset?.q || (e.target.dataset?.path && !('text' in e.target.dataset))) e.target.value = show(parse(e.target.value)); });

  $('pdf').onclick = () => {
    try {
      const d = new jspdf.jsPDF({ unit: 'pt', format: 'letter' }), L = 48, R = 564; let y;
      const clean = t => String(t).replace(/[’‘]/g, "'").replace(/[^\x20-\xff]/g, '-');
      const page = () => { d.setFillColor(255, 255, 255).rect(0, 0, 612, 792, 'F'); y = 60; };
      const need = h => { if (y + h > 764) { d.addPage(); page(); } };
      const put = (t, x, size, o = {}) => { d.setFont('helvetica', o.b ? 'bold' : 'normal').setFontSize(size).setTextColor(...(o.c || [16, 36, 30])); const a = d.splitTextToSize(clean(t), o.w || R - x); d.text(a, x, y, { align: o.right ? 'right' : 'left', lineHeightFactor: 1.35 }); return a.length * size * 1.35; };
      const soft = [65, 88, 80];
      const head = t => { need(70); y += 16; put(t, L, 14, { serif: 1, b: 1 }); y += 8; d.setDrawColor(16, 36, 30).line(L, y, R, y); y += 16; };
      const row = (c, xs, ws, o = {}) => { need(30); let h = 0; c.forEach((t, i) => { h = Math.max(h, put(t, xs[i], 9.5, { right: i > 0 && xs[i] > 300, w: ws[i], ...o })); }); y += h + 4; };
      page(); d.setFillColor(16, 36, 30).rect(0, 0, 612, 58, 'F'); y = 36; put('Plantworks', L, 19, { serif: 1, b: 1, c: [255, 255, 255] }); put('Zero Loss Calculator', R, 10, { right: 1, w: 200, c: [185, 212, 197] });
      y = 90; y += put(s.name || 'Your plant', L, 20, { serif: 1, b: 1 });
      if (s.isSample) y += put('Based on a made-up sample plant, not client data.', L, 9.5, { c: [165, 50, 11] });
      y += 18; put(short(r.base) + ' a year', L, 26, { serif: 1, b: 1, c: [165, 50, 11] }); y += 18;
      y += put(`Value of ${num(r.recovered)} recoverable hours. ${headline()}`, L, 10.5) + 4; y += put(stationNote(), L, 10.5);
      head('What the hours are worth'); ledger().forEach(a => row(a, [L, 275, R], [215, 200, 90])); row(['Total', num(r.recovered) + ' hours', usd(r.base)], [L, 275, R], [215, 200, 90], { b: 1 });
      if (r.deferral > 0) y += put(`Separately, deferring the purchase (${s.capexName || "equipment"}) by ${show(s.months)} months is worth about ${usd(r.deferral)} once.`, L, 9.5, { c: soft }) + 4;
      head('Constraint by product'); const px = [L, 275, 470, R], pw = [215, 120, 80, 90]; row(['Product', 'Constraint', 'Hours a year', 'Value per hour'], px, pw, { c: soft });
      [...r.products].sort((a, b) => b.tph - a.tph).forEach(p => row([p.label, p.limits.map(k => s.stations[k] || 'Station ' + (k + 1)).join(', '), num(p.hours), usd(p.tph)], px, pw));
      head('Lost time at the constraint'); const lx = [L, 370, 470, R], lw = [260, 90, 90, 90]; row(['Loss', 'Hours lost', 'Recovered', 'Annual value'], lx, lw, { c: soft });
      r.losses.forEach(l => row([l.name, num(l.hours), num(l.recovered), usd(l.value)], lx, lw));
      need(56); y += 14; y += put('Next step: the Plantworks Briefing', L, 12, { serif: 1, b: 1 }); y += put('A half-day session that produces a constraint opportunity map and recommended next steps. $2,500. plantworks.ai', L, 9.5) + 4;
      put('Estimate only. Results depend on the numbers entered.', L, 8.5, { c: soft });
      d.link(L, y - 40, R - L, 30, { url: 'https://plantworks.ai/#cta' });
      d.save('zero-loss-summary.pdf'); $('pdfmsg').textContent = 'Your PDF summary was created. Check your downloads.';
    } catch (e) { $('pdfmsg').textContent = 'The PDF couldn’t be created. Reload the page and try again.'; }
  };

  /* Quick estimate */
  const QS = [
    ['hours', 'Line-hours scheduled a year', 'All lines, including overtime'],
    ['pct', 'Output as a % of your best', 'Compare a normal hour with the best rate you can hold'],
    ['rate', 'Good cases an hour, on average', 'For the product you run short of most'],
    ['tpc', 'Throughput per case, $', 'Selling price minus ingredients, packaging and other per-case costs'],
    ['unfilled', 'Cases a year you could sell but can’t make', 'Enter 0 if you meet all demand'],
    ['ot', 'Overtime line-hours a year', 'Enter 0 if none'],
    ['otCost', 'Crew cost per overtime hour, $', 'Everyone on the line, including overtime pay']
  ];
  function buildQuick() {
    $('qs').innerHTML = QS.map(([k, label, hint]) => `<div class="q" data-row="${k}"><label for="q-${k}">${label}<small id="h-${k}">${hint}</small></label><input id="q-${k}" data-q="${k}" aria-describedby="h-${k}" inputmode="decimal" autocomplete="off" value="${show(q[k])}"></div>`).join('');
    quick();
  }
  function quick() {
    document.querySelector('[data-row="otCost"]').hidden = !(q.ot > 0);
    qr = ZLA.quick(q); $('qanswer').classList.add('bad');
    if (!qr.ok) {
      const none = Object.values(q).every(v => v === null);
      $('qanswer').innerHTML = none ? '<h2>Your estimate</h2><p>Answer the questions to see what your lost hours could be worth in a year.</p>' : `<h2>Still needed</h2><ul>${qr.issues.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`;
    } else {
      const { low, high } = qr, row = (n, f) => `<tr><td>${n}</td><td>${f(low)}</td><td>${f(high)}</td></tr>`;
      $('qanswer').innerHTML = `<h2>Value of recovering lost hours</h2><div class="big">${range()}</div><p>a year. You’re losing about ${num(qr.lost)} hours a year against your best rate. ${q.unfilled > 0 ? 'Recovered hours fill the orders you’re missing first, then replace overtime.' : q.ot > 0 ? 'You already meet demand, so recovered hours are worth only the overtime they replace.' : 'You already meet demand and run no overtime, so recovered hours add no cash until you sell or cut them.'}</p>
        <table class="mini"><thead><tr><th></th><th>Recover ${ZLA.LOW}%</th><th>Recover ${ZLA.HIGH}%</th></tr></thead><tbody>${row('Hours recovered', x => num(x.hours))}${row('Missed orders filled', x => usd(x.throughput))}${row('Overtime cut', x => usd(x.overtime))}</tbody></table>
        <p class="small">The ${ZLA.LOW}% and ${ZLA.HIGH}% recovery rates are assumptions, not a forecast for your plant.</p><button id="more" class="btn warm" type="button">Continue to the full calculator</button>`;
    }
    describe();
  }
  const range = () => { const a = short(qr.low.value), b = short(qr.high.value); return a === b ? a : `${a} to ${b}`; };
  $('qsample').onclick = () => { q = ZLA.quickSample(); buildQuick(); stale(); };
  $('qform').onsubmit = e => e.preventDefault();
  $('qanswer').addEventListener('click', e => {
    if (e.target.id !== 'more') return;
    const next = ZLA.blank(); next.scheduled = q.hours; next.overtime = q.ot; next.products[0].tpc = q.tpc;
    swap(next); setMode('full'); $('loadmsg').textContent = 'Your hours, overtime and throughput per case are filled in. The full calculator needs the rest.'; scrollTo(0, 0);
  });

  function setMode(m) {
    mode = m; $('quick').hidden = m !== 'quick'; $('full').hidden = m !== 'full'; $('loadmsg').textContent = '';
    document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
    stale(); describe();
  }
  document.querySelectorAll('[data-mode]').forEach(b => { b.onclick = () => setMode(b.dataset.mode); });

  /* Saved link */
  const isPreview = window.self !== window.top || location.origin === 'null' || location.hostname === 'sites.pplx.app';
  const makeLink = () => location.href.split('#')[0] + '#s=' + ZLA.pack(mode, s, q);
  function stale() { $('saved').hidden = true; try { sessionStorage.setItem('zlc', ZLA.pack(mode, s, q)); } catch (e) { /* storage blocked */ } }
  $('save').onclick = () => { $('link').value = makeLink(); $('linknote').hidden = !isPreview; $('copymsg').textContent = ''; $('saved').hidden = false; $('copy').focus(); };
  $('copy').onclick = async () => {
    let ok = false;
    try { await navigator.clipboard.writeText($('link').value); ok = true; } catch (e) { $('link').focus(); $('link').select(); try { ok = document.execCommand('copy'); } catch (x) { /* manual copy below */ } }
    $('copymsg').textContent = ok ? 'Link copied.' : 'Your browser blocked copying. The link is selected, so copy it from the box.';
  };
  function load() {
    const m = location.hash.match(/^#s=(.+)$/); if (!m) return restore();
    const d = ZLA.unpack(m[1]);
    if (!d) { $('loadmsg').textContent = 'That saved link is incomplete or damaged. Check that you copied all of it.'; return; }
    s = d.s; q = d.q; previous = null; $('undo').hidden = true; build(); buildQuick(); setMode(d.mode); $('loadmsg').textContent = 'Your saved numbers are loaded.';
  }
  // Same tab only: bring entries back after a visitor follows a link and returns.
  function restore() {
    let d = null; try { d = kept && ZLA.unpack(kept); } catch (e) { /* storage blocked */ }
    if (d) { s = d.s; q = d.q; build(); buildQuick(); setMode(d.mode); }
  }
  window.addEventListener('hashchange', () => { if (/^#s=/.test(location.hash)) load(); });

  /* Inquiry: posts to the existing plantworks.ai contact form (Netlify), which forwards to Trevor. */
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const untouched = () => (mode === 'quick' ? same(q, ZLA.quickSample()) : same(s, ZLA.sample()));
  const ready = () => (mode === 'quick' ? qr && qr.ok : r && r.ok) && !untouched();
  function describe() { $('what').innerHTML = (ready() ? `This sends your contact details and your ${mode === 'quick' ? 'quick estimate' : 'plant’s numbers'} to Plantworks.` : `This sends your contact details only. ${untouched() ? 'The sample numbers aren’t included.' : 'Finish the questions first to include your numbers.'}`) + ' See the <a href="https://plantworks.ai/privacy" target="_blank" rel="noopener">privacy policy</a>.'; }
  function message(note) {
    const L = ['Sent from the Zero Loss Calculator.'];
    if (note) L.push('', 'Note: ' + note);
    if (!ready()) L.push('', 'No plant numbers were entered.');
    else if (mode === 'quick') {
      L.push('', `QUICK ESTIMATE: ${range()} a year (recovering ${ZLA.LOW}% to ${ZLA.HIGH}% of ${num(qr.lost)} lost hours)`, ...QS.filter(([k]) => k !== 'otCost' || q.ot > 0).map(([k, label]) => `${label}: ${show(q[k])}`));
    } else {
      L.push('', `FULL CALCULATOR: ${usd(r.base)} a year`, `Plant: ${s.name || 'not named'}`, headline(), stationNote(),
        `Scheduled hours: ${show(s.scheduled)}; overtime hours: ${show(s.overtime) || 0}; overtime cost: ${usd(r.otRate)} an hour`, `Hours recoverable: ${num(r.recovered)}; running at ${(r.oee * 100).toFixed(0)}% of rated`, '',
        'VALUE', ...ledger().map(a => `${a[0]}: ${a[1]} = ${a[2]}`), '', 'PRODUCTS',
        ...r.products.map(p => `${p.label}: ${show(s.products[p.i].demand)} cases a year, $${show(s.products[p.i].tpc)} a case, rates ${s.stations.map((x, k) => `${x || 'Station ' + (k + 1)} ${show(s.products[p.i].rates[k])}`).join(', ')}; limited by ${p.limits.map(k => s.stations[k] || 'Station ' + (k + 1)).join(' and ')}; ${usd(p.tph)} per constraint hour`), '', 'LOSSES',
        ...r.losses.filter(l => l.pct).map(l => `${l.name}: ${l.pct}% of time, ${num(l.hours)} hours, ${num(l.recovered)} recoverable`));
      if (s.capex > 0) L.push('', `Equipment: ${s.capexName || 'not named'}, ${usd(s.capex)}; deferring is worth ${usd(r.deferral)} once`);
    }
    if (ready() && mode === 'full' && s.isSample) L.push('', 'These started from the sample plant, so some numbers may be made up.');
    if (ready() && !isPreview) L.push('', 'Open these numbers: ' + makeLink());
    return L.join('\n');
  }
  $('lead').onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target), get = k => String(f.get(k) || '').trim(), msg = $('leadmsg');
    if (get('bot-field')) return;
    msg.className = ''; msg.textContent = ''; $('send').disabled = true; $('send').textContent = 'Sending…';
    const body = new URLSearchParams({ 'form-name': 'plantworks-inquiry', 'bot-field': '', name: get('name'), email: get('email'), company: get('company'), role: '', 'company-size': '', interest: 'briefing', message: message(get('note')) });
    const own = /^(www\.)?plantworks\.ai$/.test(location.hostname);
    try {
      const res = await fetch(own ? '/' : 'https://plantworks.ai/', { method: 'POST', mode: own ? 'same-origin' : 'no-cors', body });
      if (own && !res.ok) throw new Error('HTTP ' + res.status);
      // Off plantworks.ai the browser hides the reply, so don't claim it was received.
      $('thanks').textContent = own ? 'Trevor has your message and will reply by email within a few business days if it’s a fit.' : 'Your message is on its way. If you don’t hear back within a few business days, email trevor@plantworks.ai.';
      $('lead').hidden = true; $('thanks').hidden = false; $('thanks').focus();
    } catch (err) {
      msg.className = 'err'; msg.textContent = 'Your message wasn’t sent. Try again, or email trevor@plantworks.ai.';
    }
    $('send').disabled = false; $('send').textContent = 'Send to Plantworks';
  };

  let kept = null; try { kept = sessionStorage.getItem('zlc'); } catch (e) { /* storage blocked */ }
  build(); buildQuick(); setMode('quick'); load();
})();
