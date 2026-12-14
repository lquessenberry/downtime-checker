import { describe, expect, it, vi } from 'vitest';
import { expectedCtr, fmt, fmtChange, kdBand, normalizeRows, num, seoGet, seoPost } from '@/lib/seo';

describe('seo helpers', () => {
  it('turns PDO strings into numbers', () => {
    expect(num('12.5')).toBe(12.5);
    expect(num('')).toBeNull();
    expect(num(null)).toBeNull();
    expect(normalizeRows([{ a: '3', b: 'x' }], ['a'])).toEqual([{ a: 3, b: 'x' }]);
  });
  it('formats changes with direction', () => {
    expect(fmtChange(12.34)).toEqual({ text: '+12.3%', tone: 'up' });
    expect(fmtChange(-5, true)).toEqual({ text: '-5.0%', tone: 'up' });
    expect(fmtChange(null).text).toBe('—');
    expect(fmt(null)).toBe('—');
    expect(fmt(1234.5, 1)).toBe('1,234.5');
  });
  it('bands difficulty', () => {
    expect(kdBand(20).label).toBe('Easy');
    expect(kdBand(50).label).toBe('Possible');
    expect(kdBand(80).label).toBe('Hard');
  });
  it('has a falling CTR curve', () => {
    expect(expectedCtr(1)).toBeGreaterThan(expectedCtr(5));
    expect(expectedCtr(30)).toBe(0.01);
  });
});

describe('seo api client', () => {
  it('GETs same-origin JSON with query params', async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ ok: 1 }), { status: 200 }));
    await expect(seoGet('ranks', { engine: 'bing' }, f as unknown as typeof fetch)).resolves.toEqual({ ok: 1 });
    expect(f).toHaveBeenCalledWith('/admin/gs/api/seo/ranks?engine=bing', expect.objectContaining({ credentials: 'same-origin' }));
  });
  it('explains a 403', async () => {
    const f = vi.fn(async () => new Response('', { status: 403 }));
    await expect(seoGet('dashboard', {}, f as unknown as typeof fetch)).rejects.toThrow(/administer gs seo/);
  });
  it('POSTs with the CSRF token', async () => {
    const calls: Array<[string, RequestInit | undefined]> = [];
    const f = vi.fn(async (url: string, init?: RequestInit) => {
      calls.push([url, init]);
      if (url === '/session/token') return new Response('tok123', { status: 200 });
      return new Response(JSON.stringify({ score: 80 }), { status: 200 });
    });
    await expect(seoPost('score', { nid: 1 }, f as unknown as typeof fetch)).resolves.toEqual({ score: 80 });
    const post = calls.find(([u]) => u === '/admin/gs/api/seo/score');
    expect((post?.[1]?.headers as Record<string, string>)['X-CSRF-Token']).toBe('tok123');
  });
});
