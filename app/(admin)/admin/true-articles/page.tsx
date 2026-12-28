import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus, PenSquare } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { TrueArticlesPage } from "@/components/articles/true-articles/true-articles-page";
import { Button } from "@/components/ui/button";
import { getTrueArticles } from "@/lib/actions/true-article-actions";
import { getUserId } from "@/lib/auth-session";

export default async function Page() {
  const userId = await getUserId();

  if (!userId) {
    redirect("/sign-in");
  }

  const articles = await getTrueArticles();

  return (
    <main className="h-full bg-background">
      <AdminPageHeader
        title="True Articles"
        description="Write, edit, and publish original human articles."
        icon={PenSquare}
        buttons={
          <Link href="/admin/true-articles/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create New Article
            </Button>
          </Link>
        }
      />

      <section className="p-6">
        <TrueArticlesPage articles={articles} />
      </section>
    </main>
  );
}