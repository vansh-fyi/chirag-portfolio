import type { Metadata } from 'next';
import { Newsreader, Caveat, JetBrains_Mono } from 'next/font/google';
import { Toaster } from 'sonner';
import './globals.css';
import { publicSiteSettings } from '@/lib/content/site-settings';
const newsreader = Newsreader({
  subsets: ['latin'],
  variable: '--font-newsreader',
  axes: ['opsz'],
  style: ['normal', 'italic'],
  display: 'swap',
});
const caveat = Caveat({
  subsets: ['latin'],
  variable: '--font-caveat',
  weight: ['400', '600'],
  display: 'swap',
});
const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
  preload: false,
});
export async function generateMetadata(): Promise<Metadata> {
  const settings = await publicSiteSettings();
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
    title: { default: settings.title, template: `%s | ${settings.title}` },
    description: settings.description,
    twitter: {
      card: 'summary_large_image',
      title: settings.title,
      description: settings.description,
    },
    authors: [{ name: 'Chirag Mohan' }],
    openGraph: {
      type: 'website',
      siteName: settings.title,
      title: settings.title,
      description: settings.description,
    },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${newsreader.variable} ${caveat.variable} ${mono.variable} scroll-smooth motion-reduce:scroll-auto`}
    >
      <body className="min-h-screen overflow-x-clip bg-canvas pb-20 font-serif text-ink antialiased selection:bg-line selection:text-ink">
        <a
          href="#main"
          className="sr-only fixed top-2 left-2 z-90 bg-ink px-4 py-2 text-canvas focus:not-sr-only"
        >
          Skip to content
        </a>
        {children}
        <Toaster richColors position="bottom-right" />
      </body>
    </html>
  );
}
