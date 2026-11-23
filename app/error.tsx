'use client';
import { Container, ErrorState, Button } from '@/components/ui/primitives';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main id="main">
      <Container className="space-y-6 pt-12">
        <ErrorState>Writing could not be loaded. Check your connection and try again.</ErrorState>
        <Button onClick={reset}>Try again</Button>
      </Container>
    </main>
  );
}
