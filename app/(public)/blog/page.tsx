import { Archive, type ArchiveParams } from '@/components/portfolio/archive';
export const metadata = {
  title: 'Blog',
  description: 'Fiction, essays, and personal writing by Chirag Mohan.',
  alternates: { canonical: '/blog' },
};
export default async function Blog({ searchParams }: { searchParams: Promise<ArchiveParams> }) {
  return <Archive category="blog" params={await searchParams} />;
}
