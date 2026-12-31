# Hand calculations

Three cases worked on paper, step by step. `tests/calc.test.js` checks that the code gives the same answers.

Formula: garden area = effective area × rain ÷ (ponding depth − rain), with rain and depth both in inches.

## 1. Roof only

1,000 sq ft of roof, 1 inch of rain, 6 inches of ponding, loam at 0.5 in/hr.

- Effective area: 1,000 × 0.95 = 950 sq ft
- Runoff: 950 × 1 ÷ 12 = 79.17 cu ft, and 79.17 × 7.4805 = 592.2 gallons
- Garden area: 950 × 1 ÷ (6 − 1) = **190 sq ft**
- Check: the garden holds 190 × 6 ÷ 12 = 95 cu ft. Runoff of 79.17 plus rain on the garden of 190 × 1 ÷ 12 = 15.83 is also 95 cu ft.
- Shape, twice as long as wide: width √(190 ÷ 2) = 9.75 ft, length 19.49 ft
- Drain time: 6 ÷ 0.5 = 12 hours

## 2. Mixed surfaces on slow soil

600 sq ft roof, 400 sq ft paving, 1,000 sq ft lawn on heavy soil, 1.5 inches of rain, 8 inches of ponding, clay loam at 0.15 in/hr.

- Effective area: 600 × 0.95 + 400 × 0.95 + 1,000 × 0.22 = 570 + 380 + 220 = 1,170 sq ft
- Runoff: 1,170 × 1.5 ÷ 12 = 146.25 cu ft
- Garden area: 1,170 × 1.5 ÷ (8 − 1.5) = 1,755 ÷ 6.5 = **270 sq ft**
- Drain time: 8 ÷ 0.15 = 53.3 hours, so the calculator must warn about slow soil and a drain time over 48 hours

## 3. Small garden, big storm

The site from case 1 with room for only 100 sq ft, in a 3.30 inch storm.

- Rain that just fills it: 100 × 6 ÷ (950 + 100) = 600 ÷ 1,050 = **0.571 in**
- Water arriving: (950 + 100) × 3.30 ÷ 12 = 288.75 cu ft
- Water held: 100 × 6 ÷ 12 = 50 cu ft, which is 17.3%
- Overflow: 288.75 − 50 = **238.75 cu ft**

## Published examples

- Wisconsin DNR 1009, Example 1: 5,000 sq ft × 0.06 = 300 sq ft. The code gives 300.
- Oklahoma State HLA-6454: 3,000 sq ft × 10% = 300 sq ft. The code gives 300.
