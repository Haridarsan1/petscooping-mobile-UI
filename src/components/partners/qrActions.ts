import { Platform } from 'react-native';
import { Partner, qrPayload, qrSvg } from '../../data/partners';
import { pushToast } from '../../data/ui';

type Nav = { clipboard?: { writeText(t: string): Promise<void> } };

/** Copies the code (and the QR link) to the clipboard on the web; elsewhere a toast shows the code. Demo only. */
export async function copyPartnerCode(p: Partner) {
  const text = `${p.code} · ${qrPayload(p)}`;
  try {
    const nav = (globalThis as { navigator?: Nav }).navigator;
    if (Platform.OS === 'web' && nav?.clipboard) {
      await nav.clipboard.writeText(text);
      pushToast(`Copied ${p.code} · demo`);
      return;
    }
  } catch {
    /* blocked clipboard: fall through to the toast */
  }
  pushToast(`Code ${p.code} · copy is available on the web demo`);
}

/** Opens a print view of the partner's QR poster on the web. On a phone it says where to print. Demo only. */
export function printPartnerQr(p: Partner) {
  const svg = qrSvg(p.code, 320);
  const w = Platform.OS === 'web' ? (globalThis as { open?: (u: string, t: string) => { document: { write(h: string): void; close(): void }; focus(): void; print(): void } | null }).open?.('', '_blank') : null;
  if (!svg || !w) return pushToast('Printing is available on the web demo');
  w.document.write(`<!doctype html><title>${p.name} · PawKeep QR (demo)</title><body style="font-family:sans-serif;text-align:center;padding:40px"><h1>${p.name}</h1><p>Scan to try PawKeep: first visit free · demo</p>${svg}<h2>${p.code}</h2><p>Demo poster. Made-up partner.</p></body>`);
  w.document.close();
  w.focus();
  w.print();
}
