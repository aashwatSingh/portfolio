import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { Footer, Header } from '@/components/Chrome';
import { site, siteUrl } from '@/content/site';
import './globals.css';

// Served from this site, so the page never asks another server for anything.
const archivo = localFont({
  src: '../fonts/archivo.woff2',
  weight: '100 900',
  variable: '--font-archivo',
  declarations: [{ prop: 'font-stretch', value: '62% 125%' }],
  adjustFontFallback: 'Arial',
});
const mono = localFont({ src: '../fonts/jetbrains-mono.woff2', weight: '100 800', variable: '--font-mono', adjustFontFallback: false });
const serif = localFont({ src: '../fonts/instrument-serif-italic.woff2', weight: '400', style: 'italic', variable: '--font-serif', adjustFontFallback: 'Times New Roman' });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: site.name, template: `%s | ${site.name}` },
  description: site.bio,
  openGraph: { type: 'website', siteName: site.name, images: [{ url: '/social.png', width: 1200, height: 630, alt: `${site.name}. ${site.bio}` }] },
  twitter: { card: 'summary_large_image' },
};
export const viewport: Viewport = { themeColor: '#050505', colorScheme: 'dark' };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${archivo.variable} ${mono.variable} ${serif.variable}`} data-scroll-behavior="smooth">
      <body>
        <a className="btn plain skip" href="#main">Skip to content</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
