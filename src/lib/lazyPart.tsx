/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

const partsLoading = new Set<Promise<unknown>>();

/** Waits for the parts that are loading now, for example those that the open score needs. */
export const partsLoaded = () => Promise.allSettled([...partsLoading]);

/**
 * Like React.lazy, but tries twice in case the network drops out for a moment, and has a `preload`
 * function. A part that is already loaded appears at once, in the same click. Safari needs that: it
 * only lets sound start while a click is being handled.
 */
export function lazyPart<T extends React.ComponentType<any>>(load: () => Promise<{ default: T }>) {
  let loaded: { default: T } | null = null;
  let loading: Promise<{ default: T }> | null = null;

  const preload = (): Promise<{ default: T }> => {
    if (loading) return loading;
    const attempt = load()
      .catch(err => {
        console.warn('Could not load a part of the app, trying once more...', err);
        return load();
      })
      .then(
        part => (loaded = part),
        err => {
          loading = null;
          throw err;
        }
      );
    loading = attempt;
    partsLoading.add(attempt);
    const done = () => partsLoading.delete(attempt);
    attempt.then(done, done);
    return attempt;
  };

  const Part = React.lazy((): Promise<{ default: T }> => {
    if (!loaded) return preload();
    // React uses a promise that calls back immediately without waiting for the next render.
    const part = loaded;
    return { then: (done: (part: { default: T }) => void) => done(part) } as unknown as Promise<{ default: T }>;
  });

  return Object.assign(Part, { preload });
}

/** Leaves its children out until `when` is first true, and then keeps them, so that they keep their state. */
export function MountOnce({ when, children }: { when: boolean; children: React.ReactNode }) {
  const [mounted, setMounted] = React.useState(when);
  if (when && !mounted) setMounted(true);
  return mounted || when ? <>{children}</> : null;
}

/** Runs `task` when the page has loaded and the browser has nothing better to do. Returns a function that cancels it. */
export function whenIdle(task: () => void): () => void {
  let cancel = () => {};
  const schedule = () => {
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(task, { timeout: 3000 });
      cancel = () => window.cancelIdleCallback(id);
    } else {
      // Safari
      const id = setTimeout(task, 500);
      cancel = () => clearTimeout(id);
    }
  };
  if (document.readyState === 'complete') {
    schedule();
  } else {
    window.addEventListener('load', schedule, { once: true });
    cancel = () => window.removeEventListener('load', schedule);
  }
  return () => cancel();
}
