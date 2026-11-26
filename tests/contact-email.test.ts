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
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('rejects an invalid address and honeypot submissions before sending', async () => {
    const form = message();
    form.set('email', 'invalid');
    expect(await deliverContact(form, null)).toMatchObject({
      status: 'error',
      fields: { email: expect.any(String) },
    });
    form.set('email', 'visitor@example.com');
    form.set('website', 'filled');
    expect(await deliverContact(form, null)).toMatchObject({ status: 'error' });
    expect(send).not.toHaveBeenCalled();
  });

  it('forwards only the validated fields to Formspree', async () => {
    const form = message();
    form.set('to', 'other@example.com');
    const origin = 'https://chiragmohan.vercel.app';
    send.mockResolvedValueOnce(Response.json({ next: 'https://formspree.io/thanks' }));
    expect(await deliverContact(form, origin)).toEqual({ status: 'sent' });
    const [endpoint, options] = send.mock.calls[0];
    expect(endpoint).toBe('https://formspree.io/f/mgakdbkr');
    expect(options?.method).toBe('POST');
    expect(options?.headers).toMatchObject({ Accept: 'application/json', Referer: origin });
    expect(JSON.parse(String(options?.body))).toEqual({
      name: 'Visitor',
      email: 'visitor@example.com',
      message: 'I would like to discuss a script.',
      subject: 'New message from your portfolio',
    });
  });

  it('does not claim a rejected email was sent', async () => {
    send.mockResolvedValueOnce(new Response(null, { status: 403 }));
    expect(await deliverContact(message(), null)).toMatchObject({ status: 'error' });
  });

  it('asks the visitor to retry later when Formspree rate limits a submission', async () => {
    send.mockResolvedValueOnce(new Response(null, { status: 429 }));
    expect(await deliverContact(message(), null)).toEqual({
      status: 'error',
      message: expect.stringContaining('wait a minute'),
    });
  });
});
