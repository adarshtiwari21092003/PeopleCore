import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'PeopleCore — People, thoughtfully managed', description: 'Employee lifecycle and workforce management' };
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body>{children}</body></html>;
}
