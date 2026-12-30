import 'server-only';
import { cache } from 'react';
import { getSettings } from './queries';
import { readHomepage } from './homepage';
const loadSettings = cache(getSettings);
export async function homepageText() {
  return readHomepage((await loadSettings()).find((s) => s.id === 'homepage')?.value);
}
export const publicSiteSettings = cache(async () => {
  const settings = await loadSettings();
  const site = settings.find((s) => s.id === 'site')?.value || {};
  return {
    title: typeof site.title === 'string' && site.title.trim() ? site.title : 'Chirag Mohan',
    description:
      typeof site.description === 'string' && site.description.trim()
        ? site.description
        : 'Chirag Mohan — Freelance writer and scriptwriter.',
  };
});
