import { PageHeading } from '@/components/ui/primitives';
import { ContactForm } from '@/components/contact/contact-form';
import { getContactEmailConfig } from '@/lib/contact-email';
export const metadata = {
  title: 'Contact',
  description: 'Contact Chirag Mohan for writing and scriptwriting collaborations.',
  alternates: { canonical: '/contact' },
};
export default function Contact() {
  return (
    <>
      <PageHeading subtitle="For writing and scriptwriting inquiries.">Contact</PageHeading>
      <ContactForm enabled={getContactEmailConfig().success} />
    </>
  );
}
