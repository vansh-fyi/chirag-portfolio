import { ArticleDetail, articleMetadata } from '@/components/content/detail';
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  return articleMetadata('work', (await params).slug);
}
export default async function Detail({ params }: Props) {
  return <ArticleDetail category="work" slug={(await params).slug} />;
}
