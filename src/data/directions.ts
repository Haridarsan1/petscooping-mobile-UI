/** Maps link for a stop's demo address. No maps API or key: just a URL the phone or browser opens. */
export type MapsOS = 'ios' | 'other';
export function directionsUrl(address: string, os: MapsOS = 'other'): string {
  const q = encodeURIComponent(address);
  return os === 'ios' ? `https://maps.apple.com/?daddr=${q}&dirflg=d` : `https://www.google.com/maps/dir/?api=1&destination=${q}`;
}
