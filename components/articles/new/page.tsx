import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, PenSquare } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { TrueArticleCreator } from "@/components/articles/true-articles/true-article-creator";
import { Button } from "@/components/ui/button";
import { getUserId } from "@/lib/auth-session";

export default async function Page() {
  const userId = await getUserId();

  if (!userId) {
    redirect("/sign-in");
  }

  return (
    <main className="h-full bg-background">
      <AdminPageHeader
        title="New Article"
        description="Write and publish an original human article."
        icon={PenSquare}
        buttons={
          <Link href="/admin/articles">
            <Button variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Articles
            </Button>
          </Link>
        }
      />

      <section className="p-6">
        <TrueArticleCreator />
      </section>
    </main>
  );
}