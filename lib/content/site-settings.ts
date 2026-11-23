import 'server-only';
import { cache } from 'react';
import { z } from 'zod';
import { getSettings } from './queries';
export const publicSiteSettings = cache(async () => {
  const settings = await getSettings();
  const site = settings.find((s) => s.id === 'site')?.value || {};
  const contact = settings.find((s) => s.id === 'contact')?.value || {};
  const email = z.email().safeParse(contact.email);
  return {
    title: typeof site.title === 'string' && site.title.trim() ? site.title : 'Chirag Mohan',
    description:
      typeof site.description === 'string' && site.description.trim()
        ? site.description
        : 'Chirag Mohan — Freelance writer and scriptwriter.',
    email: email.success ? email.data : 'chiragmohan.writer@gmail.com',
  };
});
