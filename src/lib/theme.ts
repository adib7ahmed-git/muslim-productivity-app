export type Theme = "system" | "light" | "dark";

const systemTheme = () => (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

/** app/layout.tsx applies the same saved choice before the first paint. */
export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme === "system" ? systemTheme() : theme;
  try {
    if (theme === "system") localStorage.removeItem("theme");
    else localStorage.setItem("theme", theme);
  } catch {
    // Storage can be blocked; the theme still changes for this visit.
  }
}

export function savedTheme(): Theme {
  try {
    const saved = localStorage.getItem("theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch {}
  return "system";
}
