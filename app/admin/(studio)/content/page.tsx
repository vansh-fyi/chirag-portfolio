import { getAdminPosts } from '@/lib/content/queries';
import { PostList } from '@/components/editor/post-list';
export default async function Posts({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [posts, { status }] = await Promise.all([getAdminPosts(), searchParams]);
  return <PostList posts={posts} initialStatus={status} />;
}
