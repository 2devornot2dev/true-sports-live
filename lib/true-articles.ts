export type League = "NBA" | "NFL" | "MLB" | "SOCCER" | "NHL";

export interface TiptapMark {
  type: string;
  attrs?: Record<string, unknown>;
}

export interface TiptapNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TiptapNode[];
  marks?: TiptapMark[];
  text?: string;
}

export interface TiptapDoc {
  type: "doc";
  content: TiptapNode[];
}

export const EMPTY_DOC: TiptapDoc = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export type EmbedPlatform = "x" | "instagram" | "youtube";

export type TrueArticlePayload = {
  title: string;
  slug: string;
  league: League;
  excerpt: string;
  image: string | null;
  imageCaption: string | null;
  content: TiptapDoc;
  status: "DRAFT" | "PUBLISHED";
  readMinutes: number;
  featured: boolean;
};

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function extractText(node: TiptapNode): string {
  if (node.text) return node.text;
  if (!node.content) return "";
  return node.content.map(extractText).join(" ");
}

export function calculateReadMinutes(doc: TiptapDoc | null | undefined) {
  if (!doc || !Array.isArray(doc.content)) return 1;
  const text = extractText(doc);
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function isImageSrc(value: string) {
  return isHttpUrl(value) || /^data:image\/[a-zA-Z0-9+.-]+;base64,/.test(value);
}

export function isValidEmbedUrl(platform: EmbedPlatform, value: string) {
  if (!isHttpUrl(value)) return false;
  const host = new URL(value).hostname.replace(/^www\./, "").replace(/^m\./, "");
  if (platform === "x") {
    return host === "x.com" || host === "twitter.com";
  }
  if (platform === "instagram") {
    return host === "instagram.com";
  }
  return host === "youtube.com" || host === "youtu.be";
}

export function getYouTubeEmbedUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, "").replace(/^m\./, "");
    let id: string | null = null;

    if (host === "youtu.be") {
      id = url.pathname.slice(1).split("/")[0] || null;
    } else if (host === "youtube.com") {
      if (url.pathname === "/watch") {
        id = url.searchParams.get("v");
      } else if (
        url.pathname.startsWith("/embed/") ||
        url.pathname.startsWith("/shorts/") ||
        url.pathname.startsWith("/live/")
      ) {
        id = url.pathname.split("/")[2] || null;
      }
    }

    return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  } catch {
    return null;
  }
}