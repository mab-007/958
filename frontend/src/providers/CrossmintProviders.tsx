// src/providers/CrossmintProviders.tsx
// Crossmint Auth Provider wrapper

import React from 'react';
import {
  CrossmintProvider,
  CrossmintAuthProvider,
} from '@crossmint/client-sdk-react-native-ui';

const CROSSMINT_API_KEY = process.env.EXPO_PUBLIC_CROSSMINT_API_KEY || '';

type ProvidersProps = {
  children: React.ReactNode;
};

export default function CrossmintProviders({ children }: ProvidersProps) {
  return (
    <CrossmintProvider apiKey={CROSSMINT_API_KEY}>
      <CrossmintAuthProvider>
        {children}
      </CrossmintAuthProvider>
    </CrossmintProvider>
  );
}
