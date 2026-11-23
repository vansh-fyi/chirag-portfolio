import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deliverContact } from '@/lib/contact-email';

vi.mock('server-only', () => ({}));

function message() {
  const form = new FormData();
  form.set('name', 'Visitor');
  form.set('email', 'visitor@example.com');
  form.set('message', 'I would like to discuss a script.');
  return form;
}

describe('contact email delivery', () => {
  const send = vi.fn<typeof fetch>();

  beforeEach(() => {
    send.mockReset();
    vi.stubGlobal('fetch', send);
    vi.stubEnv('RESEND_API_KEY', 're_mock');
    vi.stubEnv('CONTACT_FROM_EMAIL', 'site@example.com');
    vi.stubEnv('CONTACT_TO_EMAIL', 'writer@example.com');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('leaves delivery disabled when the recipient is a placeholder', async () => {
    vi.stubEnv('CONTACT_TO_EMAIL', 'recipient@example.com');
    expect(await deliverContact(message())).toMatchObject({ status: 'error' });
    expect(send).not.toHaveBeenCalled();
  });

  it('rejects an invalid address and honeypot submissions before sending', async () => {
    const form = message();
    form.set('email', 'invalid');
    expect(await deliverContact(form)).toMatchObject({
      status: 'error',
      fields: { email: expect.any(String) },
    });
    form.set('email', 'visitor@example.com');
    form.set('website', 'filled');
    expect(await deliverContact(form)).toMatchObject({ status: 'error' });
    expect(send).not.toHaveBeenCalled();
  });

  it('sends plain text to the configured recipient with the visitor as reply-to', async () => {
    const form = message();
    form.set('to', 'other@example.com');
    send.mockResolvedValueOnce(Response.json({ id: 'accepted' }));
    expect(await deliverContact(form)).toEqual({ status: 'sent' });
    const [endpoint, options] = send.mock.calls[0];
    expect(endpoint).toBe('https://api.resend.com/emails');
    expect(JSON.parse(String(options?.body))).toMatchObject({
      from: 'Chirag Mohan Portfolio <site@example.com>',
      to: ['writer@example.com'],
      reply_to: 'visitor@example.com',
      text: expect.stringContaining('I would like to discuss a script.'),
    });
  });

  it('does not claim a rejected email was sent', async () => {
    send.mockResolvedValueOnce(new Response(null, { status: 403 }));
    expect(await deliverContact(message())).toMatchObject({ status: 'error' });
  });
});
