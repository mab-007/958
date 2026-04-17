// app/onboarding/legal.tsx
// Terms & Privacy — center-aligned, continue pinned to bottom

import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator,
  Platform, ScrollView, Alert, Linking,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCrossmintAuth } from '@crossmint/client-sdk-react-native-ui';

const COLORS = {
  bg: '#0A0A0A', card: '#141414', border: 'rgba(255,255,255,0.1)',
  text: '#FFFFFF', textSecondary: '#888888', accent: '#E8D5A3',
  selected: 'rgba(232, 213, 163, 0.15)',
};
const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

export default function LegalScreen() {
  const { user } = useCrossmintAuth();
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const canContinue = acceptedTerms && acceptedPrivacy;

  const handleContinue = async () => {
    if (!canContinue) return;
    setIsPending(true);
    try {
      const res = await fetch(`${API_URL}/api/users/legal`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user?.email, acceptedPrivacyPolicy: true }),
      });
      const data = await res.json();
      if (data.success) router.push('/onboarding/name');
      else Alert.alert('Error', data.error || 'Failed to accept');
    } catch { Alert.alert('Error', 'Connection failed'); }
    finally { setIsPending(false); }
  };

  return (
    <View style={s.container}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={s.headerRow}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Terms & Privacy</Text>
      </View>

      <ScrollView contentContainerStyle={s.content}>
        <View style={s.centerArea}>
          {/* Logo */}
          <View style={s.logoWrap}>
            <Text style={s.logo}>958</Text>
          </View>

          <Text style={s.subtitle}>Please review and accept to continue</Text>

          {/* Terms checkbox */}
          <TouchableOpacity style={[s.checkRow, acceptedTerms && s.checkRowActive]}
            onPress={() => setAcceptedTerms(!acceptedTerms)} activeOpacity={0.7}>
            <View style={[s.checkBox, acceptedTerms && s.checkBoxActive]}>
              {acceptedTerms && <Ionicons name="checkmark" size={14} color={COLORS.bg} />}
            </View>
            <Text style={s.checkText}>
              I agree to the{' '}
              <Text style={s.link} onPress={() => Linking.openURL('https://crossmint.com/terms')}>Terms of Service</Text>
            </Text>
          </TouchableOpacity>

          {/* Privacy checkbox */}
          <TouchableOpacity style={[s.checkRow, acceptedPrivacy && s.checkRowActive]}
            onPress={() => setAcceptedPrivacy(!acceptedPrivacy)} activeOpacity={0.7}>
            <View style={[s.checkBox, acceptedPrivacy && s.checkBoxActive]}>
              {acceptedPrivacy && <Ionicons name="checkmark" size={14} color={COLORS.bg} />}
            </View>
            <Text style={s.checkText}>
              I agree to the{' '}
              <Text style={s.link} onPress={() => Linking.openURL('https://crossmint.com/privacy')}>Privacy Policy</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Continue pinned to bottom */}
      <View style={s.bottomBar}>
        <TouchableOpacity style={[s.continueBtn, !canContinue && s.continueBtnOff]}
          onPress={handleContinue} disabled={isPending || !canContinue} activeOpacity={0.8}>
          {isPending ? <ActivityIndicator color={COLORS.bg} size="small" /> : (
            <><Text style={s.continueText}>Continue</Text><Ionicons name="arrow-forward" size={20} color={COLORS.bg} /></>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: Platform.select({ ios: 60, android: 40, default: 40 }), paddingBottom: 8 },
  backBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'flex-start' },
  headerTitle: { fontSize: 22, fontWeight: '600', color: COLORS.text },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 32 },
  centerArea: { alignItems: 'center' },
  logoWrap: { width: 72, height: 72, borderRadius: 36, backgroundColor: COLORS.card, justifyContent: 'center', alignItems: 'center', marginBottom: 24, borderWidth: 1, borderColor: COLORS.border },
  logo: { fontSize: 24, fontWeight: '200', color: COLORS.text, letterSpacing: 2 },
  subtitle: { fontSize: 15, color: COLORS.textSecondary, marginBottom: 32, textAlign: 'center' },
  checkRow: { flexDirection: 'row', alignItems: 'center', width: '100%', backgroundColor: COLORS.card, borderRadius: 14, padding: 16, marginBottom: 12, gap: 14, borderWidth: 1, borderColor: COLORS.border },
  checkRowActive: { borderColor: COLORS.accent, backgroundColor: COLORS.selected },
  checkBox: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: COLORS.textSecondary, justifyContent: 'center', alignItems: 'center' },
  checkBoxActive: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  checkText: { fontSize: 15, color: COLORS.text, flex: 1, lineHeight: 22 },
  link: { color: COLORS.accent, textDecorationLine: 'underline' },
  bottomBar: { paddingHorizontal: 24, paddingBottom: Platform.select({ ios: 40, android: 24, default: 24 }) },
  continueBtn: { backgroundColor: COLORS.text, paddingVertical: 16, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  continueBtnOff: { opacity: 0.35 },
  continueText: { fontSize: 16, fontWeight: '600', color: COLORS.bg },
});
