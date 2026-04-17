// app/onboarding/name.tsx
// Name entry — minimalist bottom-line inputs, center-aligned

import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ActivityIndicator, Platform, KeyboardAvoidingView, ScrollView, Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCrossmintAuth } from '@crossmint/client-sdk-react-native-ui';

const COLORS = {
  bg: '#0A0A0A', card: '#141414', border: 'rgba(255,255,255,0.1)',
  text: '#FFFFFF', textSecondary: '#888888', accent: '#E8D5A3',
};
const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

export default function NameScreen() {
  const { user } = useCrossmintAuth();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [isPending, setIsPending] = useState(false);

  const canContinue = firstName.trim().length >= 2 && lastName.trim().length >= 2;

  const handleContinue = async () => {
    if (!canContinue) return;
    setIsPending(true);
    try {
      const res = await fetch(`${API_URL}/api/users/details`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user?.email, firstName: firstName.trim(), lastName: lastName.trim(), referralCode: referralCode.trim() }),
      });
      const data = await res.json();
      if (data.success) router.push('/onboarding/passport');
      else Alert.alert('Error', data.error || 'Failed to save');
    } catch { Alert.alert('Error', 'Connection failed'); }
    finally { setIsPending(false); }
  };

  return (
    <View style={s.container}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':'height'}>
        {/* Header */}
        <View style={s.headerRow}>
          <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
            <Ionicons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={s.headerTitle}>Your name</Text>
        </View>

        <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
          <View style={s.centerArea}>
            <Text style={s.subtitle}>Enter your name as it appears on your ID</Text>

            <View style={s.inputGroup}>
              <Text style={s.label}>FIRST NAME</Text>
              <TextInput style={s.input} placeholder="First name" placeholderTextColor={COLORS.textSecondary}
                value={firstName} onChangeText={setFirstName} autoCapitalize="words" autoFocus />
            </View>

            <View style={s.inputGroup}>
              <Text style={s.label}>LAST NAME</Text>
              <TextInput style={s.input} placeholder="Last name" placeholderTextColor={COLORS.textSecondary}
                value={lastName} onChangeText={setLastName} autoCapitalize="words" />
            </View>

            <View style={s.inputGroup}>
              <Text style={s.label}>REFERRAL CODE (OPTIONAL)</Text>
              <TextInput style={s.input} placeholder="Enter code" placeholderTextColor={COLORS.textSecondary}
                value={referralCode} onChangeText={setReferralCode} autoCapitalize="characters" />
            </View>
          </View>
        </ScrollView>

        <View style={s.bottomBar}>
          <TouchableOpacity style={[s.continueBtn, !canContinue && s.continueBtnOff]}
            onPress={handleContinue} disabled={isPending || !canContinue} activeOpacity={0.8}>
            {isPending ? <ActivityIndicator color={COLORS.bg} size="small" /> : (
              <><Text style={s.continueText}>Continue</Text><Ionicons name="arrow-forward" size={20} color={COLORS.bg} /></>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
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
  subtitle: { fontSize: 15, color: COLORS.textSecondary, marginBottom: 40, textAlign: 'center' },
  inputGroup: { width: '100%', marginBottom: 28 },
  label: { fontSize: 11, color: COLORS.textSecondary, letterSpacing: 1.5, marginBottom: 8 },
  input: { fontSize: 18, color: COLORS.text, borderBottomWidth: 1, borderBottomColor: COLORS.textSecondary, paddingBottom: 12, paddingHorizontal: 4 },
  bottomBar: { paddingHorizontal: 24, paddingBottom: Platform.select({ ios: 40, android: 24, default: 24 }) },
  continueBtn: { backgroundColor: COLORS.text, paddingVertical: 16, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  continueBtnOff: { opacity: 0.35 },
  continueText: { fontSize: 16, fontWeight: '600', color: COLORS.bg },
});
