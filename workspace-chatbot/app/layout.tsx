import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: { default: 'ContextDesk · AI Knowledge Assistant', template: '%s · ContextDesk' },
  description: 'A multi-workspace knowledge assistant with document-grounded answers, citations and structured actions.',
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
