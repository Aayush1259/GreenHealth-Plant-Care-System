import type { Metadata, Viewport } from 'next';
import { Playfair_Display, Poppins } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { Providers } from './providers';

const body = Poppins({ variable: '--font-body', subsets: ['latin'], weight: ['400', '500', '600', '700'] });
const heading = Playfair_Display({ variable: '--font-heading', subsets: ['latin'], weight: ['600', '700'] });

export const metadata: Metadata = {
  title: 'GreenHealth',
  description: 'Your AI-powered companion for plant care.',
  manifest: '/manifest.json',
  icons: { icon: '/favicon.ico', apple: '/icons/logo.png' },
};

// "cover" lets the app fill phones with a notch; the layout then keeps clear of it.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#10b981',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${body.variable} ${heading.variable} antialiased`}>
        <Providers>
          {children}
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
