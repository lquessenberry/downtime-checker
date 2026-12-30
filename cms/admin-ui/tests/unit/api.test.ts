import { describe, expect, it, vi } from 'vitest';
import { diffPayload, savePanel, SaveError } from '@/lib/api';
import type { PanelData } from '@/lib/types';

const base: PanelData = {
  schema_version: 1,
  settings: { layer_label: 'Nuke Simulator', theme: 'wopr', default_weapon: 'a', default_burst: 'air', show_mushroom_pin: true, pin_icon_key: 'mushroom-cloud', show_radius_rings: true, max_concurrent: 3, start_at_user_location: true, pin_historic_places: true, disclaimer: '' },
  labels: [{ key: 'detonate', title: 'Detonate', help: '', value: 'Detonate' }, { key: 'clear', title: 'Clear', help: '', value: 'Clear' }],
  weapons: [{ id: 7, kind: 'weapon', key: 'a', name: 'A', yield_kt: 15, yield_label: '15 kt', burst: 'air', burst_height_m: 580, year: 1945, country: 'US', status: 'retired', published: true, weight: 0, changed: 0, edit_url: '/node/7/edit' }],
  zones: [],
  links: { classic: '', simulators: '', app_data: '' },
};

describe('diffPayload', () => {
  it('sends only what changed', () => {
    const p = diffPayload(base, { ...base.settings, max_concurrent: 4 }, [{ ...base.labels[0], value: 'LAUNCH' }, base.labels[1]], [{ ...base.weapons[0], yield_kt: 137 }], 'test');
    expect(p).toEqual({ note: 'test', settings: { max_concurrent: 4 }, labels: { detonate: 'LAUNCH' }, weapons: [{ id: 7, yield_kt: 137 }] });
  });
  it('is empty when nothing changed', () => {
    expect(diffPayload(base, base.settings, base.labels, base.weapons, '')).toEqual({ note: '' });
  });
});

const res = (status: number, body: unknown, text = false) => new Response(text ? String(body) : JSON.stringify(body), { status });

describe('savePanel', () => {
  it('sends the CSRF header and JSON body', async () => {
    const f = vi.fn()
      .mockResolvedValueOnce(res(200, 'tok-1', true))
      .mockResolvedValueOnce(res(200, { ...base, saved: { settings: true, labels: false, weapons: [] }, note: 'n' }));
    const r = await savePanel({ note: 'n', settings: { max_concurrent: 4 } }, f as unknown as typeof fetch);
    expect(r.saved.settings).toBe(true);
    const [url, init] = f.mock.calls[1];
    expect(url).toBe('/admin/gs/api/nuke-panel');
    expect(init.method).toBe('POST');
    expect(init.headers['X-CSRF-Token']).toBe('tok-1');
    expect(JSON.parse(init.body)).toEqual({ note: 'n', settings: { max_concurrent: 4 } });
  });
  it('surfaces server validation errors', async () => {
    const f = vi.fn()
      .mockResolvedValueOnce(res(422, { errors: [{ field: 'max_concurrent', message: 'bad' }] }));
    await expect(savePanel({ note: '' }, f as unknown as typeof fetch)).rejects.toMatchObject({ status: 422, problems: [{ field: 'max_concurrent', message: 'bad' }] });
  });
  it('retries once with a fresh token on 403, then reports', async () => {
    const f = vi.fn()
      .mockResolvedValueOnce(res(403, {}))
      .mockResolvedValueOnce(res(200, 'tok-2', true))
      .mockResolvedValueOnce(res(403, {}));
    const p = savePanel({ note: '' }, f as unknown as typeof fetch);
    await expect(p).rejects.toBeInstanceOf(SaveError);
    expect(f.mock.calls[2][1].headers['X-CSRF-Token']).toBe('tok-2');
  });
});
