// src/providers/CrossmintProviders.tsx
// Crossmint Auth + Wallet Provider wrapper

import React from 'react';
import {
  CrossmintProvider,
  CrossmintAuthProvider,
  CrossmintWalletProvider,
} from '@crossmint/client-sdk-react-native-ui';

const CROSSMINT_API_KEY = process.env.EXPO_PUBLIC_CROSSMINT_API_KEY || '';

type ProvidersProps = {
  children: React.ReactNode;
};

export default function CrossmintProviders({ children }: ProvidersProps) {
  return (
    <CrossmintProvider apiKey={CROSSMINT_API_KEY}>
      <CrossmintAuthProvider>
        <CrossmintWalletProvider
          createOnLogin={{
            chain: 'base-sepolia',
            recovery: { type: 'email' },
          }}
        >
          {children}
        </CrossmintWalletProvider>
      </CrossmintAuthProvider>
    </CrossmintProvider>
  );
}
