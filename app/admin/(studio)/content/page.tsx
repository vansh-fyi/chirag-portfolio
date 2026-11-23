import { getAdminPosts } from '@/lib/content/queries';
import { PostList } from '@/components/editor/post-list';
export default async function Posts() {
  return <PostList posts={await getAdminPosts()} />;
}
