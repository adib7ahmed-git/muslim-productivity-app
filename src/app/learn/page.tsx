import type { Metadata } from "next";
import { LibraryScreen } from "@/components/learn/library-screen";
import { topics } from "@/lib/learn/published";

export const metadata: Metadata = { title: "Learn", description: "Important and difficult questions in Islam, explained from named sources and read by a scholar before they are published." };

export default async function Page() {
  return <LibraryScreen topics={await topics()} />;
}
