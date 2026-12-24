/**
 * Marks the page while someone reads down it, so that the tab bar can draw in. Scrolling back,
 * or reaching either end, opens it again. Returns how to stop.
 */
export function followScroll() {
  let last = scrollY;
  const update = () => {
    const y = scrollY, moved = y - last;
    const atEnd = y < 80 || y + innerHeight > document.documentElement.scrollHeight - 24;
    if (!atEnd && Math.abs(moved) < 8) return;
    last = y;
    document.documentElement.toggleAttribute("data-compact", !atEnd && moved > 0);
  };
  addEventListener("scroll", update, { passive: true });
  return () => removeEventListener("scroll", update);
}
