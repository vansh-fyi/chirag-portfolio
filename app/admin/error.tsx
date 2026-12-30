'use client';
import { Button, Container, ErrorState } from '@/components/ui/primitives';
export default function Error({ reset }: { reset: () => void }) {
  return (
    <Container className="space-y-6 py-12">
      <ErrorState>
        This page could not be loaded. Check your internet connection, then try again.
      </ErrorState>
      <Button onClick={reset}>Try again</Button>
    </Container>
  );
}
