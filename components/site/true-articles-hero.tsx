"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pause,
  Play,
} from "lucide-react";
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

  const diffMs = Date.now() - date.getTime();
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
  size = "md",
}: {
  name: string;
  image?: string | null;
  size?: "sm" | "md";
}) {
  const dims = size === "sm" ? "h-6 w-6 text-[10px]" : "h-9 w-9 text-xs";

  if (image) {
    return (
      <img
        src={image}
        alt={name}
        className={`${dims} shrink-0 rounded-full object-cover ring-1 ring-white/15`}
      />
    );
  }

  return (
    <span
      className={`${dims} flex shrink-0 items-center justify-center rounded-full bg-zinc-800 font-bold text-zinc-200 ring-1 ring-white/15`}
    >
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
  const [isManuallyPaused, setIsManuallyPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [mounted, setMounted] = useState(false);

  const elapsedRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);

  const count = articles?.length ?? 0;
  const safeIndex = count > 0 ? activeIndex % count : 0;
  const isPaused = isHovered || isManuallyPaused;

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

    if (isPaused) {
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
  }, [count, isPaused]);

  if (!articles || count === 0) {
    return null;
  }

  const active = articles[safeIndex];
  const activeDate = active.publishedAt ?? active.createdAt;
  const photoCredit = active.imageCredit?.trim() || active.imageCaption?.trim();

  return (
    <section
      aria-label="True Sports Originals"
      className="mx-auto w-full max-w-7xl px-4 pt-5 pb-3 sm:px-6"
    >
      <div
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-950 shadow-2xl shadow-black/50"
      >
        {/* Top Masthead Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-zinc-900/60 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="h-4 w-1 rounded-full bg-blue-500" />
            <h2 className="text-xs font-black uppercase tracking-[0.16em] text-white sm:text-[13px]">
              True Sports Originals
            </h2>
            <span className="hidden h-3.5 w-px bg-white/15 sm:inline-block" />
            <span className="hidden items-center gap-1 text-[11px] font-medium text-zinc-400 sm:inline-flex">
              <BadgeCheck className="h-3.5 w-3.5 fill-blue-500 text-zinc-950" />
              Accredited Reporting
            </span>
          </div>

          {count > 1 && (
            <div className="flex items-center gap-1.5">
              <span className="mr-1 font-mono text-[11px] text-zinc-400">
                {String(safeIndex + 1).padStart(2, "0")} /{" "}
                {String(count).padStart(2, "0")}
              </span>

              <button
                type="button"
                onClick={() => setIsManuallyPaused((p) => !p)}
                aria-label={
                  isManuallyPaused
                    ? "Resume auto-rotation"
                    : "Pause auto-rotation"
                }
                title={isManuallyPaused ? "Resume" : "Pause"}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/10 bg-zinc-900 text-zinc-300 transition-colors hover:border-white/25 hover:text-white"
              >
                {isManuallyPaused ? (
                  <Play className="h-3 w-3 fill-current" />
                ) : (
                  <Pause className="h-3 w-3" />
                )}
              </button>

              <button
                type="button"
                onClick={() => selectIndex(safeIndex - 1)}
                aria-label="Previous story"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/10 bg-zinc-900 text-zinc-300 transition-colors hover:border-white/25 hover:text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => selectIndex(safeIndex + 1)}
                aria-label="Next story"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/10 bg-zinc-900 text-zinc-300 transition-colors hover:border-white/25 hover:text-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* SINGLE ARTICLE LAYOUT: 7/5 Split Editorial Spotlight */}
        {count === 1 ? (
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <Link
              href={`/true-articles/${active.slug}`}
              className="group relative block min-h-[240px] overflow-hidden bg-zinc-900 sm:min-h-[340px] lg:col-span-7 lg:min-h-[400px]"
            >
              {active.image ? (
                <img
                  src={active.image}
                  alt={active.title}
                  className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-950 via-zinc-900 to-black text-3xl font-black italic text-white/20">
                  TRUE SPORTS
                </div>
              )}

              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-zinc-950/30" />

              {photoCredit && (
                <span className="absolute right-3 bottom-3 max-w-[75%] truncate rounded bg-black/70 px-2 py-0.5 text-[10px] text-zinc-300 backdrop-blur-sm">
                  {photoCredit}
                </span>
              )}
            </Link>

            <div className="flex flex-col justify-between border-t border-white/10 bg-gradient-to-br from-zinc-950 via-zinc-950 to-zinc-900/70 p-5 sm:p-7 lg:col-span-5 lg:border-t-0 lg:border-l">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-blue-500/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-blue-400 ring-1 ring-blue-500/25">
                    {active.league}
                  </span>
                  {active.featured && (
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      Featured Report
                    </span>
                  )}
                </div>

                <Link
                  href={`/true-articles/${active.slug}`}
                  className="group mt-3 block"
                >
                  <h3 className="text-2xl font-black leading-[1.15] tracking-tight text-white transition-colors group-hover:text-blue-400 sm:text-3xl">
                    {active.title}
                  </h3>
                </Link>

                {active.excerpt && (
                  <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-zinc-400 sm:text-[15px]">
                    {active.excerpt}
                  </p>
                )}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
                <div className="flex items-center gap-2.5">
                  <AuthorAvatar
                    name={active.author.name}
                    image={active.author.image}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-sm font-semibold text-white">
                      <span className="truncate">{active.author.name}</span>
                      <BadgeCheck className="h-3.5 w-3.5 shrink-0 fill-blue-500 text-zinc-950" />
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                      <span>{formatRelativeTime(activeDate, mounted)}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {active.readMinutes} min read
                      </span>
                    </div>
                  </div>
                </div>

                <Link
                  href={`/true-articles/${active.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-zinc-950 transition-colors hover:bg-zinc-200"
                >
                  Read Story
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        ) : (
          /* MULTI-ARTICLE LAYOUT: Editorial Spotlight Left + Story Switcher Rail Right */
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* LEFT: Active Story Stage */}
            <div className="flex flex-col lg:col-span-8">
              <Link
                href={`/true-articles/${active.slug}`}
                className="group relative block aspect-[16/9] max-h-[370px] w-full overflow-hidden bg-zinc-900"
              >
                {active.image ? (
                  <img
                    key={active.id}
                    src={active.image}
                    alt={active.title}
                    className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-950 via-zinc-900 to-black text-3xl font-black italic text-white/20">
                    TRUE SPORTS
                  </div>
                )}

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/20" />

                <div className="absolute top-3 left-3 flex items-center gap-2 sm:top-4 sm:left-4">
                  <span className="rounded bg-zinc-950/85 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-400 ring-1 ring-white/15 backdrop-blur-sm">
                    {active.league}
                  </span>
                  {active.featured && (
                    <span className="rounded bg-blue-600 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                      Featured
                    </span>
                  )}
                </div>

                {photoCredit && (
                  <span className="absolute right-3 bottom-3 max-w-[70%] truncate rounded bg-black/70 px-2 py-0.5 text-[10px] text-zinc-300 backdrop-blur-sm">
                    {photoCredit}
                  </span>
                )}
              </Link>

              {/* Dedicated Editorial Copy Panel under image */}
              <div className="flex flex-1 flex-col justify-between border-t border-white/10 bg-zinc-950 p-5 sm:p-6">
                <div>
                  <Link
                    href={`/true-articles/${active.slug}`}
                    className="group block"
                  >
                    <h3 className="text-xl font-black leading-tight tracking-tight text-white transition-colors group-hover:text-blue-400 sm:text-2xl lg:text-[28px]">
                      {active.title}
                    </h3>
                  </Link>

                  {active.excerpt && (
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-zinc-400 sm:text-[15px]">
                      {active.excerpt}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
                  <div className="flex items-center gap-2.5">
                    <AuthorAvatar
                      name={active.author.name}
                      image={active.author.image}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 text-sm font-semibold text-white">
                        <span className="truncate">{active.author.name}</span>
                        <BadgeCheck className="h-3.5 w-3.5 shrink-0 fill-blue-500 text-zinc-950" />
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                        <span>{formatRelativeTime(activeDate, mounted)}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {active.readMinutes} min read
                        </span>
                      </div>
                    </div>
                  </div>

                  <Link
                    href={`/true-articles/${active.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-zinc-950 transition-colors hover:bg-zinc-200"
                  >
                    Read Story
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            {/* RIGHT: Story Switcher Rail */}
            <aside className="flex flex-col border-t border-white/10 bg-zinc-900/35 lg:col-span-4 lg:border-t-0 lg:border-l">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                  Latest Desk Reports
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                  {isPaused ? "Paused" : "Auto"}
                </span>
              </div>

              <div className="flex flex-1 flex-col divide-y divide-white/10">
                {articles.map((article, idx) => {
                  const isActive = idx === safeIndex;
                  const itemDate = article.publishedAt ?? article.createdAt;

                  return (
                    <div
                      key={article.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => selectIndex(idx)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          selectIndex(idx);
                        }
                      }}
                      className={`group relative flex flex-1 cursor-pointer items-center gap-3 px-4 py-3.5 text-left transition-colors ${
                        isActive
                          ? "bg-white/[0.06]"
                          : "hover:bg-white/[0.03]"
                      }`}
                    >
                      {/* Active left accent bar */}
                      <span
                        className={`absolute inset-y-0 left-0 w-0.5 transition-opacity ${
                          isActive
                            ? "bg-blue-500 opacity-100"
                            : "bg-transparent opacity-0"
                        }`}
                      />

                      {/* Thumbnail */}
                      <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-md bg-zinc-800 ring-1 ring-white/10">
                        {article.image ? (
                          <img
                            src={article.image}
                            alt={article.title}
                            className={`h-full w-full object-cover transition-transform duration-500 ${
                              isActive
                                ? "scale-105"
                                : "opacity-80 group-hover:opacity-100"
                            }`}
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-blue-950 text-[10px] font-black italic text-white/70">
                            TS
                          </div>
                        )}
                      </div>

                      {/* Text */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                          <span
                            className={
                              isActive ? "text-blue-400" : "text-zinc-400"
                            }
                          >
                            {article.league}
                          </span>
                          <span className="text-zinc-600">•</span>
                          <span className="font-medium text-zinc-500">
                            {article.readMinutes}m
                          </span>
                        </div>

                        <p
                          className={`mt-0.5 line-clamp-2 text-[13px] font-bold leading-snug transition-colors ${
                            isActive
                              ? "text-white"
                              : "text-zinc-300 group-hover:text-white"
                          }`}
                        >
                          {article.title}
                        </p>

                        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-zinc-500">
                          <AuthorAvatar
                            name={article.author.name}
                            image={article.author.image}
                            size="sm"
                          />
                          <span className="truncate font-medium text-zinc-400">
                            {article.author.name}
                          </span>
                          <span>•</span>
                          <span className="shrink-0">
                            {formatRelativeTime(itemDate, mounted)}
                          </span>
                        </div>
                      </div>

                      {/* Smooth 8s progress bar along bottom edge of active item */}
                      {isActive && (
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-white/10">
                          <div
                            className="h-full bg-blue-500 transition-none"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}