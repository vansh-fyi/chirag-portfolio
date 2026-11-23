import { notFound } from 'next/navigation';
import { getAdminPost } from '@/lib/content/queries';
import { Article } from '@/components/content/article';
export const dynamic = 'force-dynamic';
export default async function Preview({ params }: { params: Promise<{ id: string }> }) {
  const post = await getAdminPost((await params).id);
  if (!post) notFound();
  return <Article post={post} preview />;
}
