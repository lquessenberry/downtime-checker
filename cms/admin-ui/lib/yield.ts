// Yield helpers. Display and input only: no blast maths here.

/** Slider range: 1 tonne (0.001 kt) to 100 Mt (100,000 kt), log scale. */
export const MIN_LOG = -3;
export const MAX_LOG = 5;
export const SLIDER_STEPS = 1000;

/** Same output as AppDataExport::yieldLabel() in PHP: "20 t", "15 kt", "1.2 Mt". */
export function yieldLabel(kt: number | null | undefined): string | null {
  if (kt === null || kt === undefined || !Number.isFinite(kt)) return null;
  const fmt = (v: number): string => {
    const s = v.toFixed(v < 10 ? 2 : 1);
    const [i, d] = s.split('.');
    const grouped = i.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    const trimmed = d ? `${grouped}.${d}`.replace(/0+$/, '').replace(/\.$/, '') : grouped;
    return trimmed;
  };
  if (kt < 1) return `${fmt(kt * 1000)} t`;
  if (kt < 1000) return `${fmt(kt)} kt`;
  return `${fmt(kt / 1000)} Mt`;
}

/** Round to three significant figures so the slider lands on tidy numbers
 * while every slider step (about 1.9 %) still moves the value. */
export function tidy(kt: number): number {
  if (kt <= 0) return 0;
  return Number(kt.toPrecision(3));
}

export function clampKt(kt: number): number {
  return Math.min(Math.pow(10, MAX_LOG), Math.max(Math.pow(10, MIN_LOG), kt));
}

/** kt -> slider position 0..SLIDER_STEPS. */
export function ktToSlider(kt: number | null): number {
  if (!kt || kt <= 0) return 0;
  const l = Math.log10(clampKt(kt));
  return Math.round(((l - MIN_LOG) / (MAX_LOG - MIN_LOG)) * SLIDER_STEPS);
}

/** slider position -> kt (tidied). */
export function sliderToKt(pos: number): number {
  const p = Math.min(SLIDER_STEPS, Math.max(0, pos));
  const kt = Math.pow(10, MIN_LOG + (p / SLIDER_STEPS) * (MAX_LOG - MIN_LOG));
  return tidy(kt);
}

export type YieldUnit = 't' | 'kt' | 'Mt';
export const UNIT_FACTOR: Record<YieldUnit, number> = { t: 0.001, kt: 1, Mt: 1000 };

export function bestUnit(kt: number): YieldUnit {
  if (kt < 1) return 't';
  if (kt < 1000) return 'kt';
  return 'Mt';
}

/** Parse "15", "15 kt", "1.2Mt", "500 t" into kt. Returns null when invalid. */
export function parseYield(input: string, fallbackUnit: YieldUnit = 'kt'): number | null {
  const m = /^\s*([0-9]+(?:[.,][0-9]+)?)\s*(t|kt|mt)?\s*$/i.exec(input.replace(/,(?=\d{3}\b)/g, ''));
  if (!m) return null;
  const v = parseFloat(m[1].replace(',', '.'));
  if (!Number.isFinite(v) || v <= 0) return null;
  const u = (m[2] ? (m[2].toLowerCase() === 'mt' ? 'Mt' : m[2].toLowerCase()) : fallbackUnit) as YieldUnit;
  return v * UNIT_FACTOR[u];
}
