import { Fragment } from 'react';
import { Typography } from '@/components/ui/primitives';
import type { HomepageText } from '@/lib/content/homepage';

/** Plain text where *asterisks* mark italics. */
function Emphasis({ text }: { text: string }) {
  return text
    .split(/\*([^*\n]+)\*/)
    .map((part, index) =>
      index % 2 ? <em key={index}>{part}</em> : <Fragment key={index}>{part}</Fragment>,
    );
}
export function Introduction({
  text,
  standalone = false,
}: {
  text: HomepageText;
  standalone?: boolean;
}) {
  return (
    <section id="about" className="hero-section mb-16 max-w-intro scroll-mt-24 md:mb-20">
      <div className="mb-6">
        <div className="mb-3 flex items-center gap-4">
          <span className="text-xs font-medium uppercase tracking-widest text-muted sm:text-sm">
            {standalone ? 'Creative writer' : 'Chapter I'}
          </span>
          <span className="inline-block h-px w-12 bg-line-strong opacity-60" />
        </div>
        <h1 className="mb-6 text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl sm:leading-10 md:text-5xl md:leading-none">
          {standalone ? 'About Me' : text.headline}
        </h1>
      </div>
      {text.introduction
        .split(/\n\s*\n/)
        .filter((paragraph) => paragraph.trim())
        .map((paragraph, index) => (
          <Typography key={index} className="mb-4">
            <Emphasis text={paragraph} />
          </Typography>
        ))}
      {text.passions && (
        <Typography className="mb-4">
          <strong>Passions:</strong> <Emphasis text={text.passions} />
        </Typography>
      )}
      {text.projects && (
        <Typography className="mb-4">
          <strong>Projects:</strong> <Emphasis text={text.projects} />
        </Typography>
      )}
    </section>
  );
}
