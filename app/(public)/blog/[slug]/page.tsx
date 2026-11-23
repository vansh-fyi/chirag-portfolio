import { ArticleDetail, articleMetadata } from '@/components/content/detail';
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  return articleMetadata('blog', (await params).slug);
}
export default async function Detail({ params }: Props) {
  return <ArticleDetail category="blog" slug={(await params).slug} />;
}
