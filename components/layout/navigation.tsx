import Link from 'next/link';
import { Container } from '@/components/ui/primitives';
export function Navigation({ reading = false }: { reading?: boolean }) {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-line/40 bg-canvas/90 backdrop-blur-md">
      <Container reading={reading} className="flex items-center justify-between py-4">
        <Link
          href="/"
          className="text-xl font-bold tracking-tight text-ink no-underline transition-opacity hover:opacity-75"
        >
          Chirag Mohan
        </Link>
        <nav
          aria-label="Main navigation"
          className="flex items-center gap-3 compact:gap-6 sm:gap-8"
        >
          {[
            ['Works', 'work'],
            ['Blog', 'blog'],
            ['About', 'about'],
            ['Contact', 'contact'],
          ].map(([name, id]) => (
            <Link
              key={id}
              href={`/#${id}`}
              className="text-sm font-medium tracking-wide text-ink no-underline transition-opacity hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
            >
              {name}
            </Link>
          ))}
        </nav>
      </Container>
    </header>
  );
}
