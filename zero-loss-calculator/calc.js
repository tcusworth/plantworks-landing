/* Zero Loss Analysis model. Pure functions, shared by the page and the tests. */
(function (root) {
  const LOAD = [ // name, demand cases, throughput/case, line rate, station load % [batch, form, freezer, pack, case packer]
    ['SKU-01 Family lasagna tray', 210000, 16.5, 250, [48, 58, 100, 61, 42]],
    ['SKU-02 Single-serve bowl', 380000, 13, 360, [60, 69, 64, 100, 58]],
    ['SKU-03 Breakfast burrito 6-pk', 300000, 14.5, 300, [54, 100, 62, 71, 50]],
    ['SKU-04 Dumpling pouch', 160000, 14, 290, [58, 76, 100, 72, 50]],
    ['SKU-05 Mac & cheese bowl', 260000, 9.5, 310, [100, 60, 55, 86, 50]],
    ['SKU-06 Club-pack burritos', 140000, 21, 240, [43, 100, 57, 60, 40]],
    ['SKU-07 Enchilada tray', 150000, 15.5, 240, [50, 57, 100, 59, 40]],
    ['SKU-08 Private-label bowl', 280000, 7.5, 360, [60, 69, 64, 100, 58]]
  ];
  const sample = () => ({
    isSample: true, name: 'Plant A (sample)', scheduled: 9720, overtime: 352, crew: 22, wage: 38, premium: 1.5,
    stations: ['Batching', 'Forming', 'Spiral freezer', 'Packaging', 'Case packer'],
    products: LOAD.map(([name, demand, tpc, rate, load]) => ({ name, demand, tpc, rates: load.map(l => Math.round(rate / l * 100)) })),
    short: 5,
    losses: [
      { name: 'Changeovers', pct: 10.5, rec: 30 },
      { name: 'Minor stops and slow running', pct: 8, rec: 19.3 },
      { name: 'Unplanned stops', pct: 7, rec: 20 },
      { name: 'Starved or blocked by other stations', pct: 5, rec: 40 },
      { name: 'Sanitation overrun', pct: 3, rec: 0 },
      { name: 'Quality holds and rework', pct: 2.5, rec: 0 },
      { name: 'Material and schedule waits', pct: 2, rec: 0 }
    ],
    capexName: 'Second spiral freezer', capex: 4600000, wacc: 9, months: 18
  });
  const blank = () => ({
    isSample: false, name: '', scheduled: null, overtime: null, crew: null, wage: null, premium: 1.5,
    stations: ['Station 1', 'Station 2', 'Station 3'],
    products: [0, 1].map(() => ({ name: '', demand: null, tpc: null, rates: [null, null, null] })),
    short: -1, losses: sample().losses.map(l => ({ name: l.name, pct: null, rec: null })),
    capexName: '', capex: null, wacc: null, months: null
  });
  const n = v => (Number.isFinite(v) ? v : 0);

  function calc(s) {
    const issues = [];
    if (!(s.scheduled > 0)) issues.push('Enter scheduled line-hours per year.');
    if (n(s.overtime) > n(s.scheduled) && s.scheduled > 0) issues.push('Overtime hours can’t exceed scheduled hours.');
    const lossPct = s.losses.reduce((a, l) => a + n(l.pct), 0);
    const oee = 1 - lossPct / 100;
    if (lossPct <= 0) issues.push('Enter at least one loss.');
    if (lossPct >= 100) issues.push('Losses must add up to less than 100% of scheduled time.');
    if (s.losses.some(l => n(l.rec) > 100)) issues.push('You can’t recover more than 100% of a loss.');
    // Each product's constraint is the station with the lowest rate.
    const products = s.products.map((p, i) => {
      const valid = p.rates.map(r => (r > 0 ? r : Infinity));
      const rate = Math.min(...valid);
      const label = p.name || 'Product ' + (i + 1);
      const ready = p.demand > 0 && p.tpc > 0 && p.rates.every(r => r > 0);
      if (!ready) issues.push(label + ': enter demand, throughput per case and a rate for every station.');
      const has = Number.isFinite(rate) && p.rates.every(r => r > 0);
      const limits = has ? p.rates.map((r, k) => (r === rate ? k : -1)).filter(k => k >= 0) : [];
      const eff = has ? rate * oee : 0;
      return { i, label, ready, rate: has ? rate : null, limits, load: p.rates.map(r => (has ? rate / r : null)),
        eff, hours: ready && oee > 0 ? p.demand / eff : 0, tph: ready ? p.tpc * eff : 0 };
    });
    if (issues.length) return { ok: false, issues, products, oee, lossPct };

    const demandHours = products.reduce((a, p) => a + p.hours, 0);
    const gap = Math.max(0, demandHours - s.scheduled);
    const stationHours = s.stations.map((_, k) => products.reduce((a, p) => a + (p.limits.includes(k) ? p.hours / p.limits.length : 0), 0));
    const losses = s.losses.map(l => {
      const hours = s.scheduled * n(l.pct) / 100;
      return { name: l.name, pct: n(l.pct), hours, recovered: hours * n(l.rec) / 100 };
    });
    const recovered = losses.reduce((a, l) => a + l.recovered, 0);

    // Who goes short: the product the user named first, then the lowest-value products.
    const order = [...products].sort((a, b) => (b.i === s.short) - (a.i === s.short) || a.tph - b.tph);
    let left = gap; const unfilled = [];
    for (const p of order) { const h = Math.min(left, p.hours); if (h > 0.0001) unfilled.push({ p, hours: h }); left -= h; }

    // Recovered hours: fill unmet demand, then cut overtime, then released capacity ($0).
    let r = recovered;
    const fills = [...unfilled].sort((a, b) => b.p.tph - a.p.tph).map(u => {
      const hours = Math.min(r, u.hours); r -= hours;
      return { p: u.p, hours, value: Math.round(hours) * Math.round(u.p.tph) };
    }).filter(f => f.hours > 0.0001);
    const otRate = n(s.crew) * n(s.wage) * n(s.premium);
    const otNeeded = Math.min(n(s.overtime), Math.max(0, demandHours - (s.scheduled - n(s.overtime))));
    const otCut = Math.min(r, otNeeded); r -= otCut;
    const otValue = Math.round(otCut) * Math.round(otRate);
    const throughput = fills.reduce((a, f) => a + f.value, 0);
    const base = throughput + otValue;
    losses.forEach(l => { l.value = recovered ? base * l.recovered / recovered : 0; });
    return { ok: true, issues, products, oee, lossPct, demandHours, gap, stationHours, losses, recovered, unfilled, fills,
      filledHours: fills.reduce((a, f) => a + f.hours, 0), otRate, otNeeded, otIdle: n(s.overtime) - otNeeded, otCut, otValue,
      released: r, throughput, base, deferral: n(s.capex) * n(s.wacc) / 100 * n(s.months) / 12 };
  }
  /* Quick estimate: recovers 10% (low) to 30% (high) of lost hours, valued in the same order as calc(). */
  const QUICK = ['hours', 'pct', 'rate', 'tpc', 'unfilled', 'ot', 'otCost'], LOW = 10, HIGH = 30;
  const quickBlank = () => Object.fromEntries(QUICK.map(k => [k, null]));
  const quickSample = () => ({ hours: 9720, pct: 62, rate: 149, tpc: 21, unfilled: 59000, ot: 352, otCost: 1254 });
  function quick(q) {
    const issues = [], need = (ok, m) => { if (!ok) issues.push(m); };
    need(q.hours > 0, 'Hours scheduled');
    need(q.pct > 0 && q.pct < 100, 'Percent of best output, between 1 and 99');
    need(q.rate > 0, 'Good cases per hour');
    need(q.tpc > 0, 'Throughput per case');
    need(Number.isFinite(q.unfilled), 'Cases you could have sold but didn’t (0 is fine)');
    need(Number.isFinite(q.ot), 'Overtime hours (0 is fine)');
    if (q.ot > 0) need(q.otCost > 0, 'Crew cost per overtime hour');
    need(!(q.hours > 0 && q.ot > q.hours), 'Overtime hours no higher than hours scheduled');
    if (issues.length) return { ok: false, issues };
    const lost = q.hours * (1 - q.pct / 100), short = q.unfilled / q.rate;
    const at = pct => {
      const hours = lost * pct / 100, fill = Math.min(hours, short), cut = Math.min(hours - fill, q.ot);
      const throughput = fill * q.rate * q.tpc, overtime = cut > 0 ? cut * q.otCost : 0;
      return { hours, fill, cut, left: hours - fill - cut, throughput, overtime, value: throughput + overtime };
    };
    return { ok: true, issues, lost, short, low: at(LOW), high: at(HIGH) };
  }

  /* Saved links: the numbers travel in the link after "#s=", so no server stores them. */
  const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
  const SCALARS = ['scheduled', 'overtime', 'crew', 'wage', 'premium', 'capex', 'wacc', 'months'];
  const pack = (mode, s, q) => b64(JSON.stringify([1, mode === 'full' ? 1 : 0, QUICK.map(k => q[k]), s.isSample ? 1 : 0, s.name, s.capexName, SCALARS.map(k => s[k]), s.stations,
    s.products.map(p => [p.name, p.demand, p.tpc, p.rates]), s.short, s.losses.map(l => [l.pct, l.rec])]));
  function unpack(code) { // Links are untrusted input: coerce every value, return null if the shape is wrong.
    try {
      const d = JSON.parse(unb64(code)), num = v => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null), str = v => String(v ?? '').slice(0, 60);
      const names = sample().losses.map(l => l.name);
      if (d[0] !== 1 || d[7].length < 2 || d[7].length > 6 || !d[8].length || d[8].length > 12 || d[10].length !== names.length) return null;
      const s = { isSample: d[3] === 1, name: str(d[4]), capexName: str(d[5]), stations: d[7].map(str),
        products: d[8].map(p => ({ name: str(p[0]), demand: num(p[1]), tpc: num(p[2]), rates: d[7].map((_, k) => num(p[3][k])) })),
        losses: names.map((name, i) => ({ name, pct: num(d[10][i][0]), rec: num(d[10][i][1]) })) };
      SCALARS.forEach((k, i) => { s[k] = num(d[6][i]); });
      s.short = Number.isInteger(d[9]) && d[9] >= 0 && d[9] < s.products.length ? d[9] : -1;
      return { mode: d[1] ? 'full' : 'quick', s, q: Object.fromEntries(QUICK.map((k, i) => [k, num(d[2][i])])) };
    } catch (e) { return null; }
  }
  const api = { sample, blank, calc, quick, quickBlank, quickSample, pack, unpack, LOW, HIGH };
  if (typeof module !== 'undefined') module.exports = api; else root.ZLA = api;
})(this);
