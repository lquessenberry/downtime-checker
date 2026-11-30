import type { Weapon } from './types';

export type SortKey = 'name' | 'yield_kt' | 'year' | 'country' | 'status' | 'burst';
export interface Filter { q: string; kind: 'all' | 'weapon' | 'preset'; status: string; country: string }

export function filterWeapons(list: Weapon[], f: Filter): Weapon[] {
  const q = f.q.trim().toLowerCase();
  return list.filter((w) =>
    (f.kind === 'all' || w.kind === f.kind)
    && (!f.status || w.status === f.status)
    && (!f.country || w.country === f.country)
    && (!q || w.name.toLowerCase().includes(q) || w.key.toLowerCase().includes(q) || (w.country ?? '').toLowerCase().includes(q) || String(w.year ?? '').includes(q)),
  );
}

export function sortWeapons(list: Weapon[], key: SortKey, dir: 1 | -1): Weapon[] {
  const val = (w: Weapon): string | number => {
    const v = w[key];
    if (v === null || v === undefined) return dir === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
    return typeof v === 'string' ? v.toLowerCase() : v;
  };
  return [...list].sort((a, b) => {
    const x = val(a), y = val(b);
    if (x < y) return -dir;
    if (x > y) return dir;
    return a.name.localeCompare(b.name);
  });
}

export function countries(list: Weapon[]): string[] {
  return [...new Set(list.map((w) => w.country).filter((c): c is string => !!c))].sort((a, b) => a.localeCompare(b));
}
