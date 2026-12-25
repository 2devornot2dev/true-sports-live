"use client";

import { useEffect, useRef } from "react";
import { Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ArticleBlock, League } from "@/lib/true-articles";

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
  publishedAt: string | Date | null;
  createdAt: string | Date;
  content: ArticleBlock[];
  author: {
    id: string;
    name: string;
    image: string | null;
  };
}

function loadScript(src: string, onReady: () => void) {
  const existing = document.querySelector<HTMLScriptElement>(
    `script[src="${src}"]`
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
    if (host === "x.com") {
      url.hostname = "twitter.com";
    }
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
    if (!url.pathname.endsWith("/")) {
      url.pathname += "/";
    }
    return url.toString();
  } catch {
    return raw;
  }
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

function formatDate(value: string | Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

export function TrueArticleRenderer({
  article,
}: {
  article: RenderableTrueArticle;
}) {
  const displayDate = formatDate(article.publishedAt ?? article.createdAt);

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      {/* Header */}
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

        <h1 className="text-3xl font-extrabold tracking-tight leading-tight sm:text-4xl">
          {article.title}
        </h1>

        <p className="text-lg text-muted-foreground leading-relaxed">
          {article.excerpt}
        </p>

        {/* Author */}
        <div className="flex items-center gap-2.5 pt-2">
          {article.author.image ? (
            <img
              src={article.author.image}
              alt={article.author.name}
              className="h-9 w-9 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-sm font-semibold">
              {article.author.name.charAt(0).toUpperCase()}
            </span>
          )}
          <span className="text-sm font-semibold">{article.author.name}</span>
        </div>
      </header>

      {/* Main / Cover Image */}
      {article.image && (
        <figure className="my-8">
          <img
            src={article.image}
            alt={article.imageCaption || article.title}
            className="w-full rounded-xl object-cover max-h-[520px]"
          />
          {article.imageCaption && (
            <figcaption className="mt-2 text-xs text-muted-foreground">
              {article.imageCaption}
            </figcaption>
          )}
        </figure>
      )}

      {/* Body blocks */}
      <div className="space-y-6 text-[17px] leading-8">
        {article.content.map((block) => {
          switch (block.type) {
            case "heading": {
              if (!block.text.trim()) return null;
              return block.level === 2 ? (
                <h2
                  key={block.id}
                  className="pt-4 text-2xl font-bold tracking-tight leading-snug"
                >
                  {block.text}
                </h2>
              ) : (
                <h3
                  key={block.id}
                  className="pt-3 text-xl font-semibold tracking-tight leading-snug"
                >
                  {block.text}
                </h3>
              );
            }

            case "paragraph": {
              if (!block.text.trim()) return null;
              return (
                <p key={block.id} className="whitespace-pre-line">
                  {block.text}
                </p>
              );
            }

            case "quote": {
              if (!block.text.trim()) return null;
              return (
                <blockquote
                  key={block.id}
                  className="my-6 border-l-4 border-primary pl-5 py-1 italic text-lg"
                >
                  <p>{block.text}</p>
                  {block.attribution && (
                    <footer className="mt-2 text-sm not-italic text-muted-foreground">
                      — {block.attribution}
                    </footer>
                  )}
                </blockquote>
              );
            }

            case "image": {
              if (!block.url.trim()) return null;
              return (
                <figure key={block.id} className="my-8">
                  <img
                    src={block.url}
                    alt={block.alt || block.caption || ""}
                    className="w-full rounded-xl object-cover"
                  />
                  {block.caption && (
                    <figcaption className="mt-2 text-xs text-muted-foreground">
                      {block.caption}
                    </figcaption>
                  )}
                </figure>
              );
            }

            case "embed": {
              if (!block.url.trim()) return null;
              return block.platform === "x" ? (
                <XEmbed key={block.id} url={block.url} />
              ) : (
                <InstagramEmbed key={block.id} url={block.url} />
              );
            }
          }
        })}
      </div>
    </article>
  );
}