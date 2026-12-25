"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  deleteTrueArticle,
  type TrueArticleList,
} from "@/lib/actions/true-article-actions";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FileText, Edit, Trash2, Loader2, Clock, Star } from "lucide-react";

interface TrueArticlesPageProps {
  articles: TrueArticleList;
}

const STATUS_STYLES = {
  DRAFT: "bg-muted text-muted-foreground hover:bg-muted",
  PUBLISHED: "bg-emerald-600 text-white hover:bg-emerald-600",
  ARCHIVED: "bg-zinc-500 text-white hover:bg-zinc-500",
} as const;

export function TrueArticlesPage({ articles }: TrueArticlesPageProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleDelete(id: string, title: string) {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;

    setError(null);
    setDeletingId(id);
    startTransition(async () => {
      const result = await deleteTrueArticle(id);
      if (!result.ok) {
        setError(result.error);
        setDeletingId(null);
        return;
      }
      setDeletingId(null);
      router.refresh();
    });
  }

  if (!articles || articles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] border-2 border-dashed rounded-lg border-muted-foreground/25 bg-muted/10">
        <FileText className="w-12 h-12 mb-4 text-muted-foreground/50" />
        <h3 className="text-xl font-semibold tracking-tight">
          No articles found
        </h3>
        <p className="text-sm text-muted-foreground mb-6 max-w-sm text-center">
          No human-written articles yet. Create your first piece to get started.
        </p>
        <Link href="/admin/true-articles/new">
          <Button>Create Your First Article</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {articles.map((article) => {
          const isPublished = article.status === "PUBLISHED";
          const isDeleting = isPending && deletingId === article.id;
          const displayDate =
            isPublished && article.publishedAt
              ? `Published ${new Date(article.publishedAt).toLocaleDateString()}`
              : `Updated ${new Date(article.updatedAt).toLocaleDateString()}`;

          return (
            <Card key={article.id} className="flex flex-col overflow-hidden group">
              {article.image && (
                <div className="w-full h-48 bg-muted overflow-hidden">
                  <img
                    src={article.image}
                    alt={article.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
              )}

              <CardHeader>
                <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                  <div className="flex gap-2 flex-wrap">
                    <Badge variant="secondary" className="font-semibold">
                      {article.league}
                    </Badge>
                    <Badge className={STATUS_STYLES[article.status]}>
                      {article.status}
                    </Badge>
                    {article.featured && (
                      <Badge className="bg-amber-500 text-white hover:bg-amber-600">
                        <Star className="w-3 h-3 mr-1 fill-current" />
                        Featured
                      </Badge>
                    )}
                  </div>
                </div>

                <CardTitle className="line-clamp-2 leading-tight">
                  {article.title}
                </CardTitle>

                <CardDescription className="flex items-center flex-wrap gap-3 mt-1">
                  <span>{displayDate}</span>
                  <span className="flex items-center">
                    <Clock className="w-3 h-3 mr-1" />
                    {article.readMinutes} min read
                  </span>
                  <span className="flex items-center gap-1.5">
                    {article.author.image ? (
                      <img
                        src={article.author.image}
                        alt={article.author.name}
                        className="h-5 w-5 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-muted text-[10px] font-semibold">
                        {article.author.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                    {article.author.name}
                  </span>
                </CardDescription>
              </CardHeader>

              <CardContent className="flex-1">
                <p className="text-sm text-muted-foreground line-clamp-3">
                  {article.excerpt}
                </p>
              </CardContent>

              <CardFooter className="flex items-center justify-between border-t p-4 mt-auto bg-muted/20">
                {isPublished ? (
                  <Link
                    href={`/originals/${article.slug}`}
                    className="text-sm font-medium hover:underline"
                  >
                    View live
                  </Link>
                ) : (
                  <span className="text-sm text-muted-foreground">Draft</span>
                )}

                <div className="flex gap-2">
                  <Link href={`/admin/true-articles/${article.id}/edit`}>
                    <Button variant="outline" size="icon" className="h-8 w-8">
                      <Edit className="w-4 h-4" />
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={isDeleting}
                    onClick={() => handleDelete(article.id, article.title)}
                    className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                  >
                    {isDeleting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}