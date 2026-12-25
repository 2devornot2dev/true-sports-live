"use server";

import { redis } from "@/lib/upstash";
import { getSession } from "@/lib/auth-session";
import {
  calculateReadMinutes,
  type TrueArticlePayload,
} from "@/lib/true-articles";
import type { RenderableTrueArticle } from "@/components/articles/true-articles/true-article-renderer";

const PREVIEW_TTL_SECONDS = 60 * 60; // 1 hour

function previewKey(previewId: string) {
  return `article-preview:${previewId}`;
}

export async function saveArticlePreview(
  payload: TrueArticlePayload,
  existingPreviewId?: string | null
): Promise<{ ok: true; previewId: string } | { ok: false; error: string }> {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN") {
    return { ok: false, error: "Unauthorized." };
  }

  const previewId = existingPreviewId?.trim() || crypto.randomUUID();

  const data: RenderableTrueArticle = {
    title: payload.title.trim() || "Untitled Article",
    excerpt: payload.excerpt.trim(),
    league: payload.league,
    readMinutes: calculateReadMinutes(payload.content),
    image: payload.image?.trim() || null,
    imageCaption: payload.imageCaption?.trim() || null,
    publishedAt: null,
    createdAt: new Date().toISOString(),
    content: payload.content,
    author: {
      id: session.user.id,
      name: session.user.name,
      image: session.user.image ?? null,
    },
  };

  try {
    await redis.set(previewKey(previewId), data, { ex: PREVIEW_TTL_SECONDS });
    return { ok: true, previewId };
  } catch (err) {
    console.error("saveArticlePreview error:", err);
    return { ok: false, error: "Failed to create preview." };
  }
}

export async function getArticlePreview(
  previewId: string
): Promise<RenderableTrueArticle | null> {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN") {
    return null;
  }

  try {
    return await redis.get<RenderableTrueArticle>(previewKey(previewId));
  } catch (err) {
    console.error("getArticlePreview error:", err);
    return null;
  }
}

export async function deleteArticlePreview(previewId: string) {
  const session = await getSession();
  if (!session || session.user.role !== "ADMIN") {
    return { ok: false as const, error: "Unauthorized." };
  }

  try {
    await redis.del(previewKey(previewId));
    return { ok: true as const };
  } catch (err) {
    console.error("deleteArticlePreview error:", err);
    return { ok: false as const, error: "Failed to delete preview." };
  }
}