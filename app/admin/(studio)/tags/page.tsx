import { getTags } from '@/lib/content/queries';
import { Container, PageHeading } from '@/components/ui/primitives';
import { TagManager } from '@/components/editor/tag-manager';
export default async function Tags() {
  return (
    <Container className="py-12">
      <PageHeading subtitle="Organize writing with reusable topics and formats.">Tags</PageHeading>
      <TagManager tags={await getTags()} />
    </Container>
  );
}
