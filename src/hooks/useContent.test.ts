import { afterEach, describe, expect, it } from 'vitest';
import { fallbackContent } from '../data/fallback';
import { EMPTY_GITHUB, readCache } from './useContent';

afterEach(() => localStorage.clear());

describe('readCache', () => {
  it('returns nothing when the cache is empty or unreadable', () => {
    expect(readCache()).toBeNull();
    localStorage.setItem('portfolio:last-good:v1', '{not json');
    expect(readCache()).toBeNull();
  });

  it('ignores a cache that does not look like content', () => {
    localStorage.setItem('portfolio:last-good:v1', JSON.stringify({ content: { profile: {} } }));
    expect(readCache()).toBeNull();
  });

  it('returns the last good response, defaulting missing GitHub stats', () => {
    localStorage.setItem('portfolio:last-good:v1', JSON.stringify({ content: fallbackContent }));
    expect(readCache()).toEqual({ content: fallbackContent, github: EMPTY_GITHUB });
  });
});
