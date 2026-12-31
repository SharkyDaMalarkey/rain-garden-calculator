{
  'use strict';
  const R = globalThis.RainGarden, T = globalThis.RainText;
  const $ = id => document.getElementById(id);
  const KEY = 'rain-garden-v1';

  // State is always kept in US units; see UNITS for what the page shows.
  const EXAMPLE = {
    areas: { roof: 1000, paving: 0, brick: 0, gravel: 0, lawnSandy: 0, lawnHeavy: 0 },
    rain: 1, soil: 'loam', rate: '', depth: 6, slope: 5, space: '', place: 'norman', year: '2', custom: 3
  };
  const UNITS = {
    us: { area: [1, 'sq ft'], rain: [1, 'in'], rate: [1, 'in/hr'], depth: [1, 'in'], length: [1, 'ft'], volume: [R.GALLONS_PER_CUBIC_FOOT, 'gal'] },
    metric: { area: [0.09290304, 'm²'], rain: [25.4, 'mm'], rate: [25.4, 'mm/h'], depth: [2.54, 'cm'], length: [0.3048, 'm'], volume: [28.316846592, 'L'] }
  };

  let s = structuredClone(EXAMPLE);
  let lang = (navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en';
  let units = lang === 'zh' ? 'metric' : 'us';
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved) {
      s = { ...s, ...saved.s, areas: { ...s.areas, ...saved.s.areas } };
      if (T[saved.lang]) lang = saved.lang;
      if (UNITS[saved.units]) units = saved.units;
      if (!R.SOILS[s.soil]) s.soil = EXAMPLE.soil;
    }
  } catch { /* storage is optional */ }

  const english = {};
  document.querySelectorAll('[data-t]').forEach(el => { english[el.dataset.t] = el.innerHTML; });

  const t = () => T[lang];
  const factor = kind => UNITS[units][kind][0];
  const number = (v, digits) => v.toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-US', { maximumFractionDigits: digits });
  function show(v, kind) {
    const x = v * factor(kind);
    const digits = kind === 'rate' || (kind === 'rain' && units === 'us') ? 2
      : kind === 'length' || kind === 'area' && x < 10 ? 1 : 0;
    return `${number(x, digits)} ${UNITS[units][kind][1]}`;
  }
  const forInput = (v, kind) => v === '' ? '' : String(+(v * factor(kind)).toFixed(kind === 'rain' || kind === 'rate' ? 2 : 1));
  const fromInput = (v, kind) => v === '' ? '' : Math.max(0, Number(v) || 0) / factor(kind);
  const options = (el, list, value) => {
    el.replaceChildren(...list.map(([v, label]) => new Option(label, v, false, v === value)));
  };

  // Redraw everything that depends on language or units, inputs included.
  function setup() {
    const L = t();
    document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : 'en';
    document.querySelectorAll('[data-t]').forEach(el => { el.innerHTML = L.page[el.dataset.t] ?? english[el.dataset.t]; });
    document.title = L.page.title ?? english.title;
    document.querySelectorAll('[data-u]').forEach(el => { el.textContent = UNITS[units][el.dataset.u][1]; });
    $('lang').textContent = L.langButton; $('lang').lang = L.langCode;
    $('units').textContent = units === 'us' ? L.toMetric : L.toUS;
    $('areas').innerHTML = Object.keys(R.SURFACES).map(k =>
      `<label class="field"><span>${L.surfaces[k]}</span><span class="unit"><input id="a-${k}" data-area="${k}" type="number" min="0" step="any" inputmode="decimal"><i>${UNITS[units].area[1]}</i></span></label>`).join('');
    for (const k of Object.keys(R.SURFACES)) $(`a-${k}`).value = forInput(s.areas[k], 'area');
    $('rain').value = forInput(s.rain, 'rain');
    $('rate').value = forInput(s.rate, 'rate');
    $('space').value = forInput(s.space, 'area');
    $('custom').value = forInput(s.custom, 'rain');
    $('slope').value = s.slope; $('depth').value = s.depth;
    options($('soil'), Object.keys(R.SOILS).map(k => [k, `${L.soils[k]} (${show(R.SOILS[k].rate, 'rate')})`]), s.soil);
    options($('place'), Object.keys(L.places).map(k => [k, L.places[k]]), s.place);
    $('plantList').innerHTML = T.plants.map(([sci, en, zh, sun]) =>
      `<li><b>${lang === 'zh' ? zh : en}</b><i lang="la">${sci}</i><span>${L.sun[sun]}</span></li>`).join('');
    update();
  }

  function drawCut(r) {
    const L = t(), px = s.depth * 13, top = 110, floor = top + px;
    const plant = (x, y, h, flower) => `<g stroke="#4f9a53" stroke-width="4" fill="none" stroke-linecap="round"><path d="M${x} ${y}q-3 ${-h / 2} 0 ${-h}M${x} ${y}q-14 ${-h / 3} -20 ${-h * .7}M${x} ${y}q14 ${-h / 3} 20 ${-h * .75}"/></g>${flower ? `<circle cx="${x}" cy="${y - h}" r="9" fill="${flower}"/>` : ''}`;
    const rain = Array.from({ length: 16 }, (_, i) => `<path d="M${165 + i * 31} ${14 + i * 29 % 50}l-5 16"/>`).join('');
    $('cut').setAttribute('aria-label', L.cutLabel);
    $('cut').innerHTML = `
      <g stroke="#5aa3c8" stroke-width="3" stroke-linecap="round">${rain}</g>
      <path d="M0 48L92 20L120 42V50H0z" fill="#6b4a3c"/><path d="M0 50H96V${top}H0z" fill="#d9c7a8"/><path d="M104 48V${top - 6}H150" fill="none" stroke="#7d8d8b" stroke-width="7"/>
      <path d="M0 ${top}H190L225 ${floor}H525L560 ${top}H640V300H0z" fill="#8d4a2c"/>
      <path d="M190 ${top}L225 ${floor}H525L560 ${top}z" fill="#2b86b8"/>
      ${plant(262, floor, px + 46, '#d8477c')}${plant(330, floor, px + 24)}${plant(415, floor, px + 52, '#f0b93a')}${plant(490, floor, px + 30)}
      <path d="M0 ${top}H190M560 ${top}H640" stroke="#4f9a53" stroke-width="7"/>
      <g fill="none" stroke="#9fd0ea" stroke-width="3" stroke-linecap="round">${[285, 375, 465].map(x => `<path d="M${x} ${floor + 12}v22m-6 -7l6 7l6 -7"/>`).join('')}</g>
      <text x="375" y="${floor + 62}" text-anchor="middle">${L.soil(show(r.rate, 'rate'))}</text>
      <text x="182" y="${top + 32}" text-anchor="end">${L.water(show(s.depth, 'depth'))}</text>
      <text x="632" y="${top + 32}" text-anchor="end">${L.overflow}</text>`;
  }

  function update() {
    const L = t(), storms = R.STORMS[s.place];
    const stormRain = storms ? storms[s.year] : Number(s.custom) || 0;
    const r = R.calculate({ areas: s.areas, rain: Number(s.rain) || 0, depth: s.depth, soil: s.soil, measuredRate: s.rate, slope: Number(s.slope) || 0, space: s.space, storm: stormRain });
    const ready = r.drainage.effective > 0 && r.area > 0;

    $('depthOut').textContent = show(s.depth, 'depth');
    $('soil').disabled = Number(s.rate) > 0;
    $('bigLabel').textContent = !ready ? L.none : r.space ? L.using : L.needed;
    $('big').textContent = ready ? show(r.area, 'area') : '–';
    const lay = r.layout;
    $('shape').textContent = ready
      ? (r.space ? L.spaceNote(r.needed ? show(r.needed, 'area') : '', show(r.captured, 'rain')) : L.shape(show(lay.width, 'length'), show(lay.length, 'length'), lay.count))
      : r.drainage.effective > 0 ? '' : L.noArea;
    drawCut(r);
    $('facts').innerHTML = [
      [L.runoff, show(r.runoff, 'volume')], [L.drain, L.hours(number(r.hours, 0))], [L.captured, ready ? show(r.captured, 'rain') : '–']
    ].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');

    const v = {
      minRate: show(R.LIMITS.minRate, 'rate'), maxImpervious: show(R.LIMITS.maxImpervious, 'area'), maxTotal: show(R.LIMITS.maxTotal, 'area'),
      slopeDepth: r.slopeDepth && (r.slopeDepth[0] === r.slopeDepth[1] ? show(r.slopeDepth[0], 'depth') : `${number(r.slopeDepth[0] * factor('depth'), 0)}–${show(r.slopeDepth[1], 'depth')}`)
    };
    $('warnings').innerHTML = r.warnings.map(w => `<li>${L.warn[w](v)}</li>`).join('');

    const rows = [[L.mine, [r.needed || 0, r.needed || 0], 'mine'], [L.osu, r.checks.osu], [L.wis, r.checks.wisconsin]];
    const max = Math.max(...rows.map(x => x[1][1]), 1);
    $('bars').innerHTML = rows.map(([label, [lo, hi], cls]) => {
      const left = cls ? 0 : lo / max * 100;
      const text = !hi ? '–' : cls ? show(hi, 'area') : `${number(lo * factor('area'), hi * factor('area') < 10 ? 1 : 0)}–${show(hi, 'area')}`;
      return `<div class="row ${cls || ''}"><span>${label}</span><div class="track">${hi ? `<span style="left:${left}%;width:${hi / max * 100 - left}%"></span>` : ''}</div><b>${text}</b></div>`;
    }).join('');

    $('yearField').hidden = !storms; $('customField').hidden = !!storms;
    if (storms) options($('year'), Object.keys(storms).map(y => [y, L.year(y, show(storms[y], 'rain'))]), s.year);
    $('held').style.width = `${ready ? r.storm.heldShare * 100 : 0}%`;
    $('stormText').textContent = !ready ? L.noArea : r.storm.overflow < 0.01 ? L.stormFits(show(stormRain, 'rain'), show(r.storm.inflow, 'volume'))
      : L.storm(show(stormRain, 'rain'), show(r.storm.inflow, 'volume'), show(r.storm.held, 'volume'), show(r.storm.overflow, 'volume'));
    try { localStorage.setItem(KEY, JSON.stringify({ s, lang, units })); } catch { /* optional */ }
  }

  const READ = {
    rain: v => fromInput(v, 'rain'), rate: v => fromInput(v, 'rate'), space: v => fromInput(v, 'area'), custom: v => fromInput(v, 'rain'),
    depth: Number, slope: v => v, soil: v => v, place: v => v, year: v => v
  };
  document.addEventListener('input', e => {
    const { id, value, dataset } = e.target;
    if (dataset.area) s.areas[dataset.area] = fromInput(value, 'area');
    else if (READ[id]) s[id] = READ[id](value);
    else return;
    update();
  });
  $('form').addEventListener('submit', e => e.preventDefault());
  $('lang').addEventListener('click', () => { lang = lang === 'en' ? 'zh' : 'en'; setup(); });
  $('units').addEventListener('click', () => { units = units === 'us' ? 'metric' : 'us'; setup(); });
  $('reset').addEventListener('click', () => { s = structuredClone(EXAMPLE); setup(); });
  setup();
}
