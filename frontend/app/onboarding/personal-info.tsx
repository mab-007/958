// app/onboarding/personal-info.tsx
// Personal Information Screen — Animated section-by-section reveal
// Employment → Source of Funds → Industry (if employed)

import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator,
  Platform, ScrollView, Alert, Animated,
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

const EMPLOYMENT = [
  { value: 'full-time', label: 'Full-time employed' },
  { value: 'part-time', label: 'Part-time employed' },
  { value: 'self-employed', label: 'Self-employed' },
  { value: 'unemployed', label: 'Unemployed' },
  { value: 'retired', label: 'Retired' },
  { value: 'student', label: 'Student' },
];

const FUNDS = [
  { value: 'salary-disbursement', label: 'Salary' },
  { value: 'savings-personal-funds', label: 'Savings' },
  { value: 'investment-returns', label: 'Investments' },
  { value: 'business-dividends-profits', label: 'Business income' },
  { value: 'inheritance-distribution', label: 'Inheritance' },
  { value: 'government-benefits', label: 'Pension / Benefits' },
];

const INDUSTRY = [
  { value: 'finance-insurance', label: 'Finance & Insurance' },
  { value: 'technology', label: 'Technology' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'education', label: 'Education' },
  { value: 'retail', label: 'Retail' },
  { value: 'manufacturing', label: 'Manufacturing' },
  { value: 'real-estate', label: 'Real Estate' },
  { value: 'government', label: 'Government' },
  { value: 'hospitality', label: 'Hospitality' },
  { value: 'other', label: 'Other' },
];

function AnimatedSection({ visible, children }: { visible: boolean; children: React.ReactNode }) {
  const slide = useRef(new Animated.Value(80)).current;
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slide, { toValue: 0, tension: 50, friction: 10, useNativeDriver: true }),
        Animated.timing(fade, { toValue: 1, duration: 350, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);
  if (!visible) return null;
  return (
    <Animated.View style={{ transform: [{ translateX: slide }], opacity: fade }}>
      {children}
    </Animated.View>
  );
}

export default function PersonalInfoScreen() {
  const { user } = useCrossmintAuth();
  const [employment, setEmployment] = useState('');
  const [funds, setFunds] = useState('');
  const [industry, setIndustry] = useState('');
  const [isPending, setIsPending] = useState(false);

  const isEmployed = ['full-time', 'part-time', 'self-employed'].includes(employment);
  const showFunds = !!employment;
  const showIndustry = isEmployed && !!funds;
  const isComplete = !!employment && !!funds && (!isEmployed || !!industry);

  const handleContinue = async () => {
    if (!isComplete) return;
    setIsPending(true);
    try {
      const res = await fetch(`${API_URL}/api/users/due-diligence`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user?.email, employmentStatus: employment,
          sourceOfFunds: funds, industry: isEmployed ? industry : undefined,
        }),
      });
      const data = await res.json();
      if (data.success) router.push('/onboarding/selfie');
      else Alert.alert('Error', data.error || 'Failed to save');
    } catch { Alert.alert('Error', 'Failed to save information'); }
    finally { setIsPending(false); }
  };

  const renderChips = (opts: {value:string;label:string}[], selected: string, onSelect: (v:string)=>void) => (
    <View style={st.chipGrid}>
      {opts.map(o => (
        <TouchableOpacity key={o.value} style={[st.chip, selected===o.value && st.chipSelected]} onPress={() => onSelect(o.value)}>
          <Text style={[st.chipText, selected===o.value && st.chipTextSelected]}>{o.label}</Text>
          {selected===o.value && <Ionicons name="checkmark-circle" size={16} color={COLORS.accent} />}
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <View style={st.container}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={st.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={st.headerRow}>
          <TouchableOpacity style={st.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={st.title}>Personal information</Text>
        </View>

        <Text style={st.subtitle}>This helps us comply with financial regulations</Text>

        {/* Section 1: Employment */}
        <View style={st.section}>
          <Text style={st.sectionTitle}>Employment Status</Text>
          {renderChips(EMPLOYMENT, employment, setEmployment)}
        </View>

        {/* Section 2: Source of Funds (slides in after employment selected) */}
        <AnimatedSection visible={showFunds}>
          <View style={st.section}>
            <Text style={st.sectionTitle}>Source of Funds</Text>
            {renderChips(FUNDS, funds, setFunds)}
          </View>
        </AnimatedSection>

        {/* Section 3: Industry (slides in if employed + funds selected) */}
        <AnimatedSection visible={showIndustry}>
          <View style={st.section}>
            <Text style={st.sectionTitle}>Industry</Text>
            {renderChips(INDUSTRY, industry, setIndustry)}
          </View>
        </AnimatedSection>

        {/* Continue */}
        <TouchableOpacity
          style={[st.continueBtn, !isComplete && st.continueBtnDisabled]}
          onPress={handleContinue} disabled={isPending || !isComplete} activeOpacity={0.8}
        >
          {isPending ? <ActivityIndicator color={COLORS.bg} size="small" /> : (
            <><Text style={st.continueText}>Continue</Text><Ionicons name="arrow-forward" size={20} color={COLORS.bg} /></>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingTop: Platform.select({ ios: 60, android: 40, default: 40 }), paddingBottom: 40 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
  backBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'flex-start' },
  title: { fontSize: 22, fontWeight: '600', color: COLORS.text },
  subtitle: { fontSize: 15, color: COLORS.textSecondary, marginBottom: 32, lineHeight: 22 },
  section: { marginBottom: 28 },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 14, letterSpacing: 0.3 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  chipSelected: { backgroundColor: COLORS.selected, borderColor: COLORS.accent },
  chipText: { fontSize: 14, color: COLORS.textSecondary },
  chipTextSelected: { color: COLORS.accent, fontWeight: '500' },
  continueBtn: { backgroundColor: COLORS.text, paddingVertical: 16, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 24, gap: 8 },
  continueBtnDisabled: { opacity: 0.35 },
  continueText: { fontSize: 16, fontWeight: '600', color: COLORS.bg },
});
