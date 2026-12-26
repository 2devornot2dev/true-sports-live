"use client";

import { useCallback, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  UploadCloud,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  EMPTY_DOC,
  calculateReadMinutes,
  slugify,
  type League,
  type TiptapDoc,
  type TrueArticlePayload,
} from "@/lib/true-articles";
import {
  createTrueArticle,
  updateTrueArticle,
} from "@/lib/actions/true-article-actions";
import {
  deleteArticlePreview,
  saveArticlePreview,
} from "@/lib/actions/upstash-actions";
import { RichTextEditor } from "./rich-text-editor";
import { TrueArticleRenderer } from "@/components/articles/true-articles/true-article-renderer";

const LEAGUES: { value: League; label: string }[] = [
  { value: "NBA", label: "NBA" },
  { value: "NFL", label: "NFL" },
  { value: "NHL", label: "NHL" },
  { value: "MLB", label: "MLB" },
  { value: "SOCCER", label: "Soccer" },
];

export default function CreateNewArticle() {
  const getDocRef = useRef<(() => TiptapDoc) | null>(null);

  const [articleId, setArticleId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("media");
  const [dragActive, setDragActive] = useState(false);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [league, setLeague] = useState<League>("NBA");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState<TiptapDoc>(EMPTY_DOC);
  const [image, setImage] = useState("");
  const [imageCaption, setImageCaption] = useState("");
  const [featured, setFeatured] = useState(false);

  const [savingStatus, setSavingStatus] = useState<
    "DRAFT" | "PUBLISHED" | null
  >(null);
  const [previewing, setPreviewing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const readMinutes = calculateReadMinutes(content);
  const isBusy = savingStatus !== null || previewing;
  const previewUrl = previewId ? `/admin/articles/${previewId}` : null;

  const handleCoverFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        // Data URL for now — swap for your S3 / R2 / Vercel Blob upload URL before heavy prod use.
        setImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }, []);

  function getLatestContent(): TiptapDoc {
    const raw = getDocRef.current?.() ?? content;
    return JSON.parse(JSON.stringify(raw)) as TiptapDoc;
  }

  function buildPayload(status: "DRAFT" | "PUBLISHED"): TrueArticlePayload {
    const latestContent = getLatestContent();
    return {
      title: title.trim(),
      slug: slug.trim(),
      league,
      excerpt: excerpt.trim(),
      image: image.trim() || null,
      imageCaption: imageCaption.trim() || null,
      content: latestContent,
      status,
      readMinutes: calculateReadMinutes(latestContent),
      featured,
    };
  }

  async function handleOpenPreview() {
    setError(null);
    setSuccess(null);

    // Open blank tab synchronously inside click handler so popup blockers don't kill it after await
    const previewWindow = window.open("", "_blank");

    try {
      setPreviewing(true);
      const payload = buildPayload("DRAFT");
      setContent(payload.content);

      const result = await saveArticlePreview(payload, previewId);
      if (!result.ok) {
        throw new Error(result.error);
      }

      const url = `/admin/articles/${result.previewId}`;
      setPreviewId(result.previewId);

      if (previewWindow && !previewWindow.closed) {
        previewWindow.opener = null;
        previewWindow.location.href = url;
      } else {
        window.open(url, "_blank", "noopener,noreferrer");
      }

      setSuccess("1-hour preview ready.");
    } catch (err) {
      if (previewWindow && !previewWindow.closed) {
        previewWindow.close();
      }
      setError(err instanceof Error ? err.message : "Failed to open preview.");
    } finally {
      setPreviewing(false);
    }
  }

  async function handleSubmit(status: "DRAFT" | "PUBLISHED") {
    setError(null);
    setSuccess(null);

    if (!title.trim() || !slug.trim() || !excerpt.trim()) {
      setError("Title, slug, and excerpt are required.");
      return;
    }

    if (status === "PUBLISHED" && !image.trim()) {
      setError("A cover image is required before publishing.");
      return;
    }

    const payload = buildPayload(status);

    try {
      setSavingStatus(status);
      const result = articleId
        ? await updateTrueArticle(articleId, payload)
        : await createTrueArticle(payload);

      if (!result.ok) {
        throw new Error(result.error);
      }

      setArticleId(result.id);
      setSlug(result.slug);

      if (status === "PUBLISHED" && previewId) {
        await deleteArticlePreview(previewId);
        setPreviewId(null);
      }

      setSuccess(
        status === "PUBLISHED" ? "Article published." : "Draft saved."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSavingStatus(null);
    }
  }

  return (
    <div className="relative bg-zinc-950 text-zinc-100 lg:flex lg:h-[calc(100dvh-5rem)] lg:flex-col lg:overflow-hidden">
      <div className="relative z-10 flex min-h-0 w-full max-w-6xl flex-1 flex-col px-4 sm:px-8">
        <div className="mb-5 flex shrink-0 flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              {articleId ? "Edit article" : "New article"}
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Drafts save privately until you publish them.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isBusy}
              onClick={handleOpenPreview}
              className="border-zinc-800 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 hover:text-white"
            >
              {previewing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <ExternalLink className="mr-2 h-4 w-4" />
              )}
              1hr Preview
            </Button>

            <Button
              type="button"
              variant="outline"
              disabled={isBusy}
              onClick={() => handleSubmit("DRAFT")}
              className="border-zinc-700 bg-zinc-900 text-zinc-100 hover:bg-zinc-800"
            >
              {savingStatus === "DRAFT" && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save draft
            </Button>

            <Button
              type="button"
              disabled={isBusy}
              onClick={() => handleSubmit("PUBLISHED")}
              className="bg-zinc-100 text-zinc-950 hover:bg-zinc-300"
            >
              {savingStatus === "PUBLISHED" && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Publish
            </Button>
          </div>
        </div>

        {error && (
          <div className="mb-4 flex shrink-0 items-center gap-2 rounded-md border border-red-900/50 bg-red-950/50 px-4 py-3 text-sm text-red-400">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="mb-4 flex shrink-0 items-center justify-between gap-2 rounded-md border border-emerald-900/50 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-400">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
            {previewUrl && (
              <a
                href={previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline underline-offset-2 hover:text-emerald-300"
              >
                Open preview
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        )}

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-8 lg:grid-cols-5 lg:gap-10">
          {/* LEFT: FIELDS (pinned) + CONTENT (scrollable) */}
          <div className="flex min-h-0 flex-col gap-5 lg:col-span-3">
            <div className="grid shrink-0 grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="title" className="text-zinc-400">
                  Title
                </Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => {
                    const value = e.target.value;
                    setTitle(value);
                    if (!slugEdited) setSlug(slugify(value));
                  }}
                  className="border-zinc-800 bg-zinc-900 text-zinc-100 placeholder:text-zinc-600 focus-visible:ring-zinc-600"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="slug" className="text-zinc-400">
                  Slug
                </Label>
                <Input
                  id="slug"
                  value={slug}
                  onChange={(e) => {
                    setSlugEdited(true);
                    setSlug(slugify(e.target.value));
                  }}
                  className="border-zinc-800 bg-zinc-900 text-zinc-100 placeholder:text-zinc-600 focus-visible:ring-zinc-600"
                />
              </div>
            </div>

            <div className="grid shrink-0 grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-zinc-400">League</Label>
                <Select
                  value={league}
                  onValueChange={(value) => {
                    if (value) setLeague(value as League);
                  }}
                >
                  <SelectTrigger className="w-full border-zinc-800 bg-zinc-900 text-zinc-100">
                    <SelectValue placeholder="Select league" />
                  </SelectTrigger>
                  <SelectContent className="border-zinc-800 bg-zinc-900 text-zinc-100">
                    {LEAGUES.map((l) => (
                      <SelectItem key={l.value} value={l.value}>
                        {l.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-zinc-400">Read minutes (auto)</Label>
                <div className="flex h-9 items-center gap-2 rounded-md border border-zinc-800 bg-zinc-900/60 px-3 text-sm text-zinc-300">
                  <Clock className="h-4 w-4 text-zinc-500" />
                  <span>{readMinutes} min read</span>
                </div>
              </div>
            </div>

            <div className="shrink-0 space-y-1.5">
              <Label htmlFor="excerpt" className="text-zinc-400">
                Excerpt
              </Label>
              <Textarea
                id="excerpt"
                rows={2}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                className="border-zinc-800 bg-zinc-900 text-zinc-100 placeholder:text-zinc-600 focus-visible:ring-zinc-600"
              />
            </div>

            <div className="flex min-h-[300px] flex-1 flex-col space-y-1.5 lg:min-h-0">
              <div className="flex shrink-0 items-center justify-between">
                <Label className="text-zinc-400">Content</Label>
                <span className="text-[11px] text-zinc-500">
                  Insert images, X, IG &amp; YouTube right at your cursor
                </span>
              </div>
              <RichTextEditor
                value={content}
                onChange={setContent}
                getDocRef={getDocRef}
              />
            </div>

            <div className="flex shrink-0 items-center gap-2 pb-1">
              <Checkbox
                id="featured"
                checked={featured}
                onCheckedChange={(checked) => setFeatured(Boolean(checked))}
                className="border-zinc-700 data-[state=checked]:bg-zinc-100 data-[state=checked]:text-zinc-950"
              />
              <Label htmlFor="featured" className="font-normal text-zinc-300">
                Feature this article
              </Label>
            </div>
          </div>

          {/* RIGHT: MEDIA / PREVIEW TABS (independently scrollable) */}
          <div className="flex min-h-0 flex-col lg:col-span-2">
            <Tabs
              value={activeTab}
              onValueChange={(nextTab) => {
                if (nextTab === "preview") {
                  setContent(getLatestContent());
                }
                setActiveTab(nextTab);
              }}
              className="flex min-h-0 flex-1 flex-col"
            >
              <TabsList className="w-fit shrink-0 border border-zinc-800 bg-zinc-900">
                <TabsTrigger value="media">Media</TabsTrigger>
                <TabsTrigger value="preview">Preview</TabsTrigger>
              </TabsList>

              <TabsContent
                value="media"
                className="mt-4 min-h-0 flex-1 space-y-5 overflow-y-auto pr-1"
              >
                <div>
                  <Label className="mb-2 block text-zinc-400">
                    Cover image
                  </Label>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragActive(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) handleCoverFile(file);
                    }}
                    className={`relative aspect-video w-full rounded-lg border-2 border-dashed transition-colors ${
                      dragActive
                        ? "border-zinc-400 bg-zinc-900"
                        : "border-zinc-800 bg-zinc-900/50"
                    }`}
                  >
                    {image ? (
                      <>
                        <img
                          src={image}
                          alt="Cover preview"
                          className="h-full w-full rounded-lg object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setImage("")}
                          className="absolute top-2 right-2 rounded-full bg-black/70 p-1.5 text-zinc-300 hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : (
                      <label className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-2 text-zinc-500">
                        <UploadCloud className="h-6 w-6" />
                        <span className="text-xs">
                          Drag an image, or click to browse
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleCoverFile(file);
                          }}
                        />
                      </label>
                    )}
                  </div>

                  <Input
                    type="url"
                    placeholder="Or paste cover image URL (https://...)"
                    value={image.startsWith("data:") ? "" : image}
                    onChange={(e) => setImage(e.target.value)}
                    className="mt-2 border-zinc-800 bg-zinc-900 text-zinc-100 placeholder:text-zinc-600 focus-visible:ring-zinc-600"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="imageCaption" className="text-zinc-400">
                    Cover caption / credit{" "}
                    <span className="text-zinc-600">(optional)</span>
                  </Label>
                  <Input
                    id="imageCaption"
                    placeholder="e.g. Photo: Getty Images"
                    value={imageCaption}
                    onChange={(e) => setImageCaption(e.target.value)}
                    className="border-zinc-800 bg-zinc-900 text-zinc-100 placeholder:text-zinc-600 focus-visible:ring-zinc-600"
                  />
                </div>
              </TabsContent>

              <TabsContent
                value="preview"
                className="mt-4 min-h-0 flex-1 overflow-y-auto rounded-lg border border-zinc-800 bg-background text-foreground"
              >
                <TrueArticleRenderer
                  article={{
                    title: title.trim() || "Untitled article",
                    excerpt: excerpt.trim(),
                    league,
                    readMinutes,
                    image: image.trim() || null,
                    imageCaption: imageCaption.trim() || null,
                    publishedAt: null,
                    createdAt: new Date().toISOString(),
                    content,
                    author: {
                      id: "preview",
                      name: "Author",
                      image: null,
                    },
                  }}
                />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
}