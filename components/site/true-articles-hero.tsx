"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
} from "lucide-react";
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

function AuthorAvatar({
  name,
  image,
}: {
  name: string;
  image?: string | null;
}) {
  if (image) {
    return (
      <img
        src={image}
        alt={name}
        className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-white/20"
      />
    );
  }

  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-[11px] font-bold text-white ring-1 ring-white/20">
      {getInitials(name || "TS")}
    </span>
  );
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
  const photoCredit = active.imageCredit?.trim() || active.imageCaption?.trim();

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="flex h-full flex-col overflow-hidden rounded-xl border border-border/60 bg-black shadow-2xl shadow-black/50"
    >
      {/* MAIN HERO STAGE */}
      <div className="relative flex flex-1 flex-col lg:min-h-[430px] lg:justify-center">
        {/* IMAGE LAYER: 16:10 block on mobile, full-bleed background on desktop */}
        <Link
          href={`/true-articles/${active.slug}`}
          aria-label={active.title}
          className="group relative block aspect-[16/10] w-full shrink-0 overflow-hidden bg-zinc-950 lg:absolute lg:inset-0 lg:aspect-auto lg:h-full"
        >
          {active.image ? (
            <img
              key={active.id}
              src={active.image}
              alt={active.title}
              className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-950 via-zinc-950 to-black font-display text-4xl font-black italic text-white/15">
              TRUE SPORTS
            </div>
          )}

          {/* Subtle mobile bottom fade */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent lg:hidden" />

          {/* Photo credit */}
          {photoCredit && (
            <span className="pointer-events-none absolute right-3 bottom-2.5 z-10 max-w-[60%] truncate rounded bg-black/70 px-2 py-0.5 text-[10px] text-zinc-300 backdrop-blur-sm">
              {photoCredit}
            </span>
          )}
        </Link>

        {/* DESKTOP DIRECTIONAL SCRIM: rich black on left for copy, open photography on right */}
        <div className="pointer-events-none absolute inset-0 hidden lg:block bg-gradient-to-r from-black via-black/85 via-45% to-transparent" />
        <div className="pointer-events-none absolute inset-0 hidden lg:block bg-gradient-to-t from-black/90 via-transparent to-black/25" />

        {/* EDITORIAL COPY OVERLAY (Desktop left half / Mobile solid panel under image) */}
        <div className="relative z-10 flex flex-col justify-center bg-black px-5 py-5 sm:px-7 sm:py-6 lg:max-w-[60%] lg:bg-transparent lg:px-9 lg:py-10">
          {/* Eyebrow */}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-sm px-2 py-0.5 font-display text-[11px] font-bold uppercase tracking-widest ${
                leagueAccent(active.league) || "bg-primary text-primary-foreground"
              }`}
            >
              {active.league}
            </span>
            <span className="inline-flex items-center gap-1 font-display text-[11px] font-bold uppercase tracking-widest text-zinc-300">
              <BadgeCheck className="h-3.5 w-3.5 fill-blue-500 text-black" />
              Original Reporting
            </span>
          </div>

          {/* Headline */}
          <Link
            href={`/true-articles/${active.slug}`}
            className="group mt-3 block"
          >
            <h1 className="text-balance font-display text-2xl font-black uppercase leading-[1.06] tracking-tight text-white transition-colors group-hover:text-blue-400 sm:text-3xl lg:text-4xl">
              {active.title}
            </h1>
          </Link>

          {/* Excerpt */}
          {active.excerpt && (
            <p className="mt-3 line-clamp-3 text-pretty text-sm leading-relaxed text-zinc-300 sm:text-[15px]">
              {active.excerpt}
            </p>
          )}

          {/* CTA + Mobile Prev/Next */}
          <div className="mt-5 flex items-center justify-between gap-3">
            <Link
              href={`/true-articles/${active.slug}`}
              className="inline-flex items-center justify-center rounded-full border border-white/80 bg-white/5 px-6 py-2 font-display text-xs font-bold uppercase tracking-widest text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-black"
            >
              Read Story
            </Link>

            {count > 1 && (
              <div className="flex items-center gap-1.5 lg:hidden">
                <button
                  type="button"
                  onClick={() => selectIndex(safeIndex - 1)}
                  aria-label="Previous story"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-zinc-900 text-zinc-200 hover:border-white/50 hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => selectIndex(safeIndex + 1)}
                  aria-label="Next story"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-zinc-900 text-zinc-200 hover:border-white/50 hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {/* Journalist Byline */}
          <div className="mt-6 flex items-center gap-2.5 border-t border-white/10 pt-4">
            <AuthorAvatar
              name={active.author.name}
              image={active.author.image}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-xs font-semibold text-white sm:text-sm">
                <span className="truncate">{active.author.name}</span>
                <BadgeCheck className="h-3.5 w-3.5 shrink-0 fill-blue-500 text-black" />
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                <span>{formatRelativeTime(activeDate, mounted)}</span>
                <span aria-hidden="true">•</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {active.readMinutes} min read
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM STORY SWITCHER BAR (renders automatically when 2+ True Articles are published) */}
      {count > 1 && (
        <div className="border-t border-white/10 bg-zinc-950/95 px-3 py-3 sm:px-5">
          <div
            className="grid gap-3 overflow-x-auto pb-1 sm:pb-0"
            style={{
              gridTemplateColumns: `repeat(${count}, minmax(150px, 1fr))`,
            }}
          >
            {articles.map((article, idx) => {
              const isActive = idx === safeIndex;

              return (
                <button
                  key={article.id}
                  type="button"
                  onClick={() => selectIndex(idx)}
                  className="group flex flex-col text-left focus:outline-none"
                >
                  {/* Top 8s progress rail */}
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

                  {/* Meta */}
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                    <span
                      className={isActive ? "text-blue-400" : "text-zinc-500"}
                    >
                      {article.league}
                    </span>
                    <span className="text-zinc-700">•</span>
                    <span className="truncate font-medium text-zinc-500">
                      {article.author.name}
                    </span>
                  </div>

                  {/* Title */}
                  <span
                    className={`mt-1 line-clamp-2 font-display text-xs font-extrabold uppercase leading-snug tracking-tight transition-colors ${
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
  );
}