import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { expect, test } from 'vitest';

/** Everything that src/main.tsx imports directly or through other files, without what it loads later. */
function firstLoad() {
  const files = new Set<string>();
  const packages = new Map<string, string>();
  const visit = (file: string) => {
    if (files.has(file)) return;
    files.add(file);
    if (!/\.tsx?$/.test(file)) return;
    const code = readFileSync(file, 'utf8');
    for (const [, clause, from] of code.matchAll(/^(?:import|export)\s(?:([^'";]*?)\sfrom\s*)?['"]([^'"]+)['"]/gm)) {
      if (clause?.startsWith('type ')) continue;
      if (!from.startsWith('.')) packages.set(from, file);
      else {
        const path = resolve(dirname(file), from);
        expect(existsSync(path), `${from} in ${file}`).toBe(true);
        visit(path);
      }
    }
  };
  visit(resolve('src/main.tsx'));
  return { files, packages };
}

test('large libraries are not part of the first load', () => {
  const { files, packages } = firstLoad();
  // Make sure that the search works
  expect(files.size).toBeGreaterThan(30);
  expect([...packages.keys()]).toContain('musogrooves');

  const large = /^(abcjs|abc2svg|chordsheetjs|tone|jszip|midi-player-js|pdfjs-dist|opensheetmusicdisplay|@coderline\/|@codemirror\/|@uiw\/)/;
  expect([...packages].filter(([name]) => large.test(name))).toEqual([]);
});
