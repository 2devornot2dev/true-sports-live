import { unstable_cache } from "next/cache";
import { ArticleFeed } from "@/components/site/article-feed";
import { HeroFeature } from "@/components/site/hero-feature";
import { Scoreboard } from "@/components/site/scoreboard";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { TrueArticlesHero } from "@/components/site/true-articles-hero";
import { WorkWithUsHeroOverlay } from "@/components/site/work-with-us-overlay";
import { getAllArticles } from "@/lib/actions/get-all-articles";
import { getPublishedTrueArticles } from "@/lib/actions/true-article-actions";
import { fetchAllScores } from "@/lib/sports-api";

export const dynamic = "force-dynamic";

const getCachedScores = unstable_cache(
  async () => fetchAllScores(),
  ["home-scores"],
  { revalidate: 3600 }
);

const getCachedArticles = unstable_cache(
  async () => getAllArticles(),
  ["home-articles"],
  { revalidate: 3600 }
);

export default async function HomePage() {
  const [initialGames, articles, trueArticles] = await Promise.all([
    getCachedScores(),
    getCachedArticles(),
    getPublishedTrueArticles(6),
  ]);

  const heroArticles = articles.slice(0, 4);
  const feedArticles = articles.slice(4);

  return (
    <div className="relative flex min-h-screen min-w-0 flex-col overflow-x-hidden bg-background">
      <WorkWithUsHeroOverlay />

      <SiteHeader />

      <main className="min-w-0 flex-1">
        <Scoreboard initialGames={initialGames} />

        <TrueArticlesHero articles={trueArticles} />

        <HeroFeature articles={heroArticles} />

        <ArticleFeed articles={feedArticles} />
      </main>

      <SiteFooter />
    </div>
  );
}