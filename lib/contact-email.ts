import 'server-only';
import { z } from 'zod';

const contactEndpoint = 'https://formspree.io/f/mgakdbkr';
const contactFields = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(120, 'Use 120 characters or fewer.'),
  email: z.string().trim().max(254).pipe(z.email('Enter a valid email address.')),
  message: z.string().trim().min(1, 'Enter a message.').max(3000, 'Use 3,000 characters or fewer.'),
});

type Field = keyof z.infer<typeof contactFields>;
export type ContactResult =
  | { status: 'sent' }
  | { status: 'error'; message: string; fields?: Partial<Record<Field, string>> };

export async function deliverContact(
  form: FormData,
  referer: string | null,
): Promise<ContactResult> {
  if (form.get('website')) {
    return { status: 'error', message: 'The message could not be sent.' };
  }

  const parsed = contactFields.safeParse({
    name: form.get('name'),
    email: form.get('email'),
    message: form.get('message'),
  });
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    return {
      status: 'error',
      message: 'Check the highlighted fields and try again.',
      fields: {
        name: fieldErrors.name?.[0],
        email: fieldErrors.email?.[0],
        message: fieldErrors.message?.[0],
      },
    };
  }

  try {
    const response = await fetch(contactEndpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(referer ? { Referer: referer } : {}),
      },
      body: JSON.stringify({ ...parsed.data, subject: 'New message from your portfolio' }),
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 429) {
      return {
        status: 'error',
        message: 'Too many submissions. Please wait a minute and try again.',
      };
    }
    const receipt = response.ok ? await response.json() : null;
    if (typeof receipt?.next === 'string' && receipt.next) return { status: 'sent' };
    console.warn('Contact email provider rejected the request', response.status);
  } catch {
    console.warn('Contact email provider request failed');
  }
  return {
    status: 'error',
    message: 'Your message could not be sent. Please try again in a moment.',
  };
}
