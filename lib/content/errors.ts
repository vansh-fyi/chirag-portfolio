import { ZodError } from 'zod';

const fieldMessages: Record<string, string> = {
  title: 'Add a title of up to 300 characters.',
  slug: 'The web address can only use lowercase letters, numbers and single hyphens.',
  dek: 'The subtitle is too long. Keep it under 2,000 characters.',
  excerpt: 'The card description is too long. Keep it under 2,000 characters.',
  seo_description: 'The search description is too long. Keep it under 500 characters.',
  name: 'Give the tag a name of up to 80 characters.',
  email: 'Enter a valid email address.',
};

/** Turns validation, database and sign-in failures into something a writer can act on. */
export function friendlyError(error: unknown): string {
  if (error instanceof ZodError) {
    const issue = error.issues[0];
    const field = String(issue?.path[0] ?? '');
    if (fieldMessages[field]) return fieldMessages[field];
    if (field === 'body')
      return `Something in the text cannot be saved (${issue.message}). Undo your last paste or change, then try again.`;
    return issue?.message || 'Some details are not valid. Check them and try again.';
  }
  const { code, message } = (typeof error === 'object' && error ? error : {}) as {
    code?: string;
    message?: string;
  };
  if (code === '23505')
    return /tag/i.test(message || '')
      ? 'That tag already exists.'
      : 'Another piece in this section already uses that web address. Choose a different one in Details.';
  if (code === 'PGRST202' || code === 'PGRST205' || code === '42P01' || code === '42883')
    return 'The studio database needs its latest update. Ask the person who set up the site to apply the migrations.';
  if (message === 'Sign in required.')
    return 'You have been signed out. Sign in again in another tab, then return here. Your words are still on this page.';
  if (message?.startsWith('Media is referenced'))
    return 'This image is used in a piece of writing. Remove it there first.';
  return message || 'That did not work. Please try again.';
}
