// app/_layout.tsx
// Root layout with Crossmint providers and edge-to-edge navigation

import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet, Platform } from 'react-native';
import CrossmintProviders from '../src/providers/CrossmintProviders';

export default function RootLayout() {
  return (
    <CrossmintProviders>
      <View style={styles.container}>
        <StatusBar style="light" translucent backgroundColor="transparent" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: styles.screenContent,
            animation: 'fade',
          }}
        />
      </View>
    </CrossmintProviders>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0A',
    ...Platform.select({
      web: {
        position: 'absolute' as any,
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
      },
    }),
  },
  screenContent: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
});
