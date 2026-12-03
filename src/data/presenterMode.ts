import { Platform } from 'react-native';

/**
 * Presenter mode shows the demo handle on a phone-sized screen. It is off for ordinary users: open the web build with
 * `?presenter=1` (remembered in this browser; `?presenter=0` turns it off). Native builds never show the handle.
 */
export function presenterOn(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  try {
    const q = new URLSearchParams(window.location.search).get('presenter');
    if (q === '1') window.localStorage.setItem('pk.presenter', '1');
    if (q === '0') window.localStorage.removeItem('pk.presenter');
    return window.localStorage.getItem('pk.presenter') === '1';
  } catch {
    return false;
  }
}
