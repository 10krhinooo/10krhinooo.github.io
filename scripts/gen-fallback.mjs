#!/usr/bin/env node
/**
 * Regenerates src/data/fallback.ts from the backend's seed JSON, the single source of truth for
 * site content. Run after editing the seed so the bundled copy cannot drift from the API.
 *
 *   npm run gen:fallback            writes the file
 *   npm run gen:fallback -- --check exits 1 if the committed file is out of date
 *
 * The seed is read from ../portfolio-BE by default; set SEED_PATH to point elsewhere (CI checks
 * the backend out next to this repo).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const seedPath = resolve(
  root,
  process.env.SEED_PATH ?? '../portfolio-BE/src/main/resources/seed/portfolio.json'
);
const outPath = resolve(root, 'src/data/fallback.ts');

/**
 * Shapes the seed like the API response. The seeder treats an absent optional field as null, so
 * the bundled copy carries the same explicit nulls the frontend types expect.
 */
export function normalize(seed) {
  return {
    ...seed,
    projects: seed.projects.map(({ thumbnailUrl = null, ...project }) => ({
      ...project,
      thumbnailUrl,
    })),
  };
}

export function render(seed) {
  return `import type { Content } from '../types';

/**
 * Bundled copy of the portfolio content.
 *
 * Generated from the backend's \`src/main/resources/seed/portfolio.json\`, which is the single
 * source of truth. It ships with the app so every section still renders when the API is asleep,
 * unreachable, or not configured at all.
 *
 * Do not edit by hand. Change the seed, then run \`npm run gen:fallback\`.
 */
export const fallbackContent: Content = ${JSON.stringify(normalize(seed), null, 2)};
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const seed = JSON.parse(readFileSync(seedPath, 'utf8'));
  const output = render(seed);

  if (process.argv.includes('--check')) {
    const current = readFileSync(outPath, 'utf8');
    if (current !== output) {
      console.error('src/data/fallback.ts is out of date with the seed. Run npm run gen:fallback.');
      process.exit(1);
    }
    console.log('fallback.ts matches the seed.');
  } else {
    writeFileSync(outPath, output);
    console.log(`Wrote ${outPath} from ${seedPath}`);
  }
}
