import { describe, expect, it } from 'vitest';
// @ts-expect-error plain ESM script without type declarations
import { normalize, render } from './gen-fallback.mjs';

describe('gen-fallback', () => {
  it('adds the explicit nulls the API returns', () => {
    const seed = { projects: [{ slug: 'a' }, { slug: 'b', thumbnailUrl: '/b.png' }] };
    expect(normalize(seed).projects).toEqual([
      { slug: 'a', thumbnailUrl: null },
      { slug: 'b', thumbnailUrl: '/b.png' },
    ]);
  });

  it('renders a typed module with the do-not-edit note', () => {
    const output = render({ projects: [] });
    expect(output).toContain("import type { Content } from '../types';");
    expect(output).toContain('Do not edit by hand');
    expect(output).toContain('export const fallbackContent: Content = {');
  });
});
