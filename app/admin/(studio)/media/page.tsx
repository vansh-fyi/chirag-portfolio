import { getMedia } from '@/lib/content/queries';
import { Container, PageHeading } from '@/components/ui/primitives';
import { MediaLibrary } from '@/components/editor/media-library';
export default async function Media() {
  return (
    <Container className="py-12">
      <PageHeading subtitle="Upload once. Reuse throughout your writing.">
        Media library
      </PageHeading>
      <MediaLibrary initialMedia={await getMedia()} />
    </Container>
  );
}
