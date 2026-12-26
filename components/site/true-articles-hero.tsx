"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Clock } from "lucide-react";
import { leagueAccent } from "@/lib/data";
import type { League } from "@/lib/true-articles";

const ROTATE_MS = 8000;

export interface HomeTrueArticle {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  league: League;
  featured?: boolean;
  image: string | null;
  imageCaption?: string | null;
  imageCredit?: string | null;
  readMinutes: number;
  publishedAt: Date | string | null;
  createdAt: Date | string;
  author: {
    id?: string;
    name: string;
    image?: string | null;
  };
}

function formatStaticDate(value: Date | string) {
  const date = new Date(value);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatRelativeTime(value: Date | string, mounted: boolean) {
  const date = new Date(value);
  if (!mounted) return formatStaticDate(date);

  const diffMs = Math.max(0, Date.now() - date.getTime());
  const minutes = Math.floor(diffMs / 60_000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return formatStaticDate(date);
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function TrueArticlesHero({
  articles,
}: {
  articles: HomeTrueArticle[];
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [progress, setProgress] = useState(0);
  const [mounted, setMounted] = useState(false);

  const elapsedRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);

  const count = articles?.length ?? 0;
  const safeIndex = count > 0 ? activeIndex % count : 0;

  useEffect(() => {
    setMounted(true);
  }, []);

  const selectIndex = useCallback(
    (nextIndex: number) => {
      if (count <= 0) return;
      const normalized = ((nextIndex % count) + count) % count;
      elapsedRef.current = 0;
      lastTickRef.current = null;
      setProgress(0);
      setActiveIndex(normalized);
    },
    [count]
  );

  useEffect(() => {
    if (count <= 1) return;

    if (isHovered) {
      lastTickRef.current = null;
      return;
    }

    let frameId = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        lastTickRef.current = null;
        frameId = requestAnimationFrame(tick);
        return;
      }

      if (lastTickRef.current === null) {
        lastTickRef.current = now;
      }

      const delta = Math.min(now - lastTickRef.current, 100);
      lastTickRef.current = now;
      elapsedRef.current += delta;

      if (elapsedRef.current >= ROTATE_MS) {
        elapsedRef.current = 0;
        setProgress(0);
        setActiveIndex((prev) => (prev + 1) % count);
      } else {
        setProgress((elapsedRef.current / ROTATE_MS) * 100);
      }

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      lastTickRef.current = null;
    };
  }, [count, isHovered]);

  if (!articles || count === 0) {
    return null;
  }

  const active = articles[safeIndex];
  const activeDate = active.publishedAt ?? active.createdAt;
  const otherArticles = articles.filter((_, idx) => idx !== safeIndex);
  const captionText = active.imageCaption?.trim();
  const creditText = active.imageCredit?.trim();

  return (
    <section
      aria-label="True Articles"
      className="relative w-full overflow-hidden pt-0 pb-4 sm:py-6 lg:py-8"
    >
      <style>{`
        @keyframes heroSlowZoom {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.08);
          }
        }
      `}</style>

      {/* Full-width background image (hidden on mobile) + dark edge overlays */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden md:block"
      >
        <img
          src="/images/true-bg.jpg"
          alt=""
          className="h-full w-full object-cover object-center"
        />
        {/* Subtle dim so hero content and More text stay sharp */}
        <div className="absolute inset-0 bg-black/45" />
        {/* Top & bottom dark edge fade */}
        <div className="absolute inset-0 bg-gradient-to-b from-background via-transparent to-background" />
        {/* Left & right dark edge fade */}
        <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-transparent to-background/95" />
      </div>

      {/* Centered content (full-width edge-to-edge on mobile) */}
      <div
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 sm:px-6 lg:grid-cols-12 lg:items-start"
      >
        {/* LEFT: FEATURED IMAGE WITH TEXT ON IMAGE */}
        <div className="min-w-0 lg:col-span-8">
          <div className="relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-none bg-background sm:min-h-[420px] sm:rounded-xl sm:shadow-2xl sm:shadow-black/60 lg:min-h-[460px]">
            {/* Clickable Slow Zooming Image */}
            <Link
              href={`/true-articles/${active.slug}`}
              aria-label={active.title}
              className="absolute inset-0 block"
            >
              {active.image ? (
                <img
                  key={active.id}
                  src={active.image}
                  alt={active.title}
                  style={{
                    animation: "heroSlowZoom 18s ease-in-out infinite",
                    animationPlayState: isHovered ? "paused" : "running",
                    willChange: "transform",
                  }}
                  className="h-full w-full object-cover object-center"
                />
              ) : (
                <div className="h-full w-full bg-zinc-950" />
              )}
            </Link>

            {/* Hard top gradient */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-2/5 bg-gradient-to-b from-background via-background/75 to-transparent" />

            {/* Clean bottom fade so headline/excerpt pop */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-background via-background/75 to-transparent" />

            {/* TOP BAR ON IMAGE: League + Inline Author */}
            <div className="pointer-events-none relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 pt-4 sm:px-6 sm:pt-5">
              <span
                className={`rounded-sm px-2 py-0.5 font-display text-[11px] font-bold uppercase tracking-widest ${
                  leagueAccent(active.league) ||
                  "bg-primary text-primary-foreground"
                }`}
              >
                {active.league}
              </span>

              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300">
                <div className="flex items-center gap-1.5">
                  {active.author.image ? (
                    <img
                      src={active.author.image}
                      alt={active.author.name}
                      className="h-5 w-5 rounded-full object-cover ring-1 ring-white/20"
                    />
                  ) : (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-zinc-800 text-[9px] font-bold text-white ring-1 ring-white/20">
                      {getInitials(active.author.name || "TS")}
                    </span>
                  )}
                  <span className="font-semibold text-white">
                    {active.author.name}
                  </span>
                </div>
                <span aria-hidden="true" className="text-zinc-500">
                  ·
                </span>
                <span>{formatRelativeTime(activeDate, mounted)}</span>
                <span aria-hidden="true" className="text-zinc-500">
                  ·
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {active.readMinutes} min read
                </span>
              </div>
            </div>

            {/* BOTTOM TEXT ON IMAGE: Headline + Excerpt + Read Story */}
            <div className="relative z-10 px-4 pb-5 sm:px-6 sm:pb-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/true-articles/${active.slug}`}
                    className="group block"
                  >
                    <h1 className="text-balance font-display text-2xl font-black uppercase leading-[1.06] tracking-tight text-white transition-colors group-hover:text-primary sm:text-3xl lg:text-4xl">
                      {active.title}
                    </h1>
                  </Link>

                  {active.excerpt && (
                    <p className="mt-2 max-w-2xl line-clamp-2 text-pretty text-sm leading-relaxed text-zinc-200/90 sm:text-[15px]">
                      {active.excerpt}
                    </p>
                  )}
                </div>

                <Link
                  href={`/true-articles/${active.slug}`}
                  className="inline-flex w-fit shrink-0 items-center justify-center rounded-full border border-white/80 bg-black/40 px-5 py-2 font-display text-xs font-bold uppercase tracking-widest text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-black"
                >
                  Read Story
                </Link>
              </div>

              {/* Subtle 8s switcher bars when 2+ True Articles exist */}
              {count > 1 && (
                <div className="mt-5 flex gap-2">
                  {articles.map((article, idx) => {
                    const isActive = idx === safeIndex;
                    return (
                      <button
                        key={article.id}
                        type="button"
                        onClick={() => selectIndex(idx)}
                        aria-label={`Show ${article.title}`}
                        className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25"
                      >
                        <div
                          className="h-full bg-white transition-none"
                          style={{
                            width: isActive ? `${progress}%` : "0%",
                          }}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Clean Caption / Credit directly below image */}
          {(captionText || creditText) && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-4 text-xs text-zinc-400 sm:px-1">
              <span className="min-w-0 truncate">{captionText}</span>
              {creditText && (
                <span className="shrink-0 text-[11px]">
                  Photo: {creditText}
                </span>
              )}
            </div>
          )}
        </div>

        {/* RIGHT: MORE (no background, no box) */}
        <aside className="flex min-w-0 flex-col px-4 sm:px-0 lg:col-span-4">
          <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-widest text-muted-foreground">
            More
          </h2>

          {otherArticles.length === 0 ? (
            <p className="border-t border-border/60 pt-4 text-sm text-muted-foreground">
              More stories coming soon.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-border/60 border-t border-border/60">
              {otherArticles.map((article) => {
                const itemDate = article.publishedAt ?? article.createdAt;

                return (
                  <Link
                    key={article.id}
                    href={`/true-articles/${article.slug}`}
                    className="group flex flex-col gap-1.5 py-4 first:pt-4"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-display text-[11px] font-bold uppercase tracking-widest ${leagueAccent(
                          article.league
                        )}`}
                      >
                        {article.league}
                      </span>
                      <span
                        aria-hidden="true"
                        className="size-1 rounded-full bg-border"
                      />
                      <span className="text-xs text-muted-foreground">
                        {formatRelativeTime(itemDate, mounted)}
                      </span>
                    </div>

                    <h3 className="line-clamp-2 text-pretty text-sm font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
                      {article.title}
                    </h3>

                    <span className="text-xs text-muted-foreground">
                      {article.author.name} · {article.readMinutes} min read
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}