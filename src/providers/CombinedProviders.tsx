'use client';

import { FirebaseClientProvider } from '@/firebase/provider';
import { PrivacyModeProvider } from '@/hooks/use-privacy-mode';
import React from 'react';

export function CombinedProviders({ children }: { children: React.ReactNode }) {
  return (
    <FirebaseClientProvider>
      <PrivacyModeProvider>
        {children}
      </PrivacyModeProvider>
    </FirebaseClientProvider>
  );
}
