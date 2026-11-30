import type { LabelRow, Settings, Weapon } from './types';

export const LABEL_MAX = 60;
export const JARGON = /osint/i;

export interface Problem { field: string; message: string }

export function validateSettings(s: Settings, labels: LabelRow[], weaponKeys: Set<string>): Problem[] {
  const p: Problem[] = [];
  if (!s.layer_label.trim()) p.push({ field: 'layer_label', message: 'Layer name is required.' });
  if (s.layer_label.length > LABEL_MAX) p.push({ field: 'layer_label', message: `Layer name: at most ${LABEL_MAX} characters.` });
  if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(s.pin_icon_key)) p.push({ field: 'pin_icon_key', message: 'Pin icon key: lowercase letters, numbers, dashes or underscores.' });
  if (!Number.isInteger(s.max_concurrent) || s.max_concurrent < 1 || s.max_concurrent > 10) p.push({ field: 'max_concurrent', message: 'Detonations at once: a whole number from 1 to 10.' });
  if (s.default_weapon && !weaponKeys.has(s.default_weapon)) p.push({ field: 'default_weapon', message: 'Default weapon is not in the catalog.' });
  for (const l of labels) {
    if (l.value.length > LABEL_MAX) p.push({ field: `labels.${l.key}`, message: `${l.title}: at most ${LABEL_MAX} characters.` });
    if (JARGON.test(l.value)) p.push({ field: `labels.${l.key}`, message: `${l.title}: use plain words, not intelligence-agency jargon.` });
  }
  return p;
}

export function validateWeapon(w: Pick<Weapon, 'yield_kt' | 'burst' | 'burst_height_m'>): Problem[] {
  const p: Problem[] = [];
  if (w.yield_kt === null || !(w.yield_kt > 0)) p.push({ field: 'yield_kt', message: 'Yield must be more than zero.' });
  else if (w.yield_kt > 100000) p.push({ field: 'yield_kt', message: 'Yield: at most 100 Mt.' });
  if (w.burst === 'air' && w.burst_height_m !== null && (w.burst_height_m < 0 || w.burst_height_m > 100000)) {
    p.push({ field: 'burst_height_m', message: 'Burst height: 0 to 100,000 m.' });
  }
  return p;
}
