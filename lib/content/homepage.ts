import type { Json } from './types';

/** The approved homepage copy. Used until the writer saves their own in Settings. */
export const defaultHomepage = {
  headline: 'Stories Crafted for Restless Minds.',
  introduction:
    'Writing is my practice—an ever-evolving craft where I blend storytelling with sharp analysis. While I love integrating research and human psychology into my personal work, I have no problem adapting my voice to best serve the story at hand. A writer with many faces, I shape narratives that inform, entertain, and challenge perspectives.',
  passions:
    'Viral educational reels, true crime monologues, cultural essays, science history, and hot takes that hook restless digital audiences within the first three seconds.',
  projects:
    'Scripting documentary YouTube narratives, ghostwriting high-retention video treatments for creators, and publishing my personal fiction series *The Toughest Choice*.',
  invitation:
    "Know any creators, brands, or publications with a passion for storytelling and high-retention words? I'd love to collaborate on your vision! Shoot me a message on our contact page!",
};
export type HomepageText = typeof defaultHomepage;

/** An empty Passions or Projects hides that line. Other fields fall back to the default. */
export function readHomepage(value: Record<string, Json> | undefined): HomepageText {
  const read = (key: keyof HomepageText, optional = false) => {
    const text = value?.[key];
    return typeof text === 'string' && (optional || text.trim())
      ? text.trim()
      : defaultHomepage[key];
  };
  return {
    headline: read('headline'),
    introduction: read('introduction'),
    passions: read('passions', true),
    projects: read('projects', true),
    invitation: read('invitation'),
  };
}
