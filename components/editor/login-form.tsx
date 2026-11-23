'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from '@/app/admin/actions';
import { Button, Field, Input, ErrorState } from '@/components/ui/primitives';
export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="max-w-md space-y-6"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        setBusy(true);
        setError('');
        try {
          const r = await signIn(data);
          if (r.error) setError(r.error);
          else {
            router.replace('/admin');
            router.refresh();
          }
        } catch {
          setError('Unable to connect. Please try again.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <Field label="Email" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="username" required />
      </Field>
      <Field label="Password" htmlFor="password">
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </Field>
      {error && <ErrorState>{error}</ErrorState>}
      <Button type="submit" disabled={busy}>
        {busy ? 'Signing in…' : 'Sign in'}
      </Button>
      <p className="text-sm text-muted">Access is limited to authorized administrators.</p>
    </form>
  );
}
