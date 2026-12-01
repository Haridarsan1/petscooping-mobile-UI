import { Platform } from 'react-native';

/** Removes the inline splash from public/index.html once the app has mounted (web only). It fades out unless reduce motion is on. */
export function removeWebSplash() {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const el = document.getElementById('pk-splash');
  if (!el) return;
  el.classList.add('pk-splash-out');
  setTimeout(() => el.remove(), 260);
}
