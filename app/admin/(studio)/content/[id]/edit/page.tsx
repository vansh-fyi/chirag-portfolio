import { notFound } from 'next/navigation';
import { getAdminPost, getMedia, getTags } from '@/lib/content/queries';
import { PostEditor } from '@/components/editor/post-editor';
export default async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [post, media, tags] = await Promise.all([getAdminPost(id), getMedia(), getTags()]);
  if (!post) notFound();
  return <PostEditor key={post.id} initial={post} media={media} tags={tags} />;
}
