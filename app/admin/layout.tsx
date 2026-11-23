import type { ReactNode } from 'react';
import { StudioShell } from '@/components/editor/studio-shell';
export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Writing Studio — Chirag Mohan',
  robots: { index: false, follow: false },
};
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <StudioShell>{children}</StudioShell>;
}
