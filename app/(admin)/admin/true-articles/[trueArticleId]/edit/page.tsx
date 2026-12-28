import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth-session";
import { getTrueArticleById } from "@/lib/actions/true-article-actions";
import CreateNewArticle from "@/components/admin/articles/create-article-page";
// Update this import path to wherever your CreateNewArticle component lives


interface Params {
  params: Promise<{
    trueArticleId: string;
  }>;
}

export default async function EditTrueArticlePage({ params }: Params) {
  const session = await getSession();

  if (!session) {
    redirect("/sign-in");
  }
  if (session.user.role !== "ADMIN" || session.user.banned) {
    redirect("/");
  }

  const { trueArticleId } = await params;
  const article = await getTrueArticleById(trueArticleId);

  if (!article) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center text-foreground">
        <h1 className="text-2xl font-bold">Article not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This article may have been deleted or the link is invalid.
        </p>
        <Link
          href="/admin/true-articles"
          className="mt-6 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted"
        >
          Back to True Articles
        </Link>
      </main>
    );
  }

  return <CreateNewArticle initialArticle={article} />;
}