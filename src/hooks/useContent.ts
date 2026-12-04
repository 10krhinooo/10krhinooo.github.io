import { useEffect, useState } from 'react';
import { fetchWithFallback } from '../lib/api';
import { fallbackContent } from '../data/fallback';
import type { ApiTrace, Content, GithubStats } from '../types';

export const EMPTY_GITHUB: GithubStats = {
  publicRepos: 0,
  totalStars: 0,
  languages: {},
  topRepos: [],
};

/** Bump when the shape of Content or GithubStats changes, so an old cache is ignored. */
const CACHE_KEY = 'portfolio:last-good:v1';

interface Cached {
  content: Content;
  github: GithubStats;
}

export function readCache(): Cached | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Cached>;
    if (!parsed.content?.profile || !Array.isArray(parsed.content.projects)) return null;
    return { content: parsed.content, github: parsed.github ?? EMPTY_GITHUB };
  } catch {
    return null;
  }
}

function writeCache(patch: Partial<Cached>): void {
  try {
    const current = readCache() ?? { content: fallbackContent, github: EMPTY_GITHUB };
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ...current, ...patch }));
  } catch {
    /* storage full or blocked, the next visit just starts from the bundled copy */
  }
}

/**
 * Loads everything the page renders.
 *
 * A returning visitor sees the last live response straight away, so a cold backend costs them
 * nothing; a first visit starts from the bundled copy. Content and GitHub stats are requested in
 * parallel, so a sleeping API costs one wait rather than two in a row. The GitHub stats are
 * allowed to stay empty, since that section hides itself rather than showing a broken shell.
 */
export function useContent() {
  const [cached] = useState(readCache);
  const [content, setContent] = useState<Content>(cached?.content ?? fallbackContent);
  const [github, setGithub] = useState<GithubStats>(cached?.github ?? EMPTY_GITHUB);
  const [trace, setTrace] = useState<ApiTrace>({ state: 'loading', latencyMs: null, status: null });

  useEffect(() => {
    let cancelled = false;

    void fetchWithFallback<Content>('/api/content', fallbackContent).then((result) => {
      if (cancelled) return;
      setTrace({
        state: result.live ? 'live' : 'fallback',
        latencyMs: result.latencyMs,
        status: result.status,
      });
      // A failed request keeps whatever is already on screen, cached or bundled.
      if (result.live) {
        setContent(result.data);
        writeCache({ content: result.data });
      }
    });

    void fetchWithFallback<GithubStats>('/api/github/stats', EMPTY_GITHUB).then((stats) => {
      if (cancelled || !stats.live) return;
      setGithub(stats.data);
      writeCache({ github: stats.data });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return { content, github, trace };
}
