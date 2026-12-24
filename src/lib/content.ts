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

/** The names of the five prayers in Arabic. */
export const PRAYER_ARABIC = { Fajr: "الفجر", Dhuhr: "الظهر", Asr: "العصر", Maghrib: "المغرب", Isha: "العشاء" } as const;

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

const quran = (chapter: number, verse: number, last = verse): Source => ({
  label: `Quran ${chapter}:${verse}${last > verse ? `-${last}` : ""}, Saheeh International`,
  url: `https://quran.com/${chapter}/${verse}${last > verse ? `-${last}` : ""}?translations=20`,
});

export type Reflection = { text: string; /** NIYYAH's own words, never presented as part of the source. */ ask: string; source: Source };

/** One for each day, in turn. The wording is the linked translation's, shortened only at the ends of a sentence. */
export const REFLECTIONS: Reflection[] = [
  { text: "The most beloved deed to Allah is the most regular and constant even if it were little.", ask: "What is small enough to keep up on your hardest day?", source: bukhari(6464) },
  { text: "Unquestionably, by the remembrance of Allah hearts are assured.", ask: "When today could you be still for a minute?", source: quran(13, 28) },
  { text: "There are two blessings that many people are deceived into losing: health and free time.", ask: "Where is your free time going today?", source: bukhari(6412) },
  { text: "For indeed, with hardship [will be] ease. Indeed, with hardship [will be] ease.", ask: "What has become easier since you began?", source: quran(94, 5, 6) },
  { text: "Charity does not decrease wealth.", ask: "Is there something small you could give today?", source: muslim(2588) },
  { text: "Allah does not charge a soul except [with that within] its capacity.", ask: "What would a fair day look like, with the energy you have?", source: quran(2, 286) },
  { text: "Don't consider anything insignificant out of good things even if it is that you meet your brother with a cheerful countenance.", ask: "Who will you greet warmly today?", source: muslim(2626) },
  { text: "And be patient, for indeed, Allah does not allow to be lost the reward of those who do good.", ask: "What good are you doing that nobody sees?", source: quran(11, 115) },
  { text: "Nobody can be given a blessing better and greater than patience.", ask: "What deserves a slower answer today?", source: bukhari(1469) },
  { text: "My Lord, increase me in knowledge.", ask: "What would you like to understand better this week?", source: quran(20, 114) },
  { text: "The best among you (Muslims) are those who learn the Qur'an and teach it.", ask: "Which verse could you share with someone?", source: bukhari(5027) },
  { text: "So remember Me; I will remember you. And be grateful to Me and do not deny Me.", ask: "What are three things you are grateful for right now?", source: quran(2, 152) },
  { text: "The reward of deeds depends upon the intentions.", ask: "Why does today's first task matter to you?", source: bukhari(1) },
  { text: "So whoever does an atom's weight of good will see it.", ask: "What small good is within reach in the next hour?", source: quran(99, 7) },
];

/** The same one all day, on every device. */
export const reflectionFor = (dayNumber: number) => REFLECTIONS[((dayNumber % REFLECTIONS.length) + REFLECTIONS.length) % REFLECTIONS.length];

/** The source for a suggested practice, or undefined for one the person wrote. */
export const sourceOf = (id: string) => [...DHIKR, ...SUNNAH].find((p) => p.id === id);
