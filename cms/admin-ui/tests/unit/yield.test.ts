import { describe, expect, it } from 'vitest';
import { ktToSlider, parseYield, sliderToKt, SLIDER_STEPS, yieldLabel } from '@/lib/yield';

describe('yieldLabel matches AppDataExport::yieldLabel', () => {
  it.each([[0.02, '20 t'], [15, '15 kt'], [21, '21 kt'], [1200, '1.2 Mt'], [50000, '50 Mt'], [0.5, '500 t'], [1.25, '1.25 kt'], [null, null]])('%s -> %s', (kt, want) => {
    expect(yieldLabel(kt as number | null)).toBe(want);
  });
});

describe('log slider', () => {
  it('maps the ends', () => {
    expect(ktToSlider(0.001)).toBe(0);
    expect(ktToSlider(100000)).toBe(SLIDER_STEPS);
    expect(sliderToKt(0)).toBeCloseTo(0.001);
    expect(sliderToKt(SLIDER_STEPS)).toBe(100000);
  });
  it('round-trips to two significant figures', () => {
    for (const kt of [0.02, 1, 15, 21, 500, 1200, 50000]) {
      const back = sliderToKt(ktToSlider(kt));
      expect(Math.abs(back - kt) / kt).toBeLessThan(0.012);
    }
  });
  it('every arrow-key step from a catalog yield moves the value', () => {
    for (const kt of [0.02, 1, 15, 21, 500, 1200, 50000]) {
      const p = ktToSlider(kt);
      if (p < SLIDER_STEPS) expect(sliderToKt(p + 1)).toBeGreaterThan(kt);
      if (p > 0) expect(sliderToKt(p - 1)).toBeLessThan(kt);
    }
  });
  it('is monotonic', () => {
    let prev = 0;
    for (let p = 0; p <= SLIDER_STEPS; p += 7) { const v = sliderToKt(p); expect(v).toBeGreaterThanOrEqual(prev); prev = v; }
  });
});

describe('parseYield', () => {
  it.each([['15', 15], ['15 kt', 15], ['1.2 Mt', 1200], ['1.2mt', 1200], ['500 t', 0.5], ['1,000 kt', 1000]])('%s', (s, want) => {
    expect(parseYield(s)).toBeCloseTo(want as number);
  });
  it.each(['', 'abc', '-5', '0', '5 gt'])('rejects %s', (s) => expect(parseYield(s)).toBeNull());
});
