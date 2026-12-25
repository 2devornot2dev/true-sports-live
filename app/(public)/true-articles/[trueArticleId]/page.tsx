interface Params {
  params: Promise<{
    trueArticleId: string;
  }>;
}

export default async function TrueArtilceDynamicRoute({ params }: Params) {
  const { trueArticleId } = await params;
  return <main> ID: {trueArticleId}</main>;
}
