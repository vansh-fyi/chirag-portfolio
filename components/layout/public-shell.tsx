import type { ReactNode } from 'react';
import { Navigation } from '@/components/layout/navigation';
import { Container } from '@/components/ui/primitives';

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <>
      <Navigation />
      <main id="main">
        <Container className="pt-10">{children}</Container>
      </main>
    </>
  );
}
