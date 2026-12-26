import { ArticleFeed } from "@/components/site/article-feed";
import { HomeHeroWrapper } from "@/components/site/home-hero-wrapper";
import { Scoreboard } from "@/components/site/scoreboard";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { WorkWithUsHeroOverlay } from "@/components/site/work-with-us-overlay";
import { getAllArticles } from "@/lib/actions/get-all-articles";
import { getPublishedTrueArticles } from "@/lib/actions/true-article-actions";
import { fetchAllScores } from "@/lib/sports-api";

export const revalidate = 3600;

export default async function HomePage() {
  const [initialGames, articles, trueArticles] = await Promise.all([
    fetchAllScores(),
    getAllArticles(),
    getPublishedTrueArticles(5),
  ]);

  // Avoid repeating stories already shown in the hero right rail
  const feedStartIndex = trueArticles.length > 0 ? 7 : 4;
  const feedArticles = articles.slice(feedStartIndex);

  return (
    <div className="relative flex min-h-screen min-w-0 flex-col overflow-x-hidden bg-background">
      <WorkWithUsHeroOverlay />

      <SiteHeader />

      <main className="min-w-0 flex-1">
        <Scoreboard initialGames={initialGames} />

        <HomeHeroWrapper trueArticles={trueArticles} articles={articles} />

        <ArticleFeed articles={feedArticles} />
      </main>

      <SiteFooter />
    </div>
  );
}