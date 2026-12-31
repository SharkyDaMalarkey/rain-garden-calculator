/*
 * Rain garden sizing maths. No page code in here, so it can be tested alone.
 *
 * Everything inside this file is in US units: square feet, inches, inches per
 * hour, cubic feet. The page converts to and from metric at its edges.
 * Sources for every number are listed in README.md.
 */
(function (root) {
  'use strict';

  const GALLONS_PER_CUBIC_FOOT = 1728 / 231; // 1 US gallon is 231 cubic inches

  // Share of rain that runs off. Upper ends of the TxDOT ranges (average 2-7%
  // slope for lawns); gravel is from the City of Fort Collins table.
  const SURFACES = {
    roof: { c: 0.95, impervious: true },
    paving: { c: 0.95, impervious: true },
    brick: { c: 0.85, impervious: true },
    gravel: { c: 0.5, impervious: true },
    lawnSandy: { c: 0.15, impervious: false },
    lawnHeavy: { c: 0.22, impervious: false }
  };

  // Design infiltration rates and sizing factors: Wisconsin DNR Technical
  // Standard 1009, Table 2. Factors are [75%, 90%, 100%] of average annual
  // runoff, for ponding depths of 3-5, 6-7 and 8 inches.
  const SOILS = {
    clayLoam: { rate: 0.15, factors: [[0.15, 0.23, 0.44], [0.12, 0.18, 0.35], [0.10, 0.15, 0.25]] },
    siltLoam: { rate: 0.3, factors: [[0.11, 0.19, 0.35], [0.09, 0.14, 0.30], [0.08, 0.12, 0.23]] },
    loam: { rate: 0.5, factors: [[0.08, 0.15, 0.30], [0.07, 0.12, 0.23], [0.06, 0.10, 0.18]] },
    loamySand: { rate: 1.0, factors: [[0.07, 0.12, 0.23], [0.05, 0.09, 0.18], [0.04, 0.07, 0.13]] },
    sand: { rate: 2.0, factors: [[0.04, 0.07, 0.17], [0.03, 0.06, 0.13], [0.03, 0.05, 0.11]] }
  };

  // 24-hour storm depths in inches, NOAA Atlas 14 Volume 8 Version 2,
  // partial-duration series, by average recurrence interval in years.
  const STORMS = {
    norman: { 1: 3.30, 2: 3.78, 5: 4.68, 10: 5.53 },
    okc: { 1: 3.24, 2: 3.71, 5: 4.59, 10: 5.43 },
    tulsa: { 1: 3.34, 2: 3.87, 5: 4.80, 10: 5.64 },
    lawton: { 1: 3.16, 2: 3.63, 5: 4.49, 10: 5.28 },
    stillwater: { 1: 3.21, 2: 3.68, 5: 4.53, 10: 5.30 },
    enid: { 1: 2.92, 2: 3.42, 5: 4.34, 10: 5.17 }
  };

  const LIMITS = {
    minDepth: 3, maxDepth: 8,        // inches
    maxDesignRate: 2,                // in/hr
    minRate: 0.5,                    // in/hr
    maxImpervious: 3000, maxTotal: 5000, // sq ft
    maxSingleGarden: 300, maxWidth: 15,  // sq ft, ft
    maxSlope: 12                     // percent
  };

  function drainage(areas) {
    let total = 0, impervious = 0, effective = 0;
    for (const key of Object.keys(SURFACES)) {
      const area = Math.max(0, Number(areas[key]) || 0);
      total += area;
      if (SURFACES[key].impervious) impervious += area;
      effective += area * SURFACES[key].c;
    }
    return { total, impervious, effective };
  }

  /** Runoff in cubic feet from `effective` sq ft under `rain` inches. */
  function runoffVolume(effective, rain) {
    return effective * rain / 12;
  }

  /**
   * Garden area (sq ft) whose ponding space just holds the runoff plus the rain
   * that lands on the garden itself:  A * depth = effective * rain + A * rain.
   * Returns null when the rain alone would fill the garden.
   */
  function gardenArea(effective, rain, depth) {
    if (!(depth > rain)) return null;
    return effective * rain / (depth - rain);
  }

  /** The storm depth (inches) that exactly fills a garden of this size. */
  function rainCaptured(effective, area, depth) {
    return area > 0 ? area * depth / (effective + area) : 0;
  }

  /** What a storm does to a garden that starts empty; ignores soaking-in. */
  function storm(effective, area, depth, rain) {
    const inflow = (effective + area) * rain / 12;
    const held = Math.min(inflow, area * depth / 12);
    return { inflow, held, overflow: inflow - held, heldShare: inflow > 0 ? held / inflow : 1 };
  }

  /** Measured rates are capped at the 2 in/hr design maximum. */
  function designRate(soil, measured) {
    const m = Number(measured);
    return m > 0 ? Math.min(m, LIMITS.maxDesignRate) : SOILS[soil].rate;
  }

  function drainHours(depth, rate) {
    return depth / rate;
  }

  /** Slowest-matching soil class for a rate, so the factor is never optimistic. */
  function soilForRate(rate) {
    for (const key of ['sand', 'loamySand', 'loam', 'siltLoam']) {
      if (rate >= SOILS[key].rate) return key;
    }
    return 'clayLoam';
  }

  /** Published rules of thumb for the same site, in sq ft. */
  function crossChecks(d, depth, rate) {
    const row = depth < 6 ? 0 : depth < 8 ? 1 : 2;
    const f = SOILS[soilForRate(rate)].factors[row];
    return {
      osu: [d.impervious * 0.05, d.impervious * 0.10],
      wisconsin: [d.total * f[0], d.total * f[2]],
      wisconsin90: d.total * f[1]
    };
  }

  /** Garden twice as long as wide, never wider than 15 ft, split over 300 sq ft. */
  function layout(area) {
    const count = Math.max(1, Math.ceil(area / LIMITS.maxSingleGarden));
    const each = area / count;
    const width = Math.min(Math.sqrt(each / 2), LIMITS.maxWidth);
    return { count, each, width, length: width > 0 ? each / width : 0 };
  }

  /** Ponding depths suggested for a lawn slope, or null when it is too steep. */
  function depthForSlope(slope) {
    if (slope > LIMITS.maxSlope) return null;
    return slope < 5 ? [3, 5] : slope < 8 ? [6, 7] : [8, 8];
  }

  function calculate(input) {
    const d = drainage(input.areas);
    const rate = designRate(input.soil, input.measuredRate);
    const needed = gardenArea(d.effective, input.rain, input.depth);
    const space = Number(input.space) > 0 ? Number(input.space) : null;
    const area = space || needed || 0;
    const warnings = [];
    if (needed === null) warnings.push('rainTooDeep');
    if (rate < LIMITS.minRate) warnings.push('slowSoil');
    const hours = drainHours(input.depth, rate);
    if (hours > 48) warnings.push('drain48');
    else if (hours > 24) warnings.push('drain24');
    if (d.impervious > LIMITS.maxImpervious || d.total > LIMITS.maxTotal) warnings.push('bigSite');
    const slopeDepth = depthForSlope(input.slope);
    if (slopeDepth === null) warnings.push('tooSteep');
    else if (input.depth < slopeDepth[0] || input.depth > slopeDepth[1]) warnings.push('slopeDepth');
    return {
      drainage: d, rate, needed, space, area, hours, slopeDepth, warnings,
      runoff: runoffVolume(d.effective, input.rain),
      captured: rainCaptured(d.effective, area, input.depth),
      checks: crossChecks(d, input.depth, rate),
      layout: layout(area),
      storm: storm(d.effective, area, input.depth, input.storm)
    };
  }

  const api = {
    GALLONS_PER_CUBIC_FOOT, SURFACES, SOILS, STORMS, LIMITS,
    drainage, runoffVolume, gardenArea, rainCaptured, storm, designRate,
    drainHours, soilForRate, crossChecks, layout, depthForSlope, calculate
  };
  root.RainGarden = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
