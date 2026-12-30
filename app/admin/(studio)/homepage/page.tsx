import { HomepageArranger } from '@/components/editor/homepage-arranger';
import { Container, PageHeading } from '@/components/ui/primitives';
import { getAdminPosts } from '@/lib/content/queries';
export default async function Homepage() {
  return (
    <Container className="py-12">
      <PageHeading subtitle="Choose up to three pieces for each section, in the order you want.">
        Homepage
      </PageHeading>
      <HomepageArranger posts={await getAdminPosts()} />
    </Container>
  );
}
