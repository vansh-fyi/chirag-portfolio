import { Navigation } from '@/components/layout/navigation';
import { Container } from '@/components/ui/primitives';
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navigation reading />
      <main id="main">
        <Container reading className="pt-8">
          {children}
        </Container>
      </main>
    </>
  );
}
