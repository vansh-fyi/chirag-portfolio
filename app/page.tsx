import { PublicShell } from '@/components/layout/public-shell';
import { Introduction } from '@/components/portfolio/introduction';
import { FeaturedSection } from '@/components/portfolio/cards';
import { SplashIntro } from '@/components/portfolio/splash-intro';
import { ContactCTA } from '@/components/layout/contact';
import { getFeaturedPosts } from '@/lib/content/queries';
export const dynamic = 'force-dynamic';
export const metadata = { alternates: { canonical: '/' } };
export default async function Home() {
  const [work, blog] = await Promise.all([getFeaturedPosts('work'), getFeaturedPosts('blog')]);
  return (
    <>
      <SplashIntro />
      <PublicShell>
        <Introduction />
        <FeaturedSection category="work" posts={work.slice(0, 3)} />
        <div className="my-14 md:my-16" />
        <FeaturedSection category="blog" posts={blog.slice(0, 3)} />
        <div className="my-14 w-24 border-t border-line-strong md:my-16" />
        <ContactCTA />
      </PublicShell>
    </>
  );
}
