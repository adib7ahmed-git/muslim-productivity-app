import passages from "../../../content/learn/passages.json";
import scholars from "../../../content/learn/scholars.json";
import judgingHadith from "../../../content/learn/topics/judging-hadith.json";
import works from "../../../content/learn/works.json";
import type { Library, Topic } from "./types";

/** The content files. Drafts are shown from here, and only where `showDrafts` allows it. */
export const library = { scholars, works, passages } as Library;
/** Add each new file in content/learn/topics here. A test finds the ones that are missing. */
export const drafts = [judgingHadith] as Topic[];
