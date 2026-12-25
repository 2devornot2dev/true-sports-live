export type League = "NBA" | "NFL" | "MLB" | "SOCCER" | "NHL";

export type ArticleBlock =
  | { id: string; type: "heading"; level: 2 | 3; text: string }
  | { id: string; type: "paragraph"; text: string }
  | { id: string; type: "quote"; text: string; attribution?: string }
  | { id: string; type: "image"; url: string; alt?: string; caption?: string }
  | { id: string; type: "embed"; platform: "x" | "instagram"; url: string };

export type TrueArticlePayload = {
  title: string;
  slug: string;
  league: League;
  excerpt: string;
  image: string | null;
  imageCaption: string | null;
  content: ArticleBlock[];
  status: "DRAFT" | "PUBLISHED";
  readMinutes: number;
};

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function calculateReadMinutes(blocks: ArticleBlock[]) {
  const text = blocks
    .map((b) => {
      if (b.type === "heading" || b.type === "paragraph" || b.type === "quote") {
        return b.text;
      }
      return "";
    })
    .join(" ");

  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}