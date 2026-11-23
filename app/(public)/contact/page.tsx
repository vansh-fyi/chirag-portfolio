import { PageHeading } from '@/components/ui/primitives';
import { ContactCTA } from '@/components/layout/contact';
export const metadata = {
  title: 'Contact',
  description: 'Contact Chirag Mohan for writing and scriptwriting collaborations.',
  alternates: { canonical: '/contact' },
};
export default function Contact() {
  return (
    <>
      <PageHeading>Let’s tell your story.</PageHeading>
      <ContactCTA />
    </>
  );
}
