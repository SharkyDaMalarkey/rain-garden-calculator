'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../js/calc.js');
const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);
const base = { areas: { roof: 1000 }, rain: 1, depth: 6, soil: 'loam', slope: 5, storm: 3.3 };

// Expected values below were worked by hand in docs/hand-calculations.md.
test('hand calculation 1: roof only', () => {
  const r = R.calculate(base);
  near(r.runoff, 79.17);
  near(r.runoff * R.GALLONS_PER_CUBIC_FOOT, 592.2, 0.1);
  near(r.needed, 190);
  near(r.hours, 12);
  near(r.layout.width, 9.75); near(r.layout.length, 19.49);
  assert.deepEqual(r.warnings, []);
});
test('hand calculation 2: mixed surfaces on slow soil', () => {
  const r = R.calculate({ ...base, areas: { roof: 600, paving: 400, lawnHeavy: 1000 }, rain: 1.5, depth: 8, soil: 'clayLoam', slope: 10 });
  near(r.drainage.effective, 1170);
  near(r.runoff, 146.25);
  near(r.needed, 270);
  near(r.hours, 53.33);
  assert.deepEqual(r.warnings, ['slowSoil', 'drain48']);
});
test('hand calculation 3: small garden in a big storm', () => {
  const r = R.calculate({ ...base, space: 100, storm: 3.3 });
  near(r.captured, 0.571, 0.001);
  near(r.storm.inflow, 288.75);
  near(r.storm.held, 50);
  near(r.storm.overflow, 238.75);
  near(r.storm.heldShare, 0.173, 0.001);
});
test('matches the worked example in Wisconsin DNR 1009', () => {
  near(R.crossChecks({ total: 5000, impervious: 0 }, 8, 0.5).wisconsin[0], 300);
});
test('matches the worked example in OSU HLA-6454', () => {
  near(R.crossChecks({ total: 3000, impervious: 3000 }, 6, 0.5).osu[1], 300);
});
test('a garden of the calculated size exactly holds its design storm', () => {
  for (const rain of [0.5, 1, 2]) for (const depth of [3, 5, 8]) {
    const area = R.gardenArea(950, rain, depth);
    near(R.rainCaptured(950, area, depth), rain, 1e-9);
    near(R.storm(950, area, depth, rain).overflow, 0, 1e-9);
  }
});
test('rain as deep as the garden has no answer', () => {
  assert.equal(R.gardenArea(950, 3, 3), null);
  assert.ok(R.calculate({ ...base, rain: 6 }).warnings.includes('rainTooDeep'));
});
test('empty, negative and junk areas count as zero', () => {
  assert.equal(R.drainage({ roof: '', paving: -5, brick: 'x' }).total, 0);
  const r = R.calculate({ ...base, areas: {} });
  assert.equal(r.needed, 0);
  assert.equal(r.layout.length, 0);
});
test('measured rate replaces the soil estimate and is capped at 2 in/hr', () => {
  assert.equal(R.designRate('clayLoam', 0.8), 0.8);
  assert.equal(R.designRate('clayLoam', 9), 2);
  assert.equal(R.designRate('sand', ''), 2);
});
test('soil class for a rate rounds down', () => {
  assert.equal(R.soilForRate(0.99), 'loam');
  assert.equal(R.soilForRate(0.1), 'clayLoam');
});
test('sizing factors fall as soil drains faster, and rise with the goal', () => {
  const order = ['clayLoam', 'siltLoam', 'loam', 'loamySand', 'sand'];
  for (let row = 0; row < 3; row++) for (let goal = 0; goal < 3; goal++) for (let i = 1; i < 5; i++)
    assert.ok(R.SOILS[order[i]].factors[row][goal] <= R.SOILS[order[i - 1]].factors[row][goal]);
  for (const s of order) for (const f of R.SOILS[s].factors) assert.ok(f[0] < f[1] && f[1] < f[2]);
});
test('large gardens are split and kept to 15 ft wide', () => {
  const l = R.layout(700);
  assert.equal(l.count, 3);
  near(l.count * l.width * l.length, 700);
  assert.ok(l.width <= 15);
});
test('slope guidance and site limits', () => {
  assert.deepEqual(R.depthForSlope(3), [3, 5]);
  assert.deepEqual(R.depthForSlope(12), [8, 8]);
  assert.equal(R.depthForSlope(13), null);
  assert.ok(R.calculate({ ...base, areas: { roof: 3001 } }).warnings.includes('bigSite'));
});
test('every place has storms that grow with rarity, and a name in both languages', () => {
  require('../js/i18n.js');
  for (const [place, depths] of Object.entries(R.STORMS)) {
    assert.deepEqual(Object.keys(depths), ['1', '2', '5', '10'], place);
    const d = Object.values(depths);
    for (let i = 1; i < d.length; i++) assert.ok(d[i] > d[i - 1], place);
    for (const lang of ['en', 'zh']) assert.ok(globalThis.RainText[lang].places[place], `${place} ${lang}`);
  }
});
