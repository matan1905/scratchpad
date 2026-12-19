/** A coarse clock so "5 minutes ago" labels stay fresh without per-item timers. */
export const clock = $state({ now: Date.now() });

setInterval(() => (clock.now = Date.now()), 30_000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') clock.now = Date.now();
});
