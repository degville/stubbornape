/**
 * Loads plain-text `src/data/vectors/*.vec` recipes and compiles them
 * through the shared house-style compiler in `vectorCompiler.ts`.
 */

import { compileVec } from './vectorCompiler';

const rawModules = import.meta.glob('../data/vectors/*.vec', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const vectorSources: Record<string, string> = {};
const compiledSvgs: Record<string, string> = {};

for (const [filePath, source] of Object.entries(rawModules)) {
  const key = filePath.split('/').pop()!.replace(/\.vec$/, '');
  vectorSources[key] = source;
  const result = compileVec(source, `Wireframe ${key}`);
  if (result.errors.length > 0 && import.meta.env.DEV) {
    console.warn(`[vectorArt] ${key}.vec:`, result.errors);
  }
  compiledSvgs[key] = result.svg;
}

/**
 * Returns a compiled inline SVG for a post art key (falling back to `default.vec`).
 */
export function getVectorArt(key: string): string {
  return compiledSvgs[key] ?? compiledSvgs.default ?? '';
}

/**
 * Exposes raw `.vec` sources keyed by filename stem (used by dev-only `/_vectors`).
 */
export function getAllVectorSources(): Record<string, string> {
  return Object.fromEntries(
    Object.keys(vectorSources)
      .sort()
      .map((k) => [k, vectorSources[k]])
  );
}
