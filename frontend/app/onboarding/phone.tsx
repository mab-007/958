// app/onboarding/phone.tsx
// Phone number entry — minimalist bottom-line input, center-aligned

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

const COUNTRIES = [
  { code: '+1', flag: '🇺🇸', country: 'United States' },
  { code: '+44', flag: '🇬🇧', country: 'United Kingdom' },
  { code: '+91', flag: '🇮🇳', country: 'India' },
  { code: '+63', flag: '🇵🇭', country: 'Philippines' },
  { code: '+81', flag: '🇯🇵', country: 'Japan' },
  { code: '+65', flag: '🇸🇬', country: 'Singapore' },
  { code: '+971', flag: '🇦🇪', country: 'UAE' },
];

export default function PhoneScreen() {
  const { user } = useCrossmintAuth();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [selectedCountry, setSelectedCountry] = useState(COUNTRIES[0]);
  const [showPicker, setShowPicker] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const canContinue = phoneNumber.length >= 7;

  const handleContinue = async () => {
    if (!canContinue) return;
    setIsPending(true);
    try {
      const res = await fetch(`${API_URL}/api/users/phone`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user?.email, phoneNumber, countryCode: selectedCountry.code }),
      });
      const data = await res.json();
      if (data.success) router.push('/onboarding/legal');
      else Alert.alert('Error', data.error || 'Failed to save');
    } catch { Alert.alert('Error', 'Connection failed'); }
    finally { setIsPending(false); }
  };

  return (
    <View style={s.container}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':'height'}>
        <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
          <View style={s.centerArea}>
            <Text style={s.title}>Enter your phone number</Text>
            <Text style={s.subtitle}>We'll use this to keep your account secure</Text>

            <View style={s.inputRow}>
              <TouchableOpacity style={s.countryBtn} onPress={() => setShowPicker(!showPicker)}>
                <Text style={s.flag}>{selectedCountry.flag}</Text>
                <Text style={s.code}>{selectedCountry.code}</Text>
                <Ionicons name="chevron-down" size={14} color={COLORS.textSecondary} />
              </TouchableOpacity>
              <TextInput style={s.phoneInput} placeholder="Phone number" placeholderTextColor={COLORS.textSecondary}
                value={phoneNumber} onChangeText={setPhoneNumber} keyboardType="phone-pad" autoFocus />
            </View>

            {showPicker && (
              <View style={s.picker}>
                {COUNTRIES.map(c => (
                  <TouchableOpacity key={c.code} style={s.pickerRow}
                    onPress={() => { setSelectedCountry(c); setShowPicker(false); }}>
                    <Text style={s.flag}>{c.flag}</Text>
                    <Text style={s.pickerName}>{c.country}</Text>
                    <Text style={s.pickerCode}>{c.code}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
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
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 32 },
  centerArea: { alignItems: 'center' },
  title: { fontSize: 24, fontWeight: '600', color: COLORS.text, marginBottom: 8, textAlign: 'center' },
  subtitle: { fontSize: 15, color: COLORS.textSecondary, marginBottom: 40, textAlign: 'center' },
  inputRow: { flexDirection: 'row', alignItems: 'center', width: '100%', gap: 12, marginBottom: 16 },
  countryBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderBottomWidth: 1, borderBottomColor: COLORS.textSecondary, paddingBottom: 12, paddingHorizontal: 4 },
  flag: { fontSize: 20 },
  code: { fontSize: 16, color: COLORS.text },
  phoneInput: { flex: 1, fontSize: 18, color: COLORS.text, borderBottomWidth: 1, borderBottomColor: COLORS.textSecondary, paddingBottom: 12, paddingHorizontal: 4 },
  picker: { width: '100%', backgroundColor: COLORS.card, borderRadius: 12, marginBottom: 16, maxHeight: 250, borderWidth: 1, borderColor: COLORS.border },
  pickerRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  pickerName: { flex: 1, fontSize: 14, color: COLORS.text, marginLeft: 12 },
  pickerCode: { fontSize: 14, color: COLORS.textSecondary },
  bottomBar: { paddingHorizontal: 24, paddingBottom: Platform.select({ ios: 40, android: 24, default: 24 }) },
  continueBtn: { backgroundColor: COLORS.text, paddingVertical: 16, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  continueBtnOff: { opacity: 0.35 },
  continueText: { fontSize: 16, fontWeight: '600', color: COLORS.bg },
});
