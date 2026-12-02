import { useCallback, useEffect, useState } from 'react';
import { PrivateLetter } from '../types/letter';
import { LETTER_PRESETS } from './letterPresets';

export function useLettersStore() {
  const [letters, setLetters] = useState<PrivateLetter[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/letters');
      if (res.ok) {
        const data = await res.json();
        if (data.letters && data.letters.length > 0) {
          setLetters(data.letters);
          setLoading(false);
          return;
        }
      }
    } catch {}

    const seed1 = LETTER_PRESETS[0].buildLetter();
    const seed2 = LETTER_PRESETS[1].buildLetter();
    setLetters([seed1, seed2]);
    setLoading(false);
    for (const s of [seed1, seed2]) {
      try {
        await fetch('/api/letters', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ letter: s }),
        });
      } catch {}
    }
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

  return { letters, loading, refresh, deleteLetter, updateSlug };
}
