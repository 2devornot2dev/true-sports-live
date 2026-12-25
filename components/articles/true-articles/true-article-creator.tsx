"use client";

import { useState } from "react";
import {
  type ArticleBlock,
  type League,
  type TrueArticlePayload,
  calculateReadMinutes,
  slugify,
} from "@/lib/true-articles";
import {
  createTrueArticle,
  updateTrueArticle,
} from "@/lib/actions/true-article-actions";

const LEAGUES: League[] = ["NBA", "NFL", "MLB", "SOCCER", "NHL"];

function createBlock(type: ArticleBlock["type"]): ArticleBlock {
  const id = crypto.randomUUID();
  switch (type) {
    case "heading":
      return { id, type: "heading", level: 2, text: "" };
    case "paragraph":
      return { id, type: "paragraph", text: "" };
    case "quote":
      return { id, type: "quote", text: "", attribution: "" };
    case "image":
      return { id, type: "image", url: "", alt: "", caption: "" };
    case "embed":
      return { id, type: "embed", platform: "x", url: "" };
  }
}

export function TrueArticleCreator() {
  const [articleId, setArticleId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [league, setLeague] = useState<League>("NBA");
  const [excerpt, setExcerpt] = useState("");
  const [image, setImage] = useState("");
  const [imageCaption, setImageCaption] = useState("");
  const [blocks, setBlocks] = useState<ArticleBlock[]>([
    createBlock("paragraph"),
  ]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const readMinutes = calculateReadMinutes(blocks);

  function handleTitleChange(value: string) {
    setTitle(value);
    if (!slugEdited) {
      setSlug(slugify(value));
    }
  }

  function addBlock(type: ArticleBlock["type"]) {
    setBlocks((prev) => [...prev, createBlock(type)]);
  }

  function updateBlock(id: string, patch: Partial<ArticleBlock>) {
    setBlocks((prev) =>
      prev.map((block) =>
        block.id === id ? ({ ...block, ...patch } as ArticleBlock) : block
      )
    );
  }

  function moveBlock(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= blocks.length) return;
    setBlocks((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function removeBlock(id: string) {
    setBlocks((prev) => prev.filter((b) => b.id !== id));
  }

  async function handleSubmit(status: "DRAFT" | "PUBLISHED") {
    setError(null);
    setSuccess(null);

    if (!title.trim() || !slug.trim() || !excerpt.trim()) {
      setError("Title, slug, and excerpt are required.");
      return;
    }

    if (status === "PUBLISHED") {
      if (!image.trim()) {
        setError("A cover image URL is required before publishing.");
        return;
      }
      if (blocks.length === 0) {
        setError("Add at least one content block before publishing.");
        return;
      }
    }

    const payload: TrueArticlePayload = {
      title: title.trim(),
      slug: slug.trim(),
      league,
      excerpt: excerpt.trim(),
      image: image.trim() || null,
      imageCaption: imageCaption.trim() || null,
      content: blocks,
      status,
      readMinutes,
    };

    try {
      setSaving(true);
      const result = articleId
        ? await updateTrueArticle(articleId, payload)
        : await createTrueArticle(payload);

      if (!result.ok) {
        throw new Error(result.error);
      }

      setArticleId(result.id);
      setSlug(result.slug);
      setSuccess(
        status === "PUBLISHED" ? "Article published." : "Draft saved."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">
          {articleId ? "Edit Article" : "New Article"}
        </h1>
        <span className="text-sm text-neutral-500">{readMinutes} min read</span>
      </div>

      {/* Metadata */}
      <div className="space-y-4 rounded-xl border border-neutral-200 p-4">
        <input
          type="text"
          placeholder="Article headline"
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-lg font-semibold"
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            placeholder="url-slug"
            value={slug}
            onChange={(e) => {
              setSlugEdited(true);
              setSlug(slugify(e.target.value));
            }}
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
          />

          <select
            value={league}
            onChange={(e) => setLeague(e.target.value as League)}
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
          >
            {LEAGUES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        <textarea
          placeholder="Short excerpt / summary"
          rows={2}
          value={excerpt}
          onChange={(e) => setExcerpt(e.target.value)}
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
        />

        {/* Cover image (swap input for your file uploader if you have one) */}
        <div className="space-y-2">
          <input
            type="url"
            placeholder="Main cover image URL"
            value={image}
            onChange={(e) => setImage(e.target.value)}
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Cover image caption / credit (optional)"
            value={imageCaption}
            onChange={(e) => setImageCaption(e.target.value)}
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
          />
          {image && (
            <img
              src={image}
              alt="Cover preview"
              className="max-h-64 w-full rounded-lg object-cover"
            />
          )}
        </div>
      </div>

      {/* Content blocks */}
      <div className="space-y-4">
        {blocks.map((block, index) => (
          <div
            key={block.id}
            className="space-y-2 rounded-xl border border-neutral-200 p-4"
          >
            <div className="flex items-center justify-between text-xs font-medium uppercase text-neutral-500">
              <span>{block.type}</span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => moveBlock(index, -1)}
                  disabled={index === 0}
                  className="rounded border px-2 py-0.5 disabled:opacity-40"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => moveBlock(index, 1)}
                  disabled={index === blocks.length - 1}
                  className="rounded border px-2 py-0.5 disabled:opacity-40"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => removeBlock(block.id)}
                  className="rounded border px-2 py-0.5 text-red-600"
                >
                  Delete
                </button>
              </div>
            </div>

            {block.type === "heading" && (
              <div className="flex gap-2">
                <select
                  value={block.level}
                  onChange={(e) =>
                    updateBlock(block.id, {
                      level: Number(e.target.value) as 2 | 3,
                    })
                  }
                  className="rounded-lg border border-neutral-300 px-2 py-2 text-sm"
                >
                  <option value={2}>H2</option>
                  <option value={3}>H3</option>
                </select>
                <input
                  type="text"
                  placeholder="Section heading"
                  value={block.text}
                  onChange={(e) =>
                    updateBlock(block.id, { text: e.target.value })
                  }
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 font-semibold"
                />
              </div>
            )}

            {block.type === "paragraph" && (
              <textarea
                rows={4}
                placeholder="Write paragraph..."
                value={block.text}
                onChange={(e) =>
                  updateBlock(block.id, { text: e.target.value })
                }
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
              />
            )}

            {block.type === "quote" && (
              <div className="space-y-2">
                <textarea
                  rows={2}
                  placeholder="Pull quote..."
                  value={block.text}
                  onChange={(e) =>
                    updateBlock(block.id, { text: e.target.value })
                  }
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 italic text-sm"
                />
                <input
                  type="text"
                  placeholder="Attribution (optional)"
                  value={block.attribution ?? ""}
                  onChange={(e) =>
                    updateBlock(block.id, { attribution: e.target.value })
                  }
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
            )}

            {block.type === "image" && (
              <div className="space-y-2">
                <input
                  type="url"
                  placeholder="Sub-image URL"
                  value={block.url}
                  onChange={(e) =>
                    updateBlock(block.id, { url: e.target.value })
                  }
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Alt text"
                    value={block.alt ?? ""}
                    onChange={(e) =>
                      updateBlock(block.id, { alt: e.target.value })
                    }
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Caption / photo credit"
                    value={block.caption ?? ""}
                    onChange={(e) =>
                      updateBlock(block.id, { caption: e.target.value })
                    }
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                {block.url && (
                  <img
                    src={block.url}
                    alt={block.alt ?? "Preview"}
                    className="max-h-56 w-full rounded-lg object-cover"
                  />
                )}
              </div>
            )}

            {block.type === "embed" && (
              <div className="flex gap-2">
                <select
                  value={block.platform}
                  onChange={(e) =>
                    updateBlock(block.id, {
                      platform: e.target.value as "x" | "instagram",
                    })
                  }
                  className="rounded-lg border border-neutral-300 px-2 py-2 text-sm"
                >
                  <option value="x">X / Twitter</option>
                  <option value="instagram">Instagram</option>
                </select>
                <input
                  type="url"
                  placeholder={
                    block.platform === "x"
                      ? "https://x.com/user/status/..."
                      : "https://www.instagram.com/p/..."
                  }
                  value={block.url}
                  onChange={(e) =>
                    updateBlock(block.id, { url: e.target.value })
                  }
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Add block toolbar */}
      <div className="flex flex-wrap gap-2">
        {(["paragraph", "heading", "quote", "image", "embed"] as const).map(
          (type) => (
            <button
              key={type}
              type="button"
              onClick={() => addBlock(type)}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm capitalize hover:bg-neutral-50"
            >
              + {type}
            </button>
          )
        )}
      </div>

      {/* Status messages */}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {success && <p className="text-sm text-green-600">{success}</p>}

      {/* Save / Publish */}
      <div className="flex justify-end gap-3 border-t pt-4">
        <button
          type="button"
          disabled={saving}
          onClick={() => handleSubmit("DRAFT")}
          className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          Save Draft
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => handleSubmit("PUBLISHED")}
          className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {saving ? "Saving..." : "Publish"}
        </button>
      </div>
    </div>
  );
}