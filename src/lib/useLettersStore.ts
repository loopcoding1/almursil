import { useCallback, useEffect, useState } from 'react';
import { PrivateLetter } from '../types/letter';

export function useLettersStore() {
  const [letters, setLetters] = useState<PrivateLetter[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await fetch('/api/letters');
      if (!res.ok) {
        // Never pretend demo presets are the user's letters, and never
        // let a letter that failed to load be shared as if it existed.
        setLetters([]);
        setLoadError(true);
        setLoading(false);
        return;
      }
      const data = await res.json();
      setLetters(data.letters || []);
    } catch {
      setLetters([]);
      setLoadError(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const deleteLetter = useCallback(async (id: string) => {
    setLetters((prev) => prev.filter((x) => x.id !== id));
    try {
      await fetch(`/api/letters/${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch {}
  }, []);

  const updateSlug = useCallback(async (item: PrivateLetter, slug: string) => {
    const updated = { ...item, slug };
    setLetters((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
    try {
      await fetch('/api/letters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ letter: updated }),
      });
    } catch {}
    return updated;
  }, []);

  return { letters, loading, loadError, refresh, deleteLetter, updateSlug };
}
