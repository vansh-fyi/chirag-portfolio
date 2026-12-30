'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { Button, Container, ErrorState } from '@/components/ui/primitives';
import { signOut } from '@/app/admin/actions';
export function StudioShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // The editor brings its own header so the page can be all about the words.
  if (/^\/admin\/content\/(new|[^/]+\/edit)$/.test(path)) return children;
  return (
    <>
      <header className="sticky top-0 z-40 h-studio-header border-b border-line/50 bg-canvas">
        <Container className="flex h-full items-center justify-between gap-4">
          <Link href="/admin" className="text-xl font-bold tracking-tight">
            Chirag Mohan{' '}
            <span className="ml-2 hidden font-cursive font-normal text-muted sm:inline">
              Writing Studio
            </span>
          </Link>
          <div className="flex items-center gap-1">
            <Link
              href="/"
              target="_blank"
              className="flex min-h-11 items-center px-2 text-sm underline-offset-4 hover:underline"
            >
              View website
            </Link>
            {path !== '/admin/login' && (
              <Button
                variant="ghost"
                className="shrink-0 px-3 max-sm:-mr-3"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const result = await signOut();
                    if (result.error) setError(result.error);
                    else {
                      router.push('/admin/login');
                      router.refresh();
                    }
                  } catch {
                    setError('Could not sign you out. Try again.');
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy ? 'Signing out…' : 'Sign out'}
              </Button>
            )}
          </div>
        </Container>
      </header>
      {path !== '/admin/login' && (
        <Container className="flex items-center gap-2 border-b border-line/50 py-3">
          <nav aria-label="Studio" className="-mx-2 flex flex-1 gap-1 overflow-x-auto px-2">
            {[
              ['/admin', 'Overview'],
              ['/admin/content', 'Writing'],
              ['/admin/homepage', 'Homepage'],
              ['/admin/media', 'Images'],
              ['/admin/tags', 'Tags'],
              ['/admin/settings', 'Settings'],
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href}
                aria-current={path === href ? 'page' : undefined}
                className="inline-flex min-h-11 shrink-0 items-center rounded-full px-3 py-2 text-sm hover:bg-line/30 aria-[current=page]:bg-ink aria-[current=page]:text-canvas"
              >
                {label}
              </Link>
            ))}
          </nav>
        </Container>
      )}
      {error && (
        <Container>
          <ErrorState>{error}</ErrorState>
        </Container>
      )}
      <main id="main">{children}</main>
    </>
  );
}
