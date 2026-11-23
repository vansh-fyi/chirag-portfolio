import { Archive, type ArchiveParams } from '@/components/portfolio/archive';
export const metadata = {
  title: 'Works',
  description: 'Professional scripts and commissioned writing by Chirag Mohan.',
  alternates: { canonical: '/work' },
};
export default async function Works({ searchParams }: { searchParams: Promise<ArchiveParams> }) {
  return <Archive category="work" params={await searchParams} />;
}
