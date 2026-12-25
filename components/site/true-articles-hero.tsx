import Link from "next/link";
import { ArrowRight, BadgeCheck, ChevronRight, Clock } from "lucide-react";
import type { League } from "@/lib/true-articles";

export interface HomeTrueArticle {
  id: string;
  slug: string;
  title: string;
  league: League;
  image: string | null;
  readMinutes: number;
  publishedAt: Date | null;
  createdAt: Date;
  author: {
    name: string;
  };
}

function formatTimeAgo(date: Date) {
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60_000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function TrueArticlesHero({
  articles,
}: {
  articles: HomeTrueArticle[];
}) {
  if (!articles || articles.length === 0) {
    return null;
  }

  const featured = articles[0];
  const upNext = articles[1];
  const publishedDate = featured.publishedAt ?? featured.createdAt;

  return (
    <section className="mx-auto w-full max-w-7xl px-4 pt-5 pb-2 sm:px-6">
      {/* Section Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-extrabold uppercase tracking-tight text-foreground sm:text-lg">
            True Articles
          </h2>

          <span className="inline-flex items-center rounded-full border border-blue-500/30 bg-blue-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-400">
            Journalist Reporting
          </span>

          <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/30 bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-400">
            <BadgeCheck className="h-3 w-3 fill-sky-500 text-neutral-950" />
            Verified
          </span>
        </div>

        {/* Update/remove href if you don't have a /true-articles list page yet */}
        <Link
          href="/true-articles"
          className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
        >
          See All
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Main Featured Card */}
      <Link
        href={`/true-articles/${featured.slug}`}
        className="group relative block aspect-[16/10] max-h-[480px] w-full overflow-hidden rounded-xl border border-white/10 bg-neutral-900 sm:aspect-[16/8]"
      >
        {featured.image ? (
          <img
            src={featured.image}
            alt={featured.title}
            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-blue-950 via-neutral-900 to-black" />
        )}

        {/* Bottom Scrim */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-transparent" />

        {/* Text Overlay */}
        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/80">
            <span>True Article</span>
            <span>•</span>
            <span>{featured.league}</span>
            <BadgeCheck className="h-3.5 w-3.5 fill-sky-500 text-black" />
          </div>

          <h3 className="line-clamp-3 text-xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl md:text-4xl">
            {featured.title}
          </h3>

          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/75 sm:text-sm">
            <span className="font-semibold text-white">
              {featured.author.name}
            </span>
            <span>•</span>
            <span>{formatTimeAgo(publishedDate)}</span>
            <span>•</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {featured.readMinutes} min read
            </span>
          </div>
        </div>
      </Link>

      {/* Up Next Bar */}
      {upNext && (
        <Link
          href={`/true-articles/${upNext.slug}`}
          className="group mt-2 flex items-center gap-3 overflow-hidden rounded-lg border border-white/10 bg-neutral-900/90 pr-3 transition-colors hover:bg-neutral-800/90"
        >
          <div className="h-11 w-14 shrink-0 overflow-hidden bg-neutral-800 sm:h-12 sm:w-16">
            {upNext.image ? (
              <img
                src={upNext.image}
                alt={upNext.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-blue-950 text-xs font-black italic text-white">
                TS
              </div>
            )}
          </div>

          <span className="shrink-0 rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-400">
            Up Next
          </span>

          <span className="min-w-0 flex-1 truncate text-xs font-semibold text-white sm:text-sm">
            {upNext.title}
          </span>

          <ChevronRight className="h-4 w-4 shrink-0 text-white/50 transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
        </Link>
      )}
    </section>
  );
}