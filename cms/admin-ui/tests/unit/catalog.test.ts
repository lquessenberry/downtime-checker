import { describe, expect, it } from 'vitest';
import { filterWeapons, sortWeapons } from '@/lib/catalog';
import { groupScale, layoutRings, thresholdLabel } from '@/lib/rings';
import { validateSettings, validateWeapon } from '@/lib/validate';
import type { Settings, Weapon, Zone } from '@/lib/types';

const w = (o: Partial<Weapon>): Weapon => ({ id: 1, kind: 'weapon', key: 'k', name: 'n', yield_kt: 1, yield_label: null, burst: 'air', burst_height_m: null, year: null, country: null, status: null, published: true, weight: null, changed: 0, edit_url: '', ...o });
const list = [
  w({ id: 1, key: 'little-boy', name: 'Little Boy', yield_kt: 15, year: 1945, country: 'United States', status: 'retired' }),
  w({ id: 2, key: 'tsar', name: 'Tsar Bomba', yield_kt: 50000, year: 1961, country: 'Soviet Union', status: 'test_only' }),
  w({ id: 3, kind: 'preset', key: 'h-1mt', name: '1 Mt', yield_kt: 1000, status: 'hypothetical' }),
];

describe('catalog filter/sort', () => {
  it('searches name, country and year', () => {
    expect(filterWeapons(list, { q: 'soviet', kind: 'all', status: '', country: '' }).map((x) => x.id)).toEqual([2]);
    expect(filterWeapons(list, { q: '1945', kind: 'all', status: '', country: '' }).map((x) => x.id)).toEqual([1]);
    expect(filterWeapons(list, { q: '', kind: 'preset', status: '', country: '' }).map((x) => x.id)).toEqual([3]);
  });
  it('sorts by yield both ways, nulls last ascending', () => {
    expect(sortWeapons(list, 'yield_kt', 1).map((x) => x.id)).toEqual([1, 3, 2]);
    expect(sortWeapons(list, 'yield_kt', -1).map((x) => x.id)).toEqual([2, 3, 1]);
    expect(sortWeapons(list, 'year', 1).map((x) => x.id)).toEqual([1, 2, 3]);
  });
});

const z = (o: Partial<Zone>): Zone => ({ id: 1, key: 'a', name: 'A', effect: '', threshold: null, unit: 'none', color: null, killed_pct: null, injured_pct: null, active: true, weight: 0, edit_url: '', ...o });

describe('schematic rings (display only)', () => {
  it('keeps catalog order, skips inactive, grows with yield', () => {
    const zs = [z({ key: 'fire' }), z({ key: 'off', active: false }), z({ key: 'psi12', threshold: 12, unit: 'psi' }), z({ key: 'burn', threshold: 8, unit: 'cal_cm2' })];
    const r = layoutRings(zs, 15, 100);
    expect(r.map((x) => x.key)).toEqual(['fire', 'psi12', 'burn']);
    expect(r[0].r).toBeLessThan(r[2].r);
    expect(groupScale(50000)).toBeGreaterThan(groupScale(15));
    expect(thresholdLabel({ threshold: 8, unit: 'cal_cm2' })).toBe('8 cal/cm²');
    expect(thresholdLabel({ threshold: null, unit: 'none' })).toBe('');
  });
});

describe('validation', () => {
  const s: Settings = { layer_label: 'Nuke Simulator', theme: 'wopr', default_weapon: 'little-boy', default_burst: 'air', show_mushroom_pin: true, pin_icon_key: 'mushroom-cloud', show_radius_rings: true, max_concurrent: 3, start_at_user_location: true, pin_historic_places: true, disclaimer: '' };
  const keys = new Set(['little-boy']);
  it('passes good settings', () => expect(validateSettings(s, [], keys)).toEqual([]));
  it('flags bad values and jargon', () => {
    const p = validateSettings({ ...s, layer_label: '', pin_icon_key: 'Bad Key', max_concurrent: 11, default_weapon: 'nope' }, [{ key: 'x', title: 'X', help: '', value: 'OSINT feed' }], keys);
    expect(p.map((x) => x.field).sort()).toEqual(['default_weapon', 'labels.x', 'layer_label', 'max_concurrent', 'pin_icon_key']);
  });
  it('validates weapon yield', () => {
    expect(validateWeapon({ yield_kt: 0, burst: 'air', burst_height_m: null })).toHaveLength(1);
    expect(validateWeapon({ yield_kt: 15, burst: 'air', burst_height_m: 580 })).toHaveLength(0);
  });
});
