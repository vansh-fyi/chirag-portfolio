import { Introduction } from '@/components/portfolio/introduction';
import { ContactCTA } from '@/components/layout/contact';
export const metadata = {
  title: 'About',
  description: 'Meet Chirag Mohan, creative writer and scriptwriter.',
  alternates: { canonical: '/about' },
};
export default function About() {
  return (
    <>
      <Introduction standalone />
      <ContactCTA />
    </>
  );
}
