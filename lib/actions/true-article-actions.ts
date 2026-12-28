"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/lib/generated/prisma/client";
import { getSession } from "@/lib/auth-session";
import {
  calculateReadMinutes,
  isImageSrc,
  isValidEmbedUrl,
  slugify,
  type EmbedPlatform,
  type League,
  type TiptapDoc,
  type TiptapNode,
  type TrueArticlePayload,
} from "@/lib/true-articles";

type ActionResult =
  | { ok: true; id: string; slug: string }
  | { ok: false; error: string };

const VALID_LEAGUES = new Set<League>(["NBA", "NFL", "MLB", "SOCCER", "NHL"]);

function validateNodes(nodes: TiptapNode[]): string | null {
  for (const node of nodes) {
    if (node.type === "articleImage") {
      const src = String(node.attrs?.src ?? "").trim();
      if (src && !isImageSrc(src)) {
        return "One of your inline image URLs is invalid.";
      }
    }

    if (node.type === "socialEmbed") {
      const platform = String(node.attrs?.platform ?? "x") as EmbedPlatform;
      const url = String(node.attrs?.url ?? "").trim();
      if (url && !isValidEmbedUrl(platform, url)) {
        return `Invalid ${platform} embed URL.`;
      }
    }

    if (Array.isArray(node.content)) {
      const childError = validateNodes(node.content);
      if (childError) return childError;
    }
  }
  return null;
}

function validatePayload(payload: TrueArticlePayload): string | null {
  const title = payload.title?.trim();
  const slug = slugify(payload.slug ?? "");
  const excerpt = payload.excerpt?.trim();

  if (!title) return "Title is required.";
  if (!slug) return "Slug is required.";
  if (!excerpt) return "Excerpt is required.";
  if (!VALID_LEAGUES.has(payload.league)) return "Invalid league.";
  if (
    !payload.content ||
    payload.content.type !== "doc" ||
    !Array.isArray(payload.content.content)
  ) {
    return "Invalid article content.";
  }

  if (payload.image && !isImageSrc(payload.image)) {
    return "Cover image is invalid.";
  }

  if (payload.status === "PUBLISHED" && !payload.image?.trim()) {
    return "A cover image is required before publishing.";
  }

  return validateNodes(payload.content.content);
}

async function requireAdmin() {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN" || session.user.banned) {
    return null;
  }
  return session.user;
}

function isUniqueConstraintError(err: unknown) {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === "P2002"
  );
}

export async function getPublishedTrueArticles(limit = 5) {
  return prisma.trueArticle.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [
      { featured: "desc" },
      { publishedAt: "desc" },
      { createdAt: "desc" },
    ],
    take: limit,
    select: {
      id: true,
      slug: true,
      title: true,
      excerpt: true,
      league: true,
      featured: true,
      image: true,
      imageCaption: true,
      imageCredit: true,
      readMinutes: true,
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

export async function getTrueArticles() {
  const user = await requireAdmin();
  if (!user) return [];

  return prisma.trueArticle.findMany({
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      slug: true,
      league: true,
      title: true,
      excerpt: true,
      status: true,
      featured: true,
      readMinutes: true,
      image: true,
      createdAt: true,
      updatedAt: true,
      publishedAt: true,
      author: {
        select: { id: true, name: true, image: true },
      },
    },
  });
}

export type TrueArticleList = Awaited<ReturnType<typeof getTrueArticles>>;

export async function createTrueArticle(
  payload: TrueArticlePayload
): Promise<ActionResult> {
  const user = await requireAdmin();
  if (!user) return { ok: false, error: "Unauthorized." };

  const validationError = validatePayload(payload);
  if (validationError) return { ok: false, error: validationError };

  const slug = slugify(payload.slug);
  const content = payload.content as unknown as Prisma.InputJsonValue;

  try {
    const article = await prisma.trueArticle.create({
      data: {
        title: payload.title.trim(),
        slug,
        league: payload.league,
        excerpt: payload.excerpt.trim(),
        image: payload.image?.trim() || null,
        imageCaption: payload.imageCaption?.trim() || null,
        content,
        status: payload.status,
        featured: Boolean(payload.featured),
        readMinutes: calculateReadMinutes(payload.content as TiptapDoc),
        publishedAt: payload.status === "PUBLISHED" ? new Date() : null,
        authorId: user.id,
      },
      select: { id: true, slug: true },
    });

    revalidatePath("/");
    revalidatePath("/admin/articles");
    revalidatePath("/admin/true-articles");
    revalidatePath(`/true-articles/${article.slug}`);

    return { ok: true, id: article.id, slug: article.slug };
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return { ok: false, error: "An article with this slug already exists." };
    }
    console.error("createTrueArticle error:", err);
    return { ok: false, error: "Failed to save article." };
  }
}

export async function updateTrueArticle(
  id: string,
  payload: TrueArticlePayload
): Promise<ActionResult> {
  const user = await requireAdmin();
  if (!user) return { ok: false, error: "Unauthorized." };

  const validationError = validatePayload(payload);
  if (validationError) return { ok: false, error: validationError };

  const existing = await prisma.trueArticle.findUnique({
    where: { id },
    select: { id: true, slug: true, publishedAt: true },
  });
  if (!existing) return { ok: false, error: "Article not found." };

  const slug = slugify(payload.slug);
  const content = payload.content as unknown as Prisma.InputJsonValue;

  try {
    const updated = await prisma.trueArticle.update({
      where: { id },
      data: {
        title: payload.title.trim(),
        slug,
        league: payload.league,
        excerpt: payload.excerpt.trim(),
        image: payload.image?.trim() || null,
        imageCaption: payload.imageCaption?.trim() || null,
        content,
        status: payload.status,
        featured: Boolean(payload.featured),
        readMinutes: calculateReadMinutes(payload.content as TiptapDoc),
        publishedAt:
          payload.status === "PUBLISHED"
            ? existing.publishedAt ?? new Date()
            : existing.publishedAt,
      },
      select: { id: true, slug: true },
    });

    revalidatePath("/");
    revalidatePath("/admin/articles");
    revalidatePath("/admin/true-articles");
    revalidatePath(`/true-articles/${existing.slug}`);
    revalidatePath(`/true-articles/${updated.slug}`);

    return { ok: true, id: updated.id, slug: updated.slug };
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return { ok: false, error: "An article with this slug already exists." };
    }
    console.error("updateTrueArticle error:", err);
    return { ok: false, error: "Failed to update article." };
  }
}

export async function deleteTrueArticle(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireAdmin();
  if (!user) return { ok: false, error: "Unauthorized." };

  try {
    const deleted = await prisma.trueArticle.delete({
      where: { id },
      select: { slug: true },
    });

    revalidatePath("/");
    revalidatePath("/admin/articles");
    revalidatePath("/admin/true-articles");
    revalidatePath(`/true-articles/${deleted.slug}`);

    return { ok: true };
  } catch (err) {
    console.error("deleteTrueArticle error:", err);
    return { ok: false, error: "Failed to delete article." };
  }
}

export async function getTrueArticleById(id: string) {
  const user = await requireAdmin();
  if (!user) return null;

  return prisma.trueArticle.findUnique({
    where: { id },
    select: {
      id: true,
      slug: true,
      league: true,
      title: true,
      excerpt: true,
      content: true,
      status: true,
      featured: true,
      readMinutes: true,
      image: true,
      imageCaption: true,
      createdAt: true,
      updatedAt: true,
      publishedAt: true,
      author: {
        select: { id: true, name: true, image: true },
      },
    },
  });
}