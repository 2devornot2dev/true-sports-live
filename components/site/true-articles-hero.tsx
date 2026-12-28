"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Clock } from "lucide-react";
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
  const captionLabel = [
    active.imageCaption?.trim(),
    active.imageCredit?.trim() ? `Photo: ${active.imageCredit.trim()}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <section
      aria-label="True Articles"
      className="relative w-full overflow-hidden bg-background py-0 md:py-7 lg:py-9"
    >
      {/* Full-width TS shimmer background (desktop/tablet only) + deeper edge fades */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden overflow-hidden md:block"
      >
        <div className="true-bg-shimmer">
          <img
            src="/images/true-bg.jpg"
            alt=""
            className="h-full w-full object-cover object-center"
          />
          <img
            src="/images/true-bg.jpg"
            alt=""
            className="true-bg-shimmer-overlay h-full w-full object-cover object-center"
          />
        </div>

        {/* Top & bottom edges: deeper solid app bg -> transparent */}
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-background from-15% via-background/75 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-background from-15% via-background/75 to-transparent" />
        {/* Left & right edges: deeper solid app bg -> transparent (keeps inner TS wings visible) */}
        <div className="absolute inset-y-0 left-0 w-[22%] bg-gradient-to-r from-background from-15% via-background/80 via-50% to-transparent" />
        <div className="absolute inset-y-0 right-0 w-[22%] bg-gradient-to-l from-background from-15% via-background/80 via-50% to-transparent" />
      </div>

      {/* Centered hero container (full-width edge-to-edge on mobile) */}
      <div
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="relative z-10 mx-auto w-full md:max-w-3xl md:px-6 lg:max-w-4xl xl:max-w-5xl"
      >
        <div className="overflow-hidden rounded-none bg-background md:rounded-xl md:shadow-2xl md:shadow-black/80">
          {/* MAIN IMAGE STAGE */}
          <div className="relative flex min-h-[380px] flex-col justify-between overflow-hidden sm:min-h-[440px] lg:min-h-[500px]">
            {/* Crossfading Clickable Slow-Zooming Images */}
            <Link
              href={`/true-articles/${active.slug}`}
              aria-label={active.title}
              className="absolute inset-0 block bg-zinc-950"
            >
              {articles.map((article, idx) => {
                const isSlideActive = idx === safeIndex;
                return (
                  <div
                    key={article.id}
                    aria-hidden={!isSlideActive}
                    className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                      isSlideActive ? "z-[1] opacity-100" : "z-0 opacity-0"
                    }`}
                  >
                    {article.image ? (
                      <img
                        src={article.image}
                        alt={article.title}
                        style={{
                          animation: "heroSlowZoom 18s ease-in-out infinite",
                          animationPlayState:
                            isHovered || !isSlideActive ? "paused" : "running",
                          willChange: "transform",
                        }}
                        className="h-full w-full object-cover object-center"
                      />
                    ) : (
                      <div className="h-full w-full bg-zinc-950" />
                    )}
                  </div>
                );
              })}
            </Link>

            {/* Hard top gradient */}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-1/3 bg-gradient-to-b from-background via-background/70 to-transparent" />

            {/* Rich bottom fade for clean editorial legibility */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-3/5 bg-gradient-to-t from-background via-background/85 to-transparent" />

            {/* TOP ROW: League left + quiet Photo Caption/Credit right */}
            <div
              key={`top-${active.id}`}
              className="hero-content-fade pointer-events-none relative z-10 flex items-center justify-between gap-4 px-5 pt-5 sm:px-8 sm:pt-6"
            >
              <span
                className={`rounded-sm px-2 py-0.5 font-display text-[11px] font-bold uppercase tracking-widest ${
                  leagueAccent(active.league) ||
                  "bg-primary text-primary-foreground"
                }`}
              >
                {active.league}
              </span>

              {captionLabel && (
                <span className="max-w-[60%] truncate text-[11px] tracking-wide text-zinc-400/90">
                  {captionLabel}
                </span>
              )}
            </div>

            {/* BOTTOM EDITORIAL LOCKUP */}
            <div
              key={`body-${active.id}`}
              className="hero-content-fade relative z-10 px-5 pb-6 sm:px-8 sm:pb-7"
            >
              {/* Headline + Excerpt tight together */}
              <div className="max-w-3xl">
                <Link
                  href={`/true-articles/${active.slug}`}
                  className="group block"
                >
                  <h1 className="line-clamp-3 text-balance font-display text-xl font-black uppercase leading-[1.08] tracking-tight text-white transition-colors group-hover:text-primary sm:text-2xl lg:text-3xl">
                    {active.title}
                  </h1>
                </Link>

                {active.excerpt && (
                  <p className="mt-2 max-w-2xl line-clamp-2 text-pretty text-xs leading-relaxed text-zinc-300 sm:text-sm">
                    {active.excerpt}
                  </p>
                )}
              </div>

              {/* Clean Footer Row: 2-line Author Byline left + Read Story CTA right */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-4">
                <div className="flex items-center gap-3">
                  {active.author.image ? (
                    <img
                      src={active.author.image}
                      alt={active.author.name}
                      className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-white/20"
                    />
                  ) : (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-800/90 text-[11px] font-bold text-white ring-1 ring-white/20">
                      {getInitials(active.author.name || "TS")}
                    </span>
                  )}

                  <div className="flex flex-col">
                    <span className="text-sm font-semibold leading-none text-white">
                      {active.author.name}
                    </span>
                    <div className="mt-1 flex items-center gap-1.5 text-xs leading-none text-zinc-400">
                      <span>{formatRelativeTime(activeDate, mounted)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {active.readMinutes} min read
                      </span>
                    </div>
                  </div>
                </div>

                <Link
                  href={`/true-articles/${active.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2 font-display text-xs font-extrabold uppercase tracking-widest text-zinc-950 transition-colors hover:bg-zinc-200"
                >
                  Read Story
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* BOTTOM STORY SWITCHER BAR (auto-activates when 2+ True Articles exist) */}
          {count > 1 && (
            <div className="border-t border-white/10 bg-zinc-950/95 px-5 py-3.5 sm:px-8">
              <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-1 [scrollbar-width:thin]">
                {articles.map((article, idx) => {
                  const isActive = idx === safeIndex;

                  return (
                    <button
                      key={article.id}
                      type="button"
                      onClick={() => selectIndex(idx)}
                      className="group flex min-w-[180px] flex-1 snap-start flex-col text-left focus:outline-none sm:min-w-[200px]"
                    >
                      <div className="mb-2 h-[2px] w-full overflow-hidden rounded-full bg-white/15">
                        <div
                          className={`h-full transition-none ${
                            isActive ? "bg-white" : "bg-transparent"
                          }`}
                          style={{
                            width: isActive ? `${progress}%` : "0%",
                          }}
                        />
                      </div>

                      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                        <span
                          className={
                            isActive ? "text-primary" : "text-zinc-500"
                          }
                        >
                          {article.league}
                        </span>
                        <span className="text-zinc-700">·</span>
                        <span className="truncate font-medium text-zinc-500">
                          {article.author.name}
                        </span>
                      </div>

                      <span
                        className={`mt-1 line-clamp-2 font-display text-xs font-extrabold uppercase leading-snug tracking-tight transition-colors sm:text-[13px] ${
                          isActive
                            ? "text-white"
                            : "text-zinc-500 group-hover:text-zinc-200"
                        }`}
                      >
                        {article.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}