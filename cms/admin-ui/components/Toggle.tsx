'use client';
import { useId } from 'react';

export default function Toggle({ checked, onChange, label, help, testid }: { checked: boolean; onChange: (v: boolean) => void; label: string; help?: string; testid?: string }) {
  const id = useId();
  return (
    <div className="toggle">
      <button type="button" role="switch" id={id} aria-checked={checked} onClick={() => onChange(!checked)} className="toggle__sw" data-testid={testid}>
        <span className="toggle__knob" />
      </button>
      <label htmlFor={id} className="toggle__text">
        <span className="toggle__label">{label}</span>
        {help && <span className="toggle__help">{help}</span>}
      </label>
    </div>
  );
}
