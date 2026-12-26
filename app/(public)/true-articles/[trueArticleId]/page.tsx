import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { EMPTY_DOC, type TiptapDoc } from "@/lib/true-articles";
import { TrueArticleRenderer } from "@/components/articles/true-articles/true-article-renderer";

interface Params {
  params: Promise<{
    trueArticleId: string;
  }>;
}

async function getPublishedArticle(trueArticleId: string) {
  return prisma.trueArticle.findFirst({
    where: {
      OR: [{ id: trueArticleId }, { slug: trueArticleId }],
      status: "PUBLISHED",
    },
    select: {
      id: true,
      slug: true,
      title: true,
      excerpt: true,
      league: true,
      readMinutes: true,
      image: true,
      imageCaption: true,
      content: true,
      publishedAt: true,
      createdAt: true,
      author: {
        select: {
          id: true,
          name: true,
          image: true,
        },
      },
    },
  });
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { trueArticleId } = await params;
  const article = await getPublishedArticle(trueArticleId);

  if (!article) {
    return { title: "Article Not Found" };
  }

  return {
    title: article.title,
    description: article.excerpt,
    openGraph: {
      title: article.title,
      description: article.excerpt,
      type: "article",
      images: article.image ? [{ url: article.image }] : undefined,
    },
  };
}

export default async function TrueArticleDynamicRoute({ params }: Params) {
  const { trueArticleId } = await params;
  const article = await getPublishedArticle(trueArticleId);

  if (!article) {
    notFound();
  }

  const rawContent = article.content as unknown as TiptapDoc | null;
  const content: TiptapDoc =
    rawContent && rawContent.type === "doc" && Array.isArray(rawContent.content)
      ? rawContent
      : EMPTY_DOC;

  return (
    <main className="min-h-screen bg-background">
      <TrueArticleRenderer
        article={{
          title: article.title,
          excerpt: article.excerpt,
          league: article.league,
          readMinutes: article.readMinutes,
          image: article.image,
          imageCaption: article.imageCaption,
          publishedAt: article.publishedAt,
          createdAt: article.createdAt,
          content,
          author: article.author,
        }}
      />
    </main>
  );
}