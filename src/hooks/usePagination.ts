import { useSearchParams } from 'react-router';

export function usePagination() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('cursor');
  const cursor = raw && /^[1-9]\d*$/.test(raw) ? Number(raw) : undefined;
  const setFilters = (updates: Record<string, string>) => {
    // BrowserRouter pushes the URL before the next render. A rapid second pick
    // must extend the URL already in history, even when params is still stale.
    const next = new URLSearchParams(window.location.search);
    next.delete('cursor');
    for (const [key, value] of Object.entries(updates)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next);
  };
  const setFilter = (key: string, value: string) => setFilters({ [key]: value });
  const toggleFilter = (key: string, value: string) =>
    setFilter(key, new URLSearchParams(window.location.search).get(key) === value ? '' : value);
  const next = (value: number | null, state?: unknown) => {
    // A cursor belongs to the rendered query. Ignore its controls once a filter has changed.
    const copy = new URLSearchParams(window.location.search);
    if (copy.toString() !== params.toString()) return;
    if (value !== null) copy.set('cursor', String(value));
    else copy.delete('cursor');
    setParams(copy, { state });
  };
  return { params, cursor, setFilter, setFilters, toggleFilter, next };
}
