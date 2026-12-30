'use client';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import type { Json, SiteSettings } from '@/lib/content/types';
import { changePassword, saveSettings } from '@/app/admin/actions';
import { readHomepage } from '@/lib/content/homepage';
import { Button, Field, Input, ErrorState } from '@/components/ui/primitives';
import { AutoTextarea } from '@/components/ui/auto-textarea';

function SettingsSection({
  title,
  description,
  action,
  onSave,
  children,
}: {
  title: string;
  description: string;
  action: string;
  onSave: () => Promise<{ error?: string }>;
  children: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <form
      aria-label={title}
      className="grid gap-6 border-t border-line/60 py-10 md:grid-cols-[14rem_1fr] md:gap-10"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        const result = await onSave().catch(() => ({
          error: 'Could not reach the server. Please try again.',
        }));
        setBusy(false);
        if (result.error) setError(result.error);
        else toast.success('Saved.');
      }}
    >
      <div>
        <h2 className="mb-2 text-xl font-semibold">{title}</h2>
        <p className="text-sm leading-relaxed text-secondary">{description}</p>
      </div>
      <div className="space-y-6">
        {children}
        {error && <ErrorState>{error}</ErrorState>}
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving…' : action}
        </Button>
      </div>
    </form>
  );
}
export function SettingsForm({ settings }: { settings: SiteSettings[] }) {
  const stored = (id: string): Record<string, Json> =>
    settings.find((s) => s.id === id)?.value || {};
  const [site, setSite] = useState({
    title: String(stored('site').title || 'Chirag Mohan'),
    description: String(
      stored('site').description || 'Chirag Mohan — Freelance writer and scriptwriter.',
    ),
  });
  const [home, setHome] = useState(() => readHomepage(stored('homepage')));
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const text = (key: keyof typeof home) => ({
    id: `home-${key}`,
    value: home[key],
    maxLength: 3000,
    onChange: (e: { target: { value: string } }) => setHome({ ...home, [key]: e.target.value }),
  });
  const passwordSection = (
    <SettingsSection
      title="Password"
      description="Change the password you use to sign in to the studio."
      action="Change password"
      onSave={async () => {
        if (password !== again) return { error: 'The two passwords do not match.' };
        const result = await changePassword(password);
        if (!result.error) {
          setPassword('');
          setAgain('');
        }
        return result;
      }}
    >
      <Field label="New password" htmlFor="new-password" hint="At least 10 characters.">
        <Input
          id="new-password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          maxLength={72}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      <Field label="New password again" htmlFor="new-password-again">
        <Input
          id="new-password-again"
          type="password"
          autoComplete="new-password"
          required
          value={again}
          onChange={(e) => setAgain(e.target.value)}
        />
      </Field>
    </SettingsSection>
  );
  return (
    <div>
      <SettingsSection
        title="About you"
        description="The introduction on your homepage and About page. Put *asterisks* around words for italics, and leave an empty line between paragraphs."
        action="Save introduction"
        onSave={() => saveSettings({ id: 'homepage', value: home })}
      >
        <Field label="Headline" htmlFor="home-headline">
          <Input {...text('headline')} maxLength={200} required />
        </Field>
        <Field label="Introduction" htmlFor="home-introduction">
          <AutoTextarea {...text('introduction')} required />
        </Field>
        <Field label="Passions" htmlFor="home-passions" hint="Leave empty to hide this line.">
          <AutoTextarea {...text('passions')} />
        </Field>
        <Field label="Projects" htmlFor="home-projects" hint="Leave empty to hide this line.">
          <AutoTextarea {...text('projects')} />
        </Field>
        <Field label="Invitation to get in touch" htmlFor="home-invitation">
          <AutoTextarea {...text('invitation')} required />
        </Field>
      </SettingsSection>
      <SettingsSection
        title="Search and sharing"
        description="What people see in Google results, browser tabs and shared links."
        action="Save"
        onSave={() => saveSettings({ id: 'site', value: { ...stored('site'), ...site } })}
      >
        <Field label="Site title" htmlFor="site-title">
          <Input
            id="site-title"
            value={site.title}
            onChange={(e) => setSite({ ...site, title: e.target.value })}
            maxLength={300}
            required
          />
        </Field>
        <Field label="Site description" htmlFor="site-description">
          <AutoTextarea
            id="site-description"
            rows={2}
            value={site.description}
            onChange={(e) => setSite({ ...site, description: e.target.value })}
            maxLength={1000}
          />
        </Field>
      </SettingsSection>
      {passwordSection}
    </div>
  );
}
