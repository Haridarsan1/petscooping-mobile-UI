// @ts-nocheck (reads source files with Node; the app tsconfig has no node types)
import fs from 'fs';
import path from 'path';

describe('no hard-coded prices in screens', () => {
  const walk = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const f = path.join(dir, e.name);
      if (e.isDirectory()) return f.includes(path.join('src', 'pricing')) ? [] : walk(f);
      return /\.tsx?$/.test(e.name) && !/\.test\./.test(e.name) ? [f] : [];
    });
  const root = path.resolve(__dirname, '..');
  it('has no literal "$<digits>" in app/ or src/ outside src/pricing', () => {
    const bad = [...walk(path.join(root, 'app')), ...walk(path.join(root, 'src'))].filter((f) => /\$\d/.test(fs.readFileSync(f, 'utf8')));
    expect(bad).toEqual([]);
  });
});
