import { ButtonLink, Typography } from '@/components/ui/primitives';
export function ContactCTA({ article = false }: { article?: boolean }) {
  return (
    <section id="contact" className="scroll-mt-24">
      <Typography className="mb-6 max-w-xl text-lg leading-relaxed sm:text-xl sm:leading-7">
        {article
          ? 'Need someone to script your next high-retention video or draft an investigative story? Shoot me a message!'
          : "Know any creators, brands, or publications with a passion for storytelling and high-retention words? I'd love to collaborate on your vision! Shoot me a message on our contact page!"}
      </Typography>
      <ButtonLink href="/contact" variant="contact">
        CLICK HERE
      </ButtonLink>
    </section>
  );
}
