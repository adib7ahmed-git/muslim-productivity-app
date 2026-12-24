export type Theme = "system" | "light" | "dark";

const systemTheme = () => (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

/** The browser's own bars take the colour at the edge of the page, in the theme that was chosen here. */
export function colourBars() {
  const edge = getComputedStyle(document.documentElement).getPropertyValue("--edge").trim();
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", edge));
}

function apply(theme: Theme) {
  const shown = theme === "system" ? systemTheme() : theme;
  document.documentElement.dataset.theme = shown;
  colourBars();
}

/** Keeps up with the device while "system" is chosen. Returns how to stop. */
export function followSystem() {
  const query = matchMedia("(prefers-color-scheme: dark)");
  const update = () => apply(savedTheme());
  update();
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}

/** app/layout.tsx applies the same saved choice before the first paint. */
export function setTheme(theme: Theme) {
  apply(theme);
  try {
    if (theme === "system") localStorage.removeItem("theme");
    else localStorage.setItem("theme", theme);
  } catch {
    // Storage can be blocked; the theme still changes for this visit.
  }
}

/** Bars, menus and sheets without the glass. app/layout.tsx applies it before the first paint too. */
export function setSolid(solid: boolean) {
  if (solid) document.documentElement.dataset.glass = "solid";
  else delete document.documentElement.dataset.glass;
  try {
    if (solid) localStorage.setItem("glass", "solid");
    else localStorage.removeItem("glass");
  } catch {
    // As above.
  }
}

export const isSolid = () => typeof document !== "undefined" && document.documentElement.dataset.glass === "solid";

export function savedTheme(): Theme {
  try {
    const saved = localStorage.getItem("theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch {}
  return "system";
}
