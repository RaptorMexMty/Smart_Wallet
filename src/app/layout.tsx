'use client';

import './globals.css';
import { cn } from '@/lib/utils';
import { CombinedProviders } from '@/providers/CombinedProviders';


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <title>Billetera Sabia</title>
      </head>
      <body className={cn('antialiased')}>
        <CombinedProviders>
          {children}
        </CombinedProviders>
      </body>
    </html>
  );
}
