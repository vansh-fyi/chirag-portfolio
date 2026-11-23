import { getMedia, getTags } from '@/lib/content/queries';
import { blankPost } from '@/lib/editor/default-post';
import { PostEditor } from '@/components/editor/post-editor';
export default async function NewPost() {
  const [media, tags] = await Promise.all([getMedia(), getTags()]);
  return <PostEditor initial={blankPost()} media={media} tags={tags} />;
}
