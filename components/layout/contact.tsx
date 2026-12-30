import { ButtonLink, Typography } from '@/components/ui/primitives';
export function ContactCTA({ children }: { children: string }) {
  return (
    <section id="contact" className="scroll-mt-24">
      <Typography className="mb-6 max-w-xl text-lg leading-relaxed sm:text-xl sm:leading-7">
        {children}
      </Typography>
      <ButtonLink href="/contact" variant="contact">
        CLICK HERE
      </ButtonLink>
    </section>
  );
}
