'use client';
import { useEffect, useId, useState } from 'react';
import { bestUnit, ktToSlider, parseYield, SLIDER_STEPS, sliderToKt, UNIT_FACTOR, yieldLabel } from '@/lib/yield';
import type { YieldUnit } from '@/lib/yield';

const TICKS: Array<[number, string]> = [[0.001, '1 t'], [1, '1 kt'], [1000, '1 Mt'], [100000, '100 Mt']];

export default function YieldControl({ kt, onChange, label }: { kt: number | null; onChange: (kt: number) => void; label: string }) {
  const id = useId();
  const unit: YieldUnit = kt ? bestUnit(kt) : 'kt';
  const [text, setText] = useState(kt ? String(+(kt / UNIT_FACTOR[unit]).toPrecision(4)) : '');
  const [bad, setBad] = useState(false);
  useEffect(() => { if (kt) { setText(String(+(kt / UNIT_FACTOR[bestUnit(kt)]).toPrecision(4))); setBad(false); } }, [kt]);
  return (
    <div className="field yield">
      <label htmlFor={`${id}-r`} className="field__label">{label}</label>
      <div className="yield__row">
        <input id={`${id}-r`} type="range" min={0} max={SLIDER_STEPS} step={1} value={ktToSlider(kt)}
          aria-valuetext={yieldLabel(kt) ?? 'none'} onChange={(e) => onChange(sliderToKt(+e.target.value))} className="yield__range" data-testid="yield-slider" />
        <div className="yield__box">
          <input aria-label={`${label} value`} inputMode="decimal" value={text} aria-invalid={bad}
            onChange={(e) => setText(e.target.value)}
            onBlur={() => { const v = parseYield(text, unit); if (v) onChange(v); else setBad(true); }}
            onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
            className="yield__num" data-testid="yield-input" />
          <span className="yield__unit">{unit}</span>
        </div>
      </div>
      <div className="yield__ticks" aria-hidden="true">
        {TICKS.map(([v, l]) => <span key={l} style={{ left: `${(ktToSlider(v) / SLIDER_STEPS) * 100}%` }}>{l}</span>)}
      </div>
      {bad && <p className="field__error" role="alert">Type a yield such as 15, 15 kt, 500 t or 1.2 Mt.</p>}
    </div>
  );
}
