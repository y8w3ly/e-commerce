import type { Metadata, Viewport } from 'next';
import { Noto_Sans_Arabic, Urbanist } from 'next/font/google';
import '@/app/globals.css';
import { LocaleController } from '@/components/providers/locale-controller';

const urbanist = Urbanist({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
  preload: true
});

const notoSansArabic = Noto_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-arabic',
  display: 'swap',
  preload: true
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#FAF6F0'
};

export const metadata: Metadata = {
  title: {
    default: 'ZAKI MODE | Boutique feminine elegante',
    template: '%s | ZAKI MODE'
  },
  description:
    'Decouvrez ZAKI MODE, une boutique feminine en ligne avec des pieces elegantes, des ensembles soignes et une selection moderne pensee pour le quotidien.',
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico'
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="fr"
      dir="ltr"
      className={`${urbanist.variable} ${notoSansArabic.variable}`}
      suppressHydrationWarning
    >
      <body className={urbanist.className} suppressHydrationWarning>
        <LocaleController />
        {children}
      </body>
    </html>
  );
}
