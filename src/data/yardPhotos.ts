/**
 * Real before/after yard photos, picked up automatically when these two files exist:
 *   assets/services/yard-before-real.jpg
 *   assets/services/yard-after-real.jpg
 * require.context resolves at build time and simply finds nothing when the files are missing, so the
 * app still bundles without them.
 */
type Ctx = { (key: string): unknown; keys: () => string[] };
// Metro's require.context is not in the Node typings, and must stay a literal call so Metro can see it.
const ctx = (require as unknown as { context: (dir: string, deep: boolean, re: RegExp) => Ctx }).context('../../assets/services', false, /^\.\/yard-(before|after)-real\.jpg$/);
const keys = ctx.keys();

export const realYardPhotos: { before: number; after: number } | null =
  keys.includes('./yard-before-real.jpg') && keys.includes('./yard-after-real.jpg')
    ? { before: ctx('./yard-before-real.jpg') as number, after: ctx('./yard-after-real.jpg') as number }
    : null;
