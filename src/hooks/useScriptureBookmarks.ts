import { useState, useCallback, useEffect } from 'react';

const STORAGE_KEY = 'scripture-bookmarks';

export function useScriptureBookmarks() {
  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookmarks));
  }, [bookmarks]);

  const toggleBookmark = useCallback((reference: string) => {
    setBookmarks(prev =>
      prev.includes(reference)
        ? prev.filter(r => r !== reference)
        : [...prev, reference]
    );
  }, []);

  const isBookmarked = useCallback(
    (reference: string) => bookmarks.includes(reference),
    [bookmarks]
  );

  return { bookmarks, toggleBookmark, isBookmarked };
}
