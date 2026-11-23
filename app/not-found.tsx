import { Container, PageHeading, ButtonLink } from '@/components/ui/primitives';
export default function NotFound() {
  return (
    <main id="main">
      <Container className="pt-20">
        <PageHeading subtitle="This piece may have moved, or is not published.">
          Writing not found.
        </PageHeading>
        <ButtonLink href="/">Return to the portfolio</ButtonLink>
      </Container>
    </main>
  );
}
