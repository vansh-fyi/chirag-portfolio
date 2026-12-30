import { getMedia } from '@/lib/content/queries';
import { Container, PageHeading } from '@/components/ui/primitives';
import { MediaScreen } from '@/components/editor/media-library';
export default async function Media() {
  return (
    <Container className="py-12">
      <PageHeading subtitle="Everything you have added, ready to use again.">Images</PageHeading>
      <MediaScreen initial={await getMedia()} />
    </Container>
  );
}
