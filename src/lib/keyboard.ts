/**
 * Marks the page while an on-screen keyboard is open. Focus alone does not tell: Android can
 * close the keyboard and leave the field focused. The visible height does. Returns how to stop.
 */
export function followKeyboard() {
  const view = window.visualViewport;
  if (!view) return;
  let width = 0, full = 0;
  const update = () => {
    // Turning the phone starts a new measure; pinching in is not a keyboard.
    if (view.scale > 1.05) return;
    if (innerWidth !== width) { width = innerWidth; full = 0; }
    full = Math.max(full, view.height);
    document.documentElement.toggleAttribute("data-keyboard", full - view.height > 150);
  };
  update();
  view.addEventListener("resize", update);
  return () => view.removeEventListener("resize", update);
}
