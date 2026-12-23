/**
 * Suggested practices and the sources behind them. Every entry was checked against
 * the linked page. Never add a practice here without a source.
 */
export type Source = { label: string; url: string };

const bukhari = (n: number): Source => ({ label: `Sahih al-Bukhari ${n}`, url: `https://sunnah.com/bukhari:${n}` });
const muslim = (n: number | string): Source => ({ label: `Sahih Muslim ${n}`, url: `https://sunnah.com/muslim:${n}` });
const tirmidhi = (n: number): Source => ({ label: `Jami' at-Tirmidhi ${n}`, url: `https://sunnah.com/tirmidhi:${n}` });

export const INTENTION = {
  arabic: "إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ",
  text: "The reward of deeds depends upon the intentions.",
  source: bukhari(1),
};

export type DhikrPreset = { id: string; label: string; arabic: string; target: number; note: string; source: Source };

export const DHIKR: DhikrPreset[] = [
  { id: "subhanallah", label: "SubhanAllah", arabic: "سُبْحَانَ اللَّهِ", target: 33, note: "Before sleep", source: bukhari(5362) },
  { id: "alhamdulillah", label: "Alhamdulillah", arabic: "الْحَمْدُ لِلَّهِ", target: 33, note: "Before sleep", source: bukhari(5362) },
  { id: "allahu-akbar", label: "Allahu akbar", arabic: "اللَّهُ أَكْبَرُ", target: 34, note: "Before sleep", source: bukhari(5362) },
  { id: "bihamdihi", label: "SubhanAllahi wa bihamdihi", arabic: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", target: 100, note: "Through the day", source: bukhari(6405) },
  { id: "astaghfirullah", label: "Astaghfirullah", arabic: "أَسْتَغْفِرُ اللَّهَ", target: 100, note: "Through the day", source: muslim("2702a") },
];

export type SunnahPreset = { id: string; title: string; note: string; source: Source };

/** Every one of these is a prayer, so none is expected on an exempt day. */
export const SUNNAH: SunnahPreset[] = [
  { id: "rawatib", title: "Sunnah prayers", note: "Twelve rak'ahs across the day", source: muslim("728a") },
  { id: "duha", title: "Duha prayer", note: "Two rak'ahs in the forenoon", source: bukhari(1981) },
  { id: "witr", title: "Witr prayer", note: "Before sleeping", source: bukhari(1981) },
];

export const FASTING_SOURCES = {
  "mon-thu": tirmidhi(747),
  white: tirmidhi(761),
  eid: bukhari(1991),
  tashriq: muslim("1141a"),
} as const;

/** The source for a suggested practice, or undefined for one the person wrote. */
export const sourceOf = (id: string) => [...DHIKR, ...SUNNAH].find((p) => p.id === id);
