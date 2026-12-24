import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleScreen } from "@/components/learn/article-screen";
import { article, topics } from "@/lib/learn/published";

type Props = { params: Promise<{ topic: string }> };

// Next.js needs one address to build. Until an article is published, that one is not found.
const NONE = "none-yet";

export async function generateStaticParams() {
  const listed = await topics();
  return listed.length ? listed.map((t) => ({ topic: t.slug })) : [{ topic: NONE }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await article((await params).topic);
  if (!found) return { title: "Page not found" };
  return { title: found.topic.title, description: found.topic.summary, ...(found.review ? {} : { robots: { index: false, follow: false } }) };
}

export default async function Page({ params }: Props) {
  const found = await article((await params).topic);
  if (!found) notFound();
  return <ArticleScreen article={found} />;
}
