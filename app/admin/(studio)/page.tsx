import { getAdminPosts } from '@/lib/content/queries';
import { StudioOverview } from '@/components/editor/studio-overview';
export default async function Overview() {
  return <StudioOverview posts={await getAdminPosts()} />;
}
