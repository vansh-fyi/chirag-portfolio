'use client';

import { useRef, useState } from 'react';
import { sendContact } from '@/app/(public)/contact/actions';
import type { ContactResult } from '@/lib/contact-email';
import { Button, Field, Input, Textarea } from '@/components/ui/primitives';

export function ContactForm({ enabled }: { enabled: boolean }) {
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<ContactResult | null>(null);
  const errors = result?.status === 'error' ? result.fields : undefined;
  return (
    <form
      className="max-w-xl space-y-6"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!enabled || submitting.current) return;
        const form = event.currentTarget;
        submitting.current = true;
        setPending(true);
        setResult(null);
        try {
          const next = await sendContact(new FormData(form));
          setResult(next);
          if (next.status === 'sent') form.reset();
        } catch {
          setResult({
            status: 'error',
            message: 'Your message could not be sent. Please try again.',
          });
        } finally {
          submitting.current = false;
          setPending(false);
        }
      }}
    >
      <fieldset className="space-y-5" disabled={!enabled || pending}>
        <legend className="sr-only">Your message</legend>
        <Field htmlFor="contact-name" label="Name">
          <Input
            id="contact-name"
            name="name"
            autoComplete="name"
            required
            maxLength={120}
            aria-invalid={!!errors?.name}
            aria-describedby={errors?.name ? 'contact-name-error' : undefined}
          />
          {errors?.name && (
            <p className="text-sm text-error" id="contact-name-error">
              {errors.name}
            </p>
          )}
        </Field>
        <Field htmlFor="contact-email" label="Email">
          <Input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            aria-invalid={!!errors?.email}
            aria-describedby={errors?.email ? 'contact-email-error' : undefined}
          />
          {errors?.email && (
            <p className="text-sm text-error" id="contact-email-error">
              {errors.email}
            </p>
          )}
        </Field>
        <Field htmlFor="contact-message" label="Message">
          <Textarea
            id="contact-message"
            name="message"
            rows={6}
            required
            maxLength={3000}
            aria-invalid={!!errors?.message}
            aria-describedby={errors?.message ? 'contact-message-error' : undefined}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
          />
          {errors?.message && (
            <p className="text-sm text-error" id="contact-message-error">
              {errors.message}
            </p>
          )}
        </Field>
        <div hidden>
          <label htmlFor="contact-website">Leave this field empty</label>
          <input id="contact-website" name="website" autoComplete="off" tabIndex={-1} />
        </div>
        <Button type="submit" className="active:scale-[0.98]">
          {pending ? 'Sending…' : 'Send message'}
        </Button>
      </fieldset>
      {!enabled && <p className="text-secondary">Email delivery is coming soon.</p>}
      {result?.status === 'sent' && (
        <p role="status" className="text-secondary">
          Thanks. Your message was sent.
        </p>
      )}
      {result?.status === 'error' && (
        <p role="alert" className="text-error">
          {result.message}
        </p>
      )}
    </form>
  );
}
