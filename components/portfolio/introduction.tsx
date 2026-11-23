import { Typography } from '@/components/ui/primitives';
export function Introduction({ standalone = false }: { standalone?: boolean }) {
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
          {standalone ? 'About Chirag Mohan' : 'Stories Crafted for Restless Minds.'}
        </h1>
      </div>
      <Typography className="mb-4">
        Writing is my practice—an ever-evolving craft where I blend storytelling with sharp
        analysis. While I love integrating research and human psychology into my personal work, I
        have no problem adapting my voice to best serve the story at hand. A writer with many faces,
        I shape narratives that inform, entertain, and challenge perspectives.
      </Typography>
      <Typography className="mb-4">
        <strong>Passions:</strong> Viral educational reels, true crime monologues, cultural essays,
        science history, and hot takes that hook restless digital audiences within the first three
        seconds.
      </Typography>
      <Typography className="mb-4">
        <strong>Projects:</strong> Scripting documentary YouTube narratives, ghostwriting
        high-retention video treatments for creators, and publishing my personal fiction series{' '}
        <em>The Toughest Choice</em>.
      </Typography>
    </section>
  );
}
