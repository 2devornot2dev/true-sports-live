import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth-session";
import { getArticlePreview } from "@/lib/actions/upstash-actions";
import { TrueArticleRenderer } from "@/components/articles/true-articles/true-article-renderer";

interface Params {
  params: Promise<{
    previewId: string;
  }>;
}

export default async function ArticlePreviewPage({ params }: Params) {
  const session = await getSession();

  if (!session) {
    redirect("/sign-in");
  }
  if (session.user.role !== "ADMIN") {
    redirect("/");
  }

  const { previewId } = await params;
  const article = await getArticlePreview(previewId);

  if (!article) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center text-foreground">
        <h1 className="text-2xl font-bold">Preview not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This preview expired after 1 hour or was deleted when the article was
          published.
        </p>
        <Link
          href="/admin/articles"
          className="mt-6 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted"
        >
          Back to Articles
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="sticky top-0 z-50 border-b border-amber-500/30 bg-amber-500/15 px-4 py-2 text-center text-xs font-semibold uppercase tracking-wider text-amber-400 backdrop-blur">
        Preview Mode — Expires in 1 hour • Not Published
      </div>

      <TrueArticleRenderer article={article} />
    </main>
  );
}