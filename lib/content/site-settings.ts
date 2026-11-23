import 'server-only';
import { cache } from 'react';
import { getSettings } from './queries';
export const publicSiteSettings = cache(async () => {
  const settings = await getSettings();
  const site = settings.find((s) => s.id === 'site')?.value || {};
  return {
    title: typeof site.title === 'string' && site.title.trim() ? site.title : 'Chirag Mohan',
    description:
      typeof site.description === 'string' && site.description.trim()
        ? site.description
        : 'Chirag Mohan — Freelance writer and scriptwriter.',
  };
});
