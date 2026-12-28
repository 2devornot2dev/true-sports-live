"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  getYouTubeEmbedUrl,
  type EmbedPlatform,
  type League,
  type TiptapDoc,
  type TiptapNode,
} from "@/lib/true-articles";

// const DEFAULT_PHOTO_CREDIT = "True Media Studios";

declare global {
  interface Window {
    twttr?: {
      widgets?: {
        load: (element?: HTMLElement) => void;
      };
    };
    instgrm?: {
      Embeds?: {
        process: () => void;
      };
    };
  }
}

export interface RenderableTrueArticle {
  title: string;
  excerpt: string;
  league: League;
  readMinutes: number;
  image: string | null;
  imageCaption: string | null;
  imageCredit?: string | null;
  publishedAt: string | Date | null;
  createdAt: string | Date;
  content: TiptapDoc | string;
  author: {
    id: string;
    name: string;
    image: string | null;
  };
}

function normalizeDoc(raw: TiptapDoc | string | null | undefined): TiptapDoc {
  if (!raw) return { type: "doc", content: [] };

  let current: unknown = raw;
  for (let i = 0; i < 2; i++) {
    if (typeof current === "string") {
      try {
        current = JSON.parse(current);
      } catch {
        return { type: "doc", content: [] };
      }
    }
  }

  if (
    current &&
    typeof current === "object" &&
    Array.isArray((current as TiptapDoc).content)
  ) {
    return current as TiptapDoc;
  }

  return { type: "doc", content: [] };
}

function loadScript(src: string, onReady: () => void) {
  const existing = document.querySelector<HTMLScriptElement>(
    `script[src="${src}"]`,
  );

  if (existing) {
    onReady();
    existing.addEventListener("load", onReady, { once: true });
    return () => existing.removeEventListener("load", onReady);
  }

  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  script.charset = "utf-8";
  script.addEventListener("load", onReady, { once: true });
  document.body.appendChild(script);

  return () => script.removeEventListener("load", onReady);
}

function normalizeXUrl(raw: string) {
  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, "");
    if (host === "x.com") url.hostname = "twitter.com";
    return url.toString();
  } catch {
    return raw;
  }
}

function normalizeInstagramUrl(raw: string) {
  try {
    const url = new URL(raw);
    url.search = "";
    url.hash = "";
    if (!url.pathname.endsWith("/")) url.pathname += "/";
    return url.toString();
  } catch {
    return raw;
  }
}

function isSafeHref(href: string) {
  return (
    href.startsWith("https://") ||
    href.startsWith("http://") ||
    href.startsWith("mailto:") ||
    href.startsWith("/")
  );
}

function XEmbed({ url }: { url: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const href = normalizeXUrl(url);

  useEffect(() => {
    return loadScript("https://platform.twitter.com/widgets.js", () => {
      window.twttr?.widgets?.load(containerRef.current ?? undefined);
    });
  }, [href]);

  return (
    <div ref={containerRef} className="my-8 flex justify-center">
      <blockquote className="twitter-tweet" data-dnt="true">
        <a href={href} target="_blank" rel="noopener noreferrer">
          View post on X
        </a>
      </blockquote>
    </div>
  );
}

function InstagramEmbed({ url }: { url: string }) {
  const permalink = normalizeInstagramUrl(url);

  useEffect(() => {
    return loadScript("https://www.instagram.com/embed.js", () => {
      window.instgrm?.Embeds?.process();
    });
  }, [permalink]);

  return (
    <div className="my-8 flex justify-center">
      <blockquote
        className="instagram-media"
        data-instgrm-permalink={permalink}
        data-instgrm-version="14"
        style={{ maxWidth: "540px", width: "100%", margin: "0 auto" }}
      >
        <a href={permalink} target="_blank" rel="noopener noreferrer">
          View this post on Instagram
        </a>
      </blockquote>
    </div>
  );
}

function YouTubeEmbed({ url }: { url: string }) {
  const embedUrl = getYouTubeEmbedUrl(url);
  if (!embedUrl) return null;

  return (
    <div className="my-8 aspect-video overflow-hidden rounded-xl border border-zinc-800 bg-black">
      <iframe
        src={embedUrl}
        title="YouTube video"
        className="h-full w-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </div>
  );
}

function renderInline(nodes: TiptapNode[] | undefined, keyPrefix: string) {
  if (!nodes) return null;
  return nodes.map((node, i) => {
    const key = `${keyPrefix}-${i}`;

    if (node.type === "hardBreak") {
      return <br key={key} />;
    }

    if (node.type !== "text") {
      return null;
    }

    let content: ReactNode = node.text ?? "";
    const marks = node.marks ?? [];

    for (const mark of marks) {
      if (mark.type === "bold") {
        content = <strong className="font-bold">{content}</strong>;
      } else if (mark.type === "italic") {
        content = <em className="italic">{content}</em>;
      } else if (mark.type === "strike") {
        content = <s className="line-through">{content}</s>;
      } else if (mark.type === "code") {
        content = (
          <code className="rounded bg-muted px-1.5 py-0.5 text-sm">
            {content}
          </code>
        );
      } else if (mark.type === "link") {
        const href = String(mark.attrs?.href ?? "");
        if (isSafeHref(href)) {
          content = (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 underline underline-offset-2 hover:text-blue-300"
            >
              {content}
            </a>
          );
        }
      }
    }

    return <span key={key}>{content}</span>;
  });
}

function renderNodes(
  nodes: TiptapNode[] | undefined,
  keyPrefix = "n",
): ReactNode {
  if (!nodes) return null;

  return nodes.map((node, i) => {
    const key = `${keyPrefix}-${i}`;

    switch (node.type) {
      case "paragraph":
        if (!node.content || node.content.length === 0) return null;
        return <p key={key}>{renderInline(node.content, key)}</p>;

      case "heading": {
        const level = Number(node.attrs?.level ?? 2);
        const children = renderInline(node.content, key);
        if (level === 3) {
          return (
            <h3
              key={key}
              className="pt-3 text-xl font-semibold tracking-tight leading-snug"
            >
              {children}
            </h3>
          );
        }
        return (
          <h2
            key={key}
            className="pt-4 text-2xl font-bold tracking-tight leading-snug"
          >
            {children}
          </h2>
        );
      }

      case "bulletList":
        return (
          <ul key={key} className="list-disc space-y-2 pl-6">
            {renderNodes(node.content, key)}
          </ul>
        );

      case "orderedList":
        return (
          <ol key={key} className="list-decimal space-y-2 pl-6">
            {renderNodes(node.content, key)}
          </ol>
        );

      case "listItem":
        return <li key={key}>{renderNodes(node.content, key)}</li>;

      case "blockquote":
        return (
          <blockquote
            key={key}
            className="my-6 border-l-4 border-primary py-1 pl-5 text-lg italic"
          >
            {renderNodes(node.content, key)}
          </blockquote>
        );

      case "horizontalRule":
        return <hr key={key} className="my-8 border-border" />;

      case "articleImage":
      case "image": {
        const src = String(node.attrs?.src ?? "").trim();
        const alt = String(node.attrs?.alt ?? "").trim();
        const caption = String(node.attrs?.caption ?? "").trim();
        const credit = String(node.attrs?.credit ?? "").trim();
        if (!src) return null;

        return (
          <figure key={key} className="my-8">
            <img
              src={src}
              alt={alt || caption || "Article image"}
              className="block h-auto w-full rounded-xl object-cover"
            />
            <figcaption className="mt-2 text-xs text-muted-foreground">
              {caption}
              {caption && credit ? " · " : ""}
              {credit}
            </figcaption>
          </figure>
        );
      }

      case "youtube": {
        const url = String(node.attrs?.src ?? node.attrs?.url ?? "").trim();
        if (!url) return null;
        return <YouTubeEmbed key={key} url={url} />;
      }

      case "socialEmbed": {
        const platform = String(node.attrs?.platform ?? "x") as EmbedPlatform;
        const url = String(node.attrs?.url ?? "").trim();
        if (!url) return null;

        if (platform === "x") return <XEmbed key={key} url={url} />;
        if (platform === "instagram")
          return <InstagramEmbed key={key} url={url} />;
        if (platform === "youtube") return <YouTubeEmbed key={key} url={url} />;
        return null;
      }

      default:
        return node.content ? renderNodes(node.content, key) : null;
    }
  });
}

function formatDate(value: string | Date | null | undefined) {
  const date = value ? new Date(value) : new Date();
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(safeDate);
}

export function TrueArticleRenderer({
  article,
}: {
  article: RenderableTrueArticle;
}) {
  const displayDate = formatDate(article.publishedAt ?? article.createdAt);
  const doc = normalizeDoc(article.content);
  const contentNodes = doc.content ?? [];
  const authorName = article.author?.name || "Author";
  const heroCaption = article.imageCaption?.trim() || "";
  const heroCredit = article.imageCredit?.trim() || "";

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 text-foreground sm:px-6">
      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <Badge variant="secondary" className="font-semibold">
            {article.league}
          </Badge>
          <span>{displayDate}</span>
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {article.readMinutes} min read
          </span>
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight leading-none sm:text-4xl">
          {article.title}
        </h1>

        <p className="text-lg text-muted-foreground leading-6">
          {article.excerpt}
        </p>

        <div className="flex items-center gap-2.5 pt-2">
          {article.author?.image ? (
            <img
              src={article.author.image}
              alt={authorName}
              className="h-9 w-9 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-sm font-semibold">
              {authorName.charAt(0).toUpperCase()}
            </span>
          )}
          <span className="text-sm font-semibold">{authorName}</span>
        </div>
      </header>

      {article.image && (
        <figure className="my-8">
          <img
            src={article.image}
            alt={heroCaption || article.title}
            className="block max-h-[520px] w-full rounded-xl object-cover"
          />
          {(heroCaption || heroCredit) && (
            <figcaption className="mt-2 text-xs text-muted-foreground">
              {heroCaption}
              {heroCaption && heroCredit ? " · " : ""}
              {heroCredit}
            </figcaption>
          )}
        </figure>
      )}

      <div className="space-y-5 text-[17px] leading-6 p-0 sm:p-2 bg-slate-100/5 rounded-sm">
        {renderNodes(contentNodes)}
      </div>
    </article>
  );
}
