/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const UPDATE_CHECK_MS = 60 * 60 * 1000;

let updateReady = false;
const listeners = new Set<() => void>();

/** For useSyncExternalStore: whether a newer version than the one that is open has been saved */
export const isUpdateReady = () => updateReady;
export const subscribeToUpdate = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

/** Asks the service worker whether this script is part of its version of the app. */
const belongsTo = (worker: ServiceWorker) =>
  new Promise<boolean>(resolve => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = event => resolve(event.data);
    worker.postMessage({ type: 'HAS_FILE', url: import.meta.url }, [port2]);
  });

/**
 * Saves the app for offline use, and looks for new versions now and then. A page that comes from the
 * network is already the new version, so only a page that was open before that needs to reload.
 */
export async function registerServiceWorker(): Promise<void> {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  // It saves several megabytes
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;

  /** Shows the notice if this page is not part of the version of `worker`, once that has been saved. */
  const check = async (worker: ServiceWorker | null) => {
    if (!worker || updateReady) return;
    if (worker.state !== 'activated') {
      const onChange = () => {
        if (worker.state !== 'activated') return;
        worker.removeEventListener('statechange', onChange);
        void check(worker);
      };
      worker.addEventListener('statechange', onChange);
      return;
    }
    if (await belongsTo(worker) || updateReady) return;
    updateReady = true;
    listeners.forEach(listener => listener());
  };

  try {
    const registration = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
    registration.addEventListener('updatefound', () => void check(registration.installing));
    // The new version may have been found before this page started to listen.
    registration.update().then(
      () => check(registration.installing ?? registration.waiting ?? registration.active),
      () => {} // Offline
    );

    let lastCheck = Date.now();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || Date.now() - lastCheck < UPDATE_CHECK_MS) return;
      lastCheck = Date.now();
      registration.update().catch(() => {}); // Offline
    });
  } catch (err) {
    console.warn('Could not set up offline use:', err);
  }
}
