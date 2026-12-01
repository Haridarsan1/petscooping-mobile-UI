/**
 * Web: never block rendering on fonts. The page loads Unbounded and Manrope from public/index.html
 * (WOFF2, font-display: swap, under the same family names the theme uses), so the app renders at once with
 * fallback fonts and swaps when they arrive. No font files are bundled into the web build.
 */
export function useAppFonts(): boolean {
  return true;
}
