/* eslint-disable @typescript-eslint/no-require-imports */
const fs: any = require('fs');
const path: any = require('path');

const read = (p: string) => fs.readFileSync(path.resolve(p), 'utf8');

describe('overlays render through the single sheet host', () => {
  it('PhoneFrame mounts the provider, the app layer and the host', () => {
    const s = read('src/components/PhoneFrame.tsx');
    expect(s).toContain('<SheetProvider>');
    expect(s).toContain('<AppLayer>');
    expect(s).toContain('<SheetHost />');
  });
  it.each([
    'src/components/BottomSheet.tsx',
    'src/components/GlobalToast.tsx',
    'src/components/Toast.tsx',
    'src/components/juicy/Celebration.tsx',
    'src/components/motion/PhotoViewer.tsx',
    'src/components/StoryViewer.tsx',
    'src/components/admin/CommandPalette.tsx',
  ])('%s renders through <Portal>', (f) => {
    expect(read(f)).toMatch(/<Portal layer="(sheet|celebration|toast)">/);
  });
  it('the sheet is anchored, capped at 88%, with a fixed header and safe-area + 24 under the content', () => {
    const s = read('src/components/BottomSheet.tsx');
    expect(s).toContain('export const SHEET_MAX = 0.88');
    expect(s).toContain('export const SHEET_BOTTOM_PAD = 24');
    expect(s).toContain('insets.bottom + SHEET_BOTTOM_PAD');
    expect(s).toContain("accessibilityLabel=\"Close\"");
    expect(s).toContain("e.key === 'Escape'");
    expect(s).toContain('opener.focus');
  });
  it('no screen or component opens a native Modal or draws its own full-screen scrim', () => {
    const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e: any) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.tsx$/.test(e.name) ? [path.join(d, e.name)] : []));
    const files = [...walk('app'), ...walk('src/components')].filter((f) => !/overlay\/SheetHost|BottomSheet\.tsx|CommandPalette|demo\/|SwitchTransition|RouteGuard/.test(f));
    const bad = files.filter((f) => /<Modal\b/.test(read(f)) || /backgroundColor: colors\.scrim/.test(read(f)));
    expect(bad).toEqual([]);
  });
});
