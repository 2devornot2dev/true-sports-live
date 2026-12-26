import Link from "next/link";
import { leagueAccent } from "@/lib/data";
import { getRelativeTime } from "@/lib/utils";
import type { Article } from "@/lib/actions/get-all-articles";
import { HeroFeature } from "@/components/site/hero-feature";
import {
  TrueArticlesHero,
  type HomeTrueArticle,
} from "@/components/site/true-articles-hero";

export function HomeHeroWrapper({
  trueArticles,
  articles,
}: {
  trueArticles: HomeTrueArticle[];
  articles: Article[];
}) {
  // Fallback to standard HeroFeature if no True Articles are published yet
  if (!trueArticles || trueArticles.length === 0) {
    return <HeroFeature articles={articles.slice(0, 4)} />;
  }

  const headlineArticles = articles.slice(0, 7);

  return (
    <section className="mx-auto w-full max-w-7xl px-4 pt-5 pb-6 sm:px-6 lg:pt-6 lg:pb-8">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
        {/* LEFT: Featured True Articles Stage */}
        <div className="min-w-0 lg:col-span-8">
          <TrueArticlesHero articles={trueArticles} />
        </div>

        {/* RIGHT: Headlines / Top Stories Rail */}
        {headlineArticles.length > 0 && (
          <aside className="flex min-w-0 flex-col rounded-xl border border-border/50 bg-card/40 p-4 backdrop-blur-sm sm:p-5 lg:col-span-4">
            <div className="mb-3 flex items-center gap-2 border-b border-border/60 pb-3">
              <span className="h-3.5 w-1 rounded-full bg-primary" />
              <h2 className="font-display text-sm font-black uppercase tracking-widest text-foreground">
                Top Stories
              </h2>
            </div>

            <div className="flex flex-1 flex-col divide-y divide-border/50">
              {headlineArticles.map((article) => {
                const league = article.league || "OTHER";

                return (
                  <Link
                    key={article.id}
                    href={`/articles/${article.id}`}
                    className="group flex flex-col justify-center gap-1 py-3 first:pt-1 last:pb-1"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-display text-[10px] font-bold uppercase tracking-widest ${leagueAccent(
                          league
                        )}`}
                      >
                        {league}
                      </span>
                      <span
                        aria-hidden="true"
                        className="size-1 rounded-full bg-border"
                      />
                      <span className="text-[11px] text-muted-foreground">
                        {getRelativeTime(article.createdAt)}
                      </span>
                    </div>

                    <h3 className="line-clamp-2 text-pretty text-sm font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
                      {article.title}
                    </h3>
                  </Link>
                );
              })}
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}