/* eslint-disable @typescript-eslint/no-require-imports */
// Node's fs/path via require: the project does not install @types/node, and jest runs from the repo root.
const fs: any = require('fs');
const path: any = require('path');

/**
 * Screens must take colours from the theme tokens (src/theme/tokens.ts) so dark mode is correct.
 * A raw hex colour in app/ stays the same in both themes, so add a token instead (or use one of the fixed
 * tokens such as onFill / onBright).
 */
const APP: string = path.resolve('app');
function walk(dir: string): string[] {
  return (fs.readdirSync(dir, { withFileTypes: true }) as any[]).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(dir, e.name)] : []));
}
const stripComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

describe('no hard-coded hex colours in app/', () => {
  it('uses theme tokens instead', () => {
    const hits: string[] = [];
    for (const f of walk(APP)) {
      stripComments(fs.readFileSync(f, 'utf8')).split('\n').forEach((line, i) => {
        const m = line.match(/#[0-9a-fA-F]{3,8}\b/g);
        if (m) hits.push(`${path.relative(APP, f)}:${i + 1} ${m.join(', ')}`);
      });
    }
    expect(hits).toEqual([]);
  });
});
