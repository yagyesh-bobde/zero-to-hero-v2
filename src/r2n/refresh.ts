const KEY = 'react-to-native:refreshed-at';
const WAIT_MS = 60_000;

/** True when the last automatic refresh is long enough ago. Stops a page that stays broken from refreshing forever. */
export const mayRefresh = (last: string | null, now: number) => !last || !(now - Number(last) < WAIT_MS);

/**
 * Every deploy renames the files that load later (lessons, the map, the editor, the sandbox).
 * A tab opened before the deploy asks for names that are gone, so get the new page once.
 * Progress and drafts are saved, and the address keeps the step.
 */
export function refreshWhenFilesAreGone() {
  window.addEventListener('vite:preloadError', () => void refresh());
}

let busy = false;
async function refresh() {
  if (busy) return;
  busy = true;
  try {
    if (!mayRefresh(window.sessionStorage.getItem(KEY), Date.now())) return;
    // Offline, a refresh would lose the page that is still open. Ask the server first.
    const page = await fetch(window.location.pathname, { cache: 'no-store' });
    if (!page.ok) return;
    window.sessionStorage.setItem(KEY, String(Date.now()));
    window.location.reload();
  } catch {
    /* offline, or storage is blocked: the message with the button stays */
  } finally {
    busy = false;
  }
}
