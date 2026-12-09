import type { Metadata } from 'next';
import { calendarYear } from '@/lib/calendar';
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeInitializer } from '@/components/layout/ThemeInitializer';

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const title = 'Eski Vakitmatik Dosya ve Program İndirme';
const description = `Eski Vakitmatik cihazları için ${calendarYear} namaz vakti dosyasını ve Windows programını indirin.`;

export const metadata: Metadata = {
  metadataBase: new URL('https://vakitmatikdosya.vercel.app'),
  title,
  description,
  openGraph: {
    title,
    description,
    url: '/',
    siteName: 'Vakitmatik Eski Sistem',
    locale: 'tr_TR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className={`${inter.variable} antialiased min-h-screen flex flex-col`}>
        <ThemeInitializer />
        {children}
      </body>
    </html>
  );
}
