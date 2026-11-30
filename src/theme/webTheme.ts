import { COLOR_KEYS, DARK, LIGHT } from './tokens';

export type ThemePref = 'system' | 'light' | 'dark';

const block = (map: Record<string, string>) => COLOR_KEYS.map((k) => `--pk-${k}:${map[k]};`).join('');

/**
 * Web: colours are CSS variables, so switching Light / Dark / System repaints everything instantly,
 * including styles created once at startup. Does nothing outside a browser.
 */
export function installWebTheme() {
  if (typeof document === 'undefined' || document.getElementById('pk-theme')) return;
  const el = document.createElement('style');
  el.id = 'pk-theme';
  el.textContent =
    `:root{${block(LIGHT)}--pk-shadow-rgb:35,35,38;color-scheme:light}` +
    `:root[data-theme="dark"]{${block(DARK)}--pk-shadow-rgb:0,0,0;color-scheme:dark}` +
    `@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){${block(DARK)}--pk-shadow-rgb:0,0,0;color-scheme:dark}}` +
    `html,body{background:var(--pk-cream);transition:background-color .25s ease}` +
    // visible keyboard focus everywhere on the web (the ring only shows for keyboard focus)
    `[role=button]:focus-visible,[role=link]:focus-visible,[role=tab]:focus-visible,[role=radio]:focus-visible,[role=checkbox]:focus-visible,[role=switch]:focus-visible,[role=slider]:focus-visible,a:focus-visible,button:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid var(--pk-coral);outline-offset:2px;border-radius:12px}` +
    `@media (prefers-reduced-motion: reduce){*{scroll-behavior:auto!important}}`;
  document.head.appendChild(el);
}

export function applyWebTheme(pref: ThemePref) {
  if (typeof document === 'undefined') return;
  installWebTheme();
  if (pref === 'system') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', pref);
  const dark = pref === 'dark' || (pref === 'system' && typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? DARK.cream : LIGHT.cream);
}
