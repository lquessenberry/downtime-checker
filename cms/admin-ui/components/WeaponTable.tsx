'use client';
import { countries, filterWeapons, sortWeapons } from '@/lib/catalog';
import type { Filter, SortKey } from '@/lib/catalog';
import { STATUS_LABELS } from '@/lib/types';
import type { Weapon, WeaponStatus } from '@/lib/types';
import { yieldLabel } from '@/lib/yield';

interface Props {
  weapons: Weapon[];
  edited: Set<number>;
  selected: number | null;
  onSelect: (id: number) => void;
  defaultKey: string;
  onDefault: (key: string) => void;
  filter: Filter;
  setFilter: (f: Filter) => void;
  sort: { key: SortKey; dir: 1 | -1 };
  setSort: (s: { key: SortKey; dir: 1 | -1 }) => void;
}

const COLS: Array<[SortKey, string]> = [['name', 'Weapon'], ['yield_kt', 'Yield'], ['burst', 'Burst'], ['year', 'Year'], ['country', 'Country'], ['status', 'Status']];

export default function WeaponTable(p: Props) {
  const rows = sortWeapons(filterWeapons(p.weapons, p.filter), p.sort.key, p.sort.dir);
  const cs = countries(p.weapons);
  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const n = rows[Math.min(rows.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)))];
    if (n) { p.onSelect(n.id); document.getElementById(`w-${n.id}`)?.focus(); }
  };
  return (
    <section className="card catalog" aria-labelledby="cat-h">
      <header className="card__head">
        <h2 id="cat-h" className="card__title">Weapon catalog</h2>
        <span className="card__meta" aria-live="polite">{rows.length} of {p.weapons.length}</span>
      </header>
      <div className="filters">
        <input type="search" placeholder="Search name, country, year…" aria-label="Search weapons" value={p.filter.q}
          onChange={(e) => p.setFilter({ ...p.filter, q: e.target.value })} className="input" data-testid="weapon-search" />
        <div className="seg" role="radiogroup" aria-label="Kind">
          {(['all', 'weapon', 'preset'] as const).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={p.filter.kind === k} className="seg__btn" onClick={() => p.setFilter({ ...p.filter, kind: k })}>
              {k === 'all' ? 'All' : k === 'weapon' ? 'Historic' : 'Hypothetical'}
            </button>
          ))}
        </div>
        <select aria-label="Status" className="input" value={p.filter.status} onChange={(e) => p.setFilter({ ...p.filter, status: e.target.value })}>
          <option value="">Any status</option>
          {(Object.keys(STATUS_LABELS) as WeaponStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
        <select aria-label="Country" className="input" value={p.filter.country} onChange={(e) => p.setFilter({ ...p.filter, country: e.target.value })}>
          <option value="">Any country</option>
          {cs.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="tablewrap">
        <table className="table" data-testid="weapon-table">
          <thead>
            <tr>
              <th scope="col" className="table__def"><span className="sr">Default</span>★</th>
              {COLS.map(([k, l]) => {
                const active = p.sort.key === k;
                return (
                  <th key={k} scope="col" aria-sort={active ? (p.sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
                    <button type="button" className="table__sort" onClick={() => p.setSort({ key: k, dir: active ? (p.sort.dir === 1 ? -1 : 1) : 1 })}>
                      {l}<span aria-hidden="true">{active ? (p.sort.dir === 1 ? ' ▲' : ' ▼') : ''}</span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((w, i) => (
              <tr key={w.id} aria-selected={p.selected === w.id} className={`${p.selected === w.id ? 'is-sel' : ''} ${w.published ? '' : 'is-off'}`}>
                <td className="table__def">
                  <input type="radio" name="default-weapon" aria-label={`Make ${w.name} the default weapon`} checked={p.defaultKey === w.key} onChange={() => p.onDefault(w.key)} />
                </td>
                <th scope="row">
                  <button type="button" id={`w-${w.id}`} className="table__name" onClick={() => p.onSelect(w.id)} onKeyDown={(e) => onKey(e, i)}>
                    {w.name}{p.edited.has(w.id) && <span className="dot" title="Unsaved change" aria-label="unsaved change" />}
                  </button>
                  {!w.published && <span className="tag tag--off">off</span>}
                </th>
                <td className="num">{yieldLabel(w.yield_kt) ?? '—'}</td>
                <td>{w.burst === 'air' ? 'Air' : 'Ground'}</td>
                <td className="num">{w.year ?? '—'}</td>
                <td>{w.country ?? '—'}</td>
                <td>{w.status ? <span className={`tag tag--${w.status}`}>{STATUS_LABELS[w.status]}</span> : '—'}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={7} className="empty">No weapons match.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
