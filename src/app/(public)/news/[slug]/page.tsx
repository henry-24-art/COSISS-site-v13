import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { publishedContent } from "../../../../lib/content/public";
import { NEWS_CATEGORIES, mediaPhoto } from "../../../../lib/content/types";
import { day } from "../../../../lib/format";
import { StandInImage } from "../../../../components/shared/image-placeholder";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const { news } = await publishedContent();
  return news.length ? news.map((n) => ({ slug: n.slug })) : [{ slug: "_" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = (await publishedContent()).news.find((n) => n.slug === slug);
  return post ? { title: `${post.title} | COSISS`, description: post.excerpt } : { title: "News | COSISS" };
}

/** A news article (CMS-04): category, date, author, cover image and the text, paragraph by paragraph. */
export default function ArticlePage(props: Props) {
  return <Suspense fallback={<div className="min-h-svh" />}><Article {...props} /></Suspense>;
}

async function Article({ params }: Props) {
  const { slug } = await params;
  const post = (await publishedContent()).news.find((n) => n.slug === slug);
  if (!post) notFound();
  return (
    <article className="mx-auto max-w-3xl px-5 pb-24 pt-32 lg:pt-40">
      <p className="text-sm font-bold text-primary"><Link href="/home#news" className="hover:underline">News</Link>, {NEWS_CATEGORIES[post.category]}</p>
      <h1 className="display mt-4 text-[clamp(2.4rem,6vw,4.4rem)] leading-[1.02]">{post.title}</h1>
      <p className="mt-5 text-muted-foreground">{post.publishedAt ? day(post.publishedAt) : ""}, by {post.author}</p>
      <p className="mt-8 text-xl leading-relaxed">{post.excerpt}</p>
      {post.cover && <div className="mt-10"><StandInImage photo={mediaPhoto(post.cover, "(min-width: 768px) 768px, 100vw")} aspect="aspect-[16/10]" rounded="rounded-none" priority /></div>}
      <div className="mt-10 space-y-5 text-[1.07rem] leading-[1.75] text-foreground/90">
        {post.body.split(/\n\s*\n/).map((para, i) => <p key={i} className="whitespace-pre-line">{para}</p>)}
      </div>
      <p className="mt-14 border-t pt-6"><Link href="/home#news" className="font-semibold text-primary hover:underline">More news</Link></p>
    </article>
  );
}
