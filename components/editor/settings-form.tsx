'use client';
import { useState } from 'react';
import type { SiteSettings } from '@/lib/content/types';
import { saveSettings } from '@/app/admin/actions';
import { Button, Field, Input, Textarea, ErrorState } from '@/components/ui/primitives';
export function SettingsForm({ settings }: { settings: SiteSettings[] }) {
  const site = settings.find((s) => s.id === 'site')?.value || {};
  const [title, setTitle] = useState(String(site.title || ''));
  const [description, setDescription] = useState(String(site.description || ''));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  return (
    <form
      className="max-w-xl space-y-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        setNotice('');
        try {
          const r = await saveSettings({ id: 'site', value: { ...site, title, description } });
          if (r.error) {
            setError(r.error);
            return;
          }
          setNotice('Public settings saved.');
        } catch {
          setError('Unable to save settings. Please try again.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <p className="text-secondary">
        These settings control the website metadata. Featured selections and display order are
        managed in each piece’s publishing details.
      </p>
      <Field label="Website title" htmlFor="site-title">
        <Input
          id="site-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={300}
          required
        />
      </Field>
      <Field label="Website description" htmlFor="site-description">
        <Textarea
          id="site-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={1000}
        />
      </Field>
      {error && <ErrorState>{error}</ErrorState>}
      <p role="status">{notice}</p>
      <Button type="submit" disabled={busy}>
        {busy ? 'Saving…' : 'Save public settings'}
      </Button>
    </form>
  );
}
