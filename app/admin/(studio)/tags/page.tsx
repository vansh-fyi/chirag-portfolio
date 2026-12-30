import { getAdminPosts, getTags } from '@/lib/content/queries';
import { Container, PageHeading } from '@/components/ui/primitives';
import { TagManager } from '@/components/editor/tag-manager';
export default async function Tags() {
  const [tags, posts] = await Promise.all([getTags(), getAdminPosts()]);
  const counts: Record<string, number> = {};
  for (const tag of posts.flatMap((post) => post.tags)) counts[tag.id] = (counts[tag.id] || 0) + 1;
  return (
    <Container className="py-12">
      <PageHeading subtitle="Readers can browse your writing by tag.">Tags</PageHeading>
      <TagManager initial={tags} counts={counts} />
    </Container>
  );
}
