'use client';
import { useCallback, useEffect, useState } from 'react';
import { seoGet } from '@/lib/seo';

export function useSeo<T>(op: string, params: Record<string, string | number> = {}) {
  const key = JSON.stringify(params);
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(() => {
    setLoading(true);
    seoGet<T>(op, JSON.parse(key) as Record<string, string | number>)
      .then((d) => { setData(d); setError(null); })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [op, key]);
  useEffect(() => { load(); }, [load]);
  return { data, error, loading, reload: load };
}

/** Read one query-string value on the client (static export has no server). */
export function useQueryParam(name: string, fallback = ''): string {
  const [v, setV] = useState(fallback);
  useEffect(() => { setV(new URLSearchParams(window.location.search).get(name) ?? fallback); }, [name, fallback]);
  return v;
}
