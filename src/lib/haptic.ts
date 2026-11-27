/** Tiny buzz on Android for decisions. Silently does nothing where unsupported (e.g. iPhone). */
export function buzz(ms = 12) {
  if (typeof navigator === "undefined" || !navigator.vibrate) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  navigator.vibrate(ms);
}
