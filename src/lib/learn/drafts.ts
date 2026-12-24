import passages from "../../../content/learn/passages.json";
import scholars from "../../../content/learn/scholars.json";
import judgingHadith from "../../../content/learn/topics/judging-hadith.json";
import noCompulsion from "../../../content/learn/topics/no-compulsion.json";
import parents from "../../../content/learn/topics/parents.json";
import patience from "../../../content/learn/topics/patience.json";
import truthfulness from "../../../content/learn/topics/truthfulness.json";
import whySchoolsDiffer from "../../../content/learn/topics/why-schools-differ.json";
import works from "../../../content/learn/works.json";
import type { Library, Topic } from "./types";

/** The content files. Drafts are shown from here, and only where `showDrafts` allows it. */
export const library = { scholars, works, passages } as Library;
/** Add each new file in content/learn/topics here. A test finds the ones that are missing. */
export const drafts = [judgingHadith, whySchoolsDiffer, noCompulsion, patience, parents, truthfulness] as Topic[];
