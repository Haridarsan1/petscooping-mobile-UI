/** Platform files win: useAppFonts.native.ts loads and gates on the fonts, useAppFonts.web.ts never blocks. This is the safe default. */
export function useAppFonts(): boolean {
  return true;
}
