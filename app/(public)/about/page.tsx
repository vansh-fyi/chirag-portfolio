import { Introduction } from '@/components/portfolio/introduction';
import { ContactCTA } from '@/components/layout/contact';
import { homepageText } from '@/lib/content/site-settings';
export const metadata = {
  title: 'About',
  description: 'Meet Chirag Mohan, creative writer and scriptwriter.',
  alternates: { canonical: '/about' },
};
export default async function About() {
  const text = await homepageText();
  return (
    <>
      <Introduction standalone text={text} />
      <ContactCTA>{text.invitation}</ContactCTA>
    </>
  );
}
