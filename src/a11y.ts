import { AccessibilityInfo } from 'react-native';
import { pushToast } from './data/ui';

/** Tells screen-reader users (and everyone, via a toast) that something changed after a gesture or button. */
export function announce(message: string) {
  try {
    AccessibilityInfo.announceForAccessibility(message);
  } catch {
    /* not available everywhere */
  }
  pushToast(message);
}
