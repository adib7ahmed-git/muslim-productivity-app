import type { Metadata } from "next";
import { LibraryScreen } from "@/components/learn/library-screen";
import { topics } from "@/lib/learn/published";

export const metadata: Metadata = { title: "Learn", description: "Important and difficult questions in Islam, from named sources. What explains them is read by a scholar before it is published." };

export default async function Page() {
  return <LibraryScreen topics={await topics()} />;
}
