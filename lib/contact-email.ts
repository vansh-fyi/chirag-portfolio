import 'server-only';
import { createHash } from 'node:crypto';
import { z } from 'zod';

const contactFields = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(120, 'Use 120 characters or fewer.'),
  email: z.string().trim().max(254).pipe(z.email('Enter a valid email address.')),
  message: z.string().trim().min(1, 'Enter a message.').max(3000, 'Use 3,000 characters or fewer.'),
});

type Field = keyof z.infer<typeof contactFields>;
export type ContactResult =
  | { status: 'sent' }
  | { status: 'error'; message: string; fields?: Partial<Record<Field, string>> };

const emailConfig = z.object({
  key: z.string().trim().startsWith('re_'),
  from: z.email(),
  to: z.email().refine((address) => address !== 'recipient@example.com'),
});

export function getContactEmailConfig() {
  return emailConfig.safeParse({
    key: process.env.RESEND_API_KEY,
    from: process.env.CONTACT_FROM_EMAIL,
    to: process.env.CONTACT_TO_EMAIL,
  });
}

export async function deliverContact(form: FormData): Promise<ContactResult> {
  const config = getContactEmailConfig();
  if (!config.success) {
    return {
      status: 'error',
      message: 'Message delivery is not set up yet. Please check back later.',
    };
  }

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

  const { name, email, message } = parsed.data;
  const payload = JSON.stringify({
    from: `Chirag Mohan Portfolio <${config.data.from}>`,
    to: [config.data.to],
    reply_to: email,
    subject: 'New message from your portfolio',
    text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
  });

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.data.key}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `contact/${createHash('sha256').update(payload).digest('hex')}`,
      },
      body: payload,
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    const receipt = response.ok ? await response.json() : null;
    if (typeof receipt?.id === 'string' && receipt.id) return { status: 'sent' };
    console.warn('Contact email provider rejected the request', response.status);
  } catch {
    console.warn('Contact email provider request failed');
  }
  return {
    status: 'error',
    message: 'Your message could not be sent. Please try again in a moment.',
  };
}
