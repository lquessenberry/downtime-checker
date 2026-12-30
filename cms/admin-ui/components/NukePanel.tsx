'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { diffPayload, loadPanel, postToHost, savePanel, SaveError } from '@/lib/api';
import type { Filter, SortKey } from '@/lib/catalog';
import type { Burst, LabelRow, PanelData, Settings, Weapon } from '@/lib/types';
import { STATUS_LABELS } from '@/lib/types';
import { LABEL_MAX, validateSettings, validateWeapon } from '@/lib/validate';
import RingPreview from './RingPreview';
import Toggle from './Toggle';
import WeaponTable from './WeaponTable';
import YieldControl from './YieldControl';

type WeaponEdit = Partial<Pick<Weapon, 'yield_kt' | 'burst' | 'burst_height_m'>>;

export default function NukePanel() {
  const [data, setData] = useState<PanelData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [labels, setLabels] = useState<LabelRow[]>([]);
  const [edits, setEdits] = useState<Record<number, WeaponEdit>>({});
  const [selected, setSelected] = useState<number | null>(null);
  const [filter, setFilter] = useState<Filter>({ q: '', kind: 'all', status: '', country: '' });
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'yield_kt', dir: 1 });
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [serverProblems, setServerProblems] = useState<Array<{ field: string; message: string }>>([]);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadPanel().then((d) => {
      setData(d);
      setSettings(d.settings);
      setLabels(d.labels);
      const def = d.weapons.find((w) => w.key === d.settings.default_weapon) ?? d.weapons[0];
      setSelected(def?.id ?? null);
    }).catch((e: Error) => setError(e.message));
  }, []);

  // Ctrl/Cmd+S saves.
  const saveRef = useRef<() => void>(() => {});
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveRef.current(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Keep the Drupal host frame as tall as the panel.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => postToHost({ type: 'gs-admin-ui:height', panel: 'nuke', height: document.documentElement.scrollHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [data]);

  const weapons = useMemo<Weapon[]>(() => (data?.weapons ?? []).map((w) => ({ ...w, ...(edits[w.id] ?? {}) })), [data, edits]);
  const sel = weapons.find((w) => w.id === selected) ?? null;
  const editW = useCallback((id: number, patch: WeaponEdit) => setEdits((e) => ({ ...e, [id]: { ...(e[id] ?? {}), ...patch } })), []);

  const dirtySettings = !!(data && settings) && JSON.stringify(settings) !== JSON.stringify(data.settings);
  const dirtyLabels = !!data && JSON.stringify(labels) !== JSON.stringify(data.labels);
  const editedIds = new Set(Object.keys(edits).map(Number).filter((id) => {
    const o = data?.weapons.find((w) => w.id === id);
    const e = edits[id];
    return !!o && Object.entries(e).some(([k, v]) => (o as unknown as Record<string, unknown>)[k] !== v);
  }));
  const dirty = dirtySettings || dirtyLabels || editedIds.size > 0;
  const problems = settings ? [...validateSettings(settings, labels, new Set(weapons.map((w) => w.key))), ...(sel ? validateWeapon(sel) : [])] : [];

  // Live values for the WOR-33 app preview (relayed by the host page).
  useEffect(() => {
    if (!settings) return;
    const t = setTimeout(() => postToHost({
      type: 'gs-admin-ui:values', panel: 'nuke',
      values: { ...settings, labels: Object.fromEntries(labels.map((l) => [l.key, l.value])), weapon: sel ? { key: sel.key, yield_kt: sel.yield_kt, burst: sel.burst, burst_height_m: sel.burst_height_m } : null },
    }), 300);
    return () => clearTimeout(t);
  }, [settings, labels, sel]);

  if (error) return <div className="wrap"><div className="alert alert--err" role="alert">{error}</div></div>;
  if (!data || !settings) return <div className="wrap"><p className="loading" aria-live="polite">Loading the Nuke Simulator catalog…</p></div>;

  const save = async () => {
    const base = data;
    const body = diffPayload(base, settings, labels, weapons, note.trim());
    // Optimistic: the drafts become the baseline at once; put it back on failure.
    setData({ ...base, settings, labels, weapons });
    setEdits({});
    setSaving(true); setFlash(null); setServerProblems([]);
    try {
      const r = await savePanel(body);
      setData(r); setSettings(r.settings); setLabels(r.labels); setNote('');
      const n = r.saved.weapons.length;
      const t = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      setFlash({ kind: 'ok', text: `Saved at ${t}${n ? ` · ${n} weapon revision${n > 1 ? 's' : ''}` : ''} · public export rebuilds in about ${r.export?.due_in ?? 30} s` });
      postToHost({ type: 'gs-admin-ui:saved', panel: 'nuke' });
    }
    catch (e) {
      setData(base);
      // Keep the editor's values: re-apply weapon edits over the old baseline.
      const back: Record<number, WeaponEdit> = {};
      for (const w of body.weapons ?? []) { const { id, ...rest } = w; back[id] = rest as WeaponEdit; }
      setEdits(back);
      setFlash({ kind: 'err', text: (e as Error).message });
      if (e instanceof SaveError) setServerProblems(e.problems);
    }
    finally { setSaving(false); }
  };

  saveRef.current = () => { if (dirty && !problems.length && !saving) void save(); };
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setSettings({ ...settings, [k]: v });
  const L = Object.fromEntries(labels.map((l) => [l.key, l.value]));

  return (
    <div ref={rootRef} className={`wrap theme-${settings.theme}`} data-testid="nuke-panel">
      <header className="top">
        <div>
          <p className="top__kicker">Global Status · CMS</p>
          <h1 className="title">{settings.layer_label || 'Nuke Simulator'} <span className="title__sub">control panel</span></h1>
        </div>
        <div className="top__right">
          <span className="defcon" aria-label="DEFCON badge preview">{L.defcon || 'DEFCON'} <b>3</b></span>
          <span className={`status ${dirty ? 'status--dirty' : 'status--ok'}`} role="status" data-testid="panel-status">{saving ? 'Saving…' : dirty ? 'Unsaved changes' : 'All changes saved'}</span>
        </div>
      </header>

      <div className="grid">
        <WeaponTable weapons={weapons} edited={editedIds} selected={selected} onSelect={setSelected}
          defaultKey={settings.default_weapon} onDefault={(k) => set('default_weapon', k)}
          filter={filter} setFilter={setFilter} sort={sort} setSort={setSort} />

        <section className="card inspector" aria-labelledby="ins-h">
          {sel ? (
            <>
              <header className="card__head">
                <h2 id="ins-h" className="card__title">{sel.name}</h2>
                <a className="link" href={sel.edit_url} target="_top">Full edit form ↗</a>
              </header>
              <p className="meta">
                {sel.kind === 'preset' ? 'Hypothetical preset' : [sel.country, sel.year, sel.status && STATUS_LABELS[sel.status]].filter(Boolean).join(' · ')}
                {settings.default_weapon === sel.key && <span className="tag tag--def">default</span>}
              </p>
              <YieldControl kt={sel.yield_kt} label={L.yield || 'Yield'} onChange={(kt) => editW(sel.id, { yield_kt: kt })} />
              <div className="field">
                <span className="field__label" id="burst-l">{L.burst_type || 'Burst type'}</span>
                <div className="seg" role="radiogroup" aria-labelledby="burst-l" data-testid="burst-toggle">
                  {(['air', 'surface'] as Burst[]).map((b) => (
                    <button key={b} type="button" role="radio" aria-checked={sel.burst === b} className="seg__btn" onClick={() => editW(sel.id, { burst: b })}>
                      {b === 'air' ? (L.airburst || 'Airburst') : (L.surface || 'Ground burst')}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <label className="field__label" htmlFor="bh">{L.burst_height || 'Burst height (m)'}</label>
                <input id="bh" type="number" min={0} max={100000} step={10} className="input input--num" disabled={sel.burst !== 'air'}
                  value={sel.burst_height_m ?? ''} placeholder={sel.burst === 'air' ? 'app default' : 'ground'}
                  onChange={(e) => editW(sel.id, { burst_height_m: e.target.value === '' ? null : +e.target.value })} />
              </div>
              <RingPreview zones={data.zones} kt={sel.yield_kt} burst={sel.burst} heightM={sel.burst_height_m}
                showLabels={settings.show_radius_rings} showPin={settings.show_mushroom_pin} name={sel.name} />
              <ul className="legend">
                {data.zones.filter((z) => z.active).map((z) => (
                  <li key={z.key}>
                    <span className="legend__sw" style={{ background: z.color ?? '#888' }} />
                    <span className="legend__name">{z.name}</span>
                    <span className="legend__pct">{z.killed_pct !== null ? `${z.killed_pct}% killed` : ''}{z.injured_pct !== null ? ` · ${z.injured_pct}% injured` : ''}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : <p>Select a weapon.</p>}
        </section>
      </div>

      <section className="card" aria-labelledby="set-h">
        <header className="card__head"><h2 id="set-h" className="card__title">Simulator settings</h2></header>
        <div className="settings">
          <div className="field">
            <label className="field__label" htmlFor="ln">Layer name</label>
            <input id="ln" className="input" maxLength={LABEL_MAX} value={settings.layer_label} onChange={(e) => set('layer_label', e.target.value)} />
          </div>
          <div className="field">
            <span className="field__label" id="look-l">Look</span>
            <div className="seg" role="radiogroup" aria-labelledby="look-l">
              {(['wopr', 'plain'] as const).map((t) => (
                <button key={t} type="button" role="radio" aria-checked={settings.theme === t} className="seg__btn" onClick={() => set('theme', t)}>{t === 'wopr' ? 'WOPR / DEFCON' : 'Plain'}</button>
              ))}
            </div>
          </div>
          <div className="field">
            <span className="field__label" id="db-l">Default burst</span>
            <div className="seg" role="radiogroup" aria-labelledby="db-l">
              {(['air', 'surface'] as Burst[]).map((b) => (
                <button key={b} type="button" role="radio" aria-checked={settings.default_burst === b} className="seg__btn" onClick={() => set('default_burst', b)}>{b === 'air' ? 'Airburst' : 'Ground burst'}</button>
              ))}
            </div>
          </div>
          <div className="field">
            <label className="field__label" htmlFor="mc">Detonations on the map at once</label>
            <div className="stepper">
              <button type="button" aria-label="Fewer" onClick={() => set('max_concurrent', Math.max(1, settings.max_concurrent - 1))}>−</button>
              <input id="mc" type="number" min={1} max={10} className="input input--num" value={settings.max_concurrent} onChange={(e) => set('max_concurrent', Math.round(+e.target.value))} />
              <button type="button" aria-label="More" onClick={() => set('max_concurrent', Math.min(10, settings.max_concurrent + 1))}>+</button>
            </div>
          </div>
          <div className="field">
            <label className="field__label" htmlFor="pik">Pin icon key</label>
            <input id="pik" className="input" value={settings.pin_icon_key} onChange={(e) => set('pin_icon_key', e.target.value)} />
          </div>
        </div>
        <div className="toggles">
          <Toggle label="Mushroom-cloud pin at ground zero" checked={settings.show_mushroom_pin} onChange={(v) => set('show_mushroom_pin', v)} testid="t-pin" />
          <Toggle label="Label each ring with its radius" checked={settings.show_radius_rings} onChange={(v) => set('show_radius_rings', v)} />
          <Toggle label="Start at the visitor's location" help="Approximate, until they click the map." checked={settings.start_at_user_location} onChange={(v) => set('start_at_user_location', v)} />
          <Toggle label="Pin historic places while open" help="Test sites and history pins for the chosen weapon." checked={settings.pin_historic_places} onChange={(v) => set('pin_historic_places', v)} />
        </div>
      </section>

      <section className="card" aria-labelledby="lab-h">
        <header className="card__head"><h2 id="lab-h" className="card__title">Panel labels</h2><span className="card__meta">Short enough for a phone · max {LABEL_MAX}</span></header>
        <div className="labels">
          {labels.map((l, i) => (
            <div key={l.key} className="field">
              <label className="field__label" htmlFor={`lb-${l.key}`}>{l.title}</label>
              <div className="counted">
                <input id={`lb-${l.key}`} className="input" maxLength={LABEL_MAX} value={l.value} aria-describedby={`lbh-${l.key}`}
                  onChange={(e) => setLabels(labels.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
                <span className={`counted__n ${l.value.length > LABEL_MAX - 10 ? 'is-near' : ''}`} aria-hidden="true">{l.value.length}</span>
              </div>
              <p className="field__help" id={`lbh-${l.key}`}>{l.help}</p>
            </div>
          ))}
        </div>
        <div className="field">
          <label className="field__label" htmlFor="disc">Disclaimer</label>
          <textarea id="disc" rows={3} className="input" value={settings.disclaimer} onChange={(e) => set('disclaimer', e.target.value)} />
        </div>
      </section>

      <footer className="savebar" aria-label="Save">
        {[...problems, ...serverProblems].length > 0 && <ul className="problems" role="alert">{[...problems, ...serverProblems].map((p) => <li key={p.field + p.message}>{p.message}</li>)}</ul>}
        {flash && <p className={`flash flash--${flash.kind}`} role={flash.kind === 'err' ? 'alert' : 'status'} data-testid="save-flash">{flash.text}</p>}
        <input className="input savebar__note" placeholder="Revision note (what changed and why)" aria-label="Revision note" value={note} onChange={(e) => setNote(e.target.value)} />
        <button type="button" className="btn btn--ghost" disabled={!dirty || saving} onClick={() => { setSettings(data.settings); setLabels(data.labels); setEdits({}); setServerProblems([]); }}>Discard</button>
        <button type="button" className="btn btn--go" disabled={!dirty || problems.length > 0 || saving} data-testid="save" onClick={save}>{saving ? 'Saving…' : 'Save changes'}</button>
        <a className="link" href={data.links.classic} target="_top">Classic form</a>
      </footer>
    </div>
  );
}
