# Rain garden calculator

[Open the calculator](https://sharkydamalarkey.github.io/rain-garden-calculator/) · [中文说明](README.zh-CN.md)

A rain garden is a shallow planted hollow that catches rain from a roof or driveway and lets it soak into the ground. This free web page estimates how big one should be.

> **This tool gives planning estimates, not engineering or drainage advice.** Test your soil, check local rules, and ask a qualified professional if water could reach a building, a slope, a septic system or a neighbor's property.

## What it does

- Works out garden area, runoff, drain time and a sample shape from your surfaces, rainfall, soil, slope and depth
- Shows how much rain a smaller space can hold
- Shows how much a 1, 2, 5 or 10-year storm would overflow, with rainfall for six Oklahoma cities (Norman, Oklahoma City, Tulsa, Lawton, Stillwater and Enid), or any depth you enter
- Compares the answer with two published sizing rules
- Warns about slow soil, long standing water, steep ground and oversized sites
- Lists checks to make before digging, a soil test, and plants suggested for Oklahoma
- Works in English and Chinese, in US and metric units

It has no accounts, tracking or outside libraries. Your numbers stay in your browser.

## Formulas

Lengths in the volume formulas are in feet and rain and depth are in inches, so 12 converts between them.

| Result | Formula |
|---|---|
| Effective area | sum of each surface area × its runoff coefficient |
| Runoff (cu ft) | effective area × rain ÷ 12 |
| Garden area (sq ft) | effective area × rain ÷ (ponding depth − rain) |
| Rain a garden can hold (in) | garden area × ponding depth ÷ (effective area + garden area) |
| Drain time (hours) | ponding depth ÷ soak-in rate |
| Storm overflow (cu ft) | (effective area + garden area) × storm ÷ 12 − garden area × ponding depth ÷ 12, never below 0 |

The garden area formula is a water balance. The space in the garden must hold the runoff plus the rain that falls on the garden itself:

    area × depth = effective area × rain + area × rain

[docs/hand-calculations.md](docs/hand-calculations.md) works through three cases by hand. The tests check the code against them and against the worked examples in the Oklahoma State and Wisconsin documents.

## Where the numbers come from

| Number | Value | Source |
|---|---|---|
| Runoff, roof | 0.95 | [TxDOT](https://www.txdot.gov/manuals/des/hyd/chapter-4--hydrology/section-12--rational-method/runoff-coefficients.html), top of range |
| Runoff, asphalt or concrete | 0.95 | TxDOT, top of range |
| Runoff, brick | 0.85 | TxDOT, top of range |
| Runoff, lawn on sandy / heavy soil, 2–7% slope | 0.15 / 0.22 | TxDOT, top of range |
| Runoff, gravel | 0.50 | [City of Fort Collins](https://www.fcgov.com/utilities/img/site_specific/uploads/COFC_Amendments_V_1_Chapter_5_Runoff.pdf), Table RO-11 |
| Soak-in rates by soil, and the 2 in/hr cap | 0.15 to 2.0 in/hr | [Wisconsin DNR 1009](https://dnr.wisconsin.gov/sites/default/files/topic/Stormwater/1009RainGarden.pdf), Table 2 |
| Comparison sizing factors | 0.03 to 0.44 | Wisconsin DNR 1009, Table 2 |
| Site limits: 3,000 sq ft hard surface, 5,000 sq ft total, 8 in depth | | Wisconsin DNR 1009 |
| Comparison rule: 5–10% of hard surfaces | | [Oklahoma State HLA-6454](https://extension.okstate.edu/fact-sheets/sustainable-landscapes-designing-a-rain-garden-for-residential-property.html) |
| Minimum soak-in rate 0.5 in/hr, building and well distances, soil test, plants | | Oklahoma State HLA-6454 |
| Depth by slope, 12% slope limit, 300 sq ft and 15 ft wide limits | | [University of Wisconsin Extension manual](https://dlc.cce.cornell.edu/pluginfile.php/377370/mod_resource/content/1/Rain%20Gardens%20How-To%20Manual%20for%20Homewners%20-%20University%20of%20Wisconsin%20Extension.pdf) |
| 24-hour storm depths | | [NOAA Atlas 14, Volume 8, Version 2](https://hdsc.nws.noaa.gov/pfds/), partial-duration series, read 31 December 2026 |

The slope guide in the manual leaves small gaps between its ranges. This tool uses under 5%, 5% to under 8%, and 8% to 12%. The 24 and 48-hour drain warnings follow Oklahoma State's note that plants should tolerate wet roots for that long.

## Limits

- Water soaking in during the storm is ignored, so answers run large on fast-draining soil.
- Garden sides are treated as vertical. Sloped sides hold less water, so measure the area partway up the side and leave some margin.
- The runoff coefficients were made for estimating peak flow. Using them for the volume of one storm is a common simplification.
- Soil type gives only a rough soak-in rate. A test in the actual spot is better.
- The Wisconsin factors were developed for Wisconsin rainfall.
- The garden is assumed to start empty. Back-to-back storms will overflow sooner.
- It does not design overflows, underdrains, berms or soil mixes, and it does not check local rules.
- The Chinese text has not yet been reviewed by a second fluent reader. Corrections are welcome.

## Run it or change it

Download the files and open `index.html`. There is nothing to install.

To run the tests, use Node.js 20 or later:

    npm test

| File | Contents |
|---|---|
| `js/calc.js` | All the maths, with no page code |
| `js/app.js` | Connects the form, results and drawing |
| `js/i18n.js` | Chinese text, changing text and the plant list |
| `tests/calc.test.js` | Tests |

## Ideas for later

- Storm depths for places outside Oklahoma
- Plant lists for other regions
- Sloped sides in the volume calculation
- More languages

Bug reports and suggestions are welcome as GitHub issues. For a changed number, please include a source.

## License

[MIT](LICENSE)
