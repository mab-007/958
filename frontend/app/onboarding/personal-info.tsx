// app/onboarding/personal-info.tsx
// Personal Information Screen (Employment, Income Source, Industry)

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCrossmintAuth } from '@crossmint/client-sdk-react-native-ui';

const COLORS = {
  bg: '#0A0A0A',
  card: '#141414',
  border: 'rgba(255,255,255,0.1)',
  text: '#FFFFFF',
  textSecondary: '#888888',
  accent: '#E8D5A3',
  selected: 'rgba(232, 213, 163, 0.15)',
};

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

const EMPLOYMENT_OPTIONS = [
  { value: 'full-time', label: 'Full-time employed' },
  { value: 'part-time', label: 'Part-time employed' },
  { value: 'self-employed', label: 'Self-employed' },
  { value: 'unemployed', label: 'Unemployed' },
  { value: 'retired', label: 'Retired' },
  { value: 'student', label: 'Student' },
];

const SOURCE_OF_FUNDS_OPTIONS = [
  { value: 'employment-income', label: 'Employment income' },
  { value: 'salary-disbursement', label: 'Salary' },
  { value: 'savings', label: 'Savings' },
  { value: 'investments', label: 'Investments' },
  { value: 'business-income', label: 'Business income' },
  { value: 'inheritance', label: 'Inheritance' },
  { value: 'pension', label: 'Pension' },
  { value: 'other', label: 'Other' },
];

const INDUSTRY_OPTIONS = [
  { value: 'finance-insurance', label: 'Finance & Insurance' },
  { value: 'technology', label: 'Technology' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'education', label: 'Education' },
  { value: 'retail', label: 'Retail' },
  { value: 'manufacturing', label: 'Manufacturing' },
  { value: 'real-estate', label: 'Real Estate' },
  { value: 'government', label: 'Government' },
  { value: 'hospitality', label: 'Hospitality' },
  { value: 'transportation', label: 'Transportation' },
  { value: 'other', label: 'Other' },
];

export default function PersonalInfoScreen() {
  const { user } = useCrossmintAuth();
  const [employmentStatus, setEmploymentStatus] = useState('');
  const [sourceOfFunds, setSourceOfFunds] = useState('');
  const [industry, setIndustry] = useState('');
  const [isPending, setIsPending] = useState(false);

  const showEmployed = ['full-time', 'part-time', 'self-employed'].includes(employmentStatus);

  const handleContinue = async () => {
    if (!employmentStatus || !sourceOfFunds) {
      Alert.alert('Error', 'Please complete all required fields');
      return;
    }

    if (showEmployed && !industry) {
      Alert.alert('Error', 'Please select your industry');
      return;
    }

    setIsPending(true);
    try {
      const response = await fetch(`${API_URL}/api/users/due-diligence`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user?.email,
          employmentStatus,
          sourceOfFunds,
          industry: showEmployed ? industry : undefined,
        }),
      });

      const data = await response.json();
      if (data.success) {
        router.push('/onboarding/selfie');
      } else {
        Alert.alert('Error', data.error || 'Failed to save information');
      }
    } catch (error) {
      console.error('Error saving personal info:', error);
      Alert.alert('Error', 'Failed to save information');
    } finally {
      setIsPending(false);
    }
  };

  const renderOptions = (
    options: { value: string; label: string }[],
    selected: string,
    onSelect: (value: string) => void
  ) => (
    <View style={styles.optionsGrid}>
      {options.map((option) => (
        <TouchableOpacity
          key={option.value}
          style={[
            styles.optionButton,
            selected === option.value && styles.optionButtonSelected,
          ]}
          onPress={() => onSelect(option.value)}
        >
          <Text
            style={[
              styles.optionText,
              selected === option.value && styles.optionTextSelected,
            ]}
          >
            {option.label}
          </Text>
          {selected === option.value && (
            <Ionicons name="checkmark-circle" size={18} color={COLORS.accent} />
          )}
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Back Button */}
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>

        {/* Progress */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: '83%' }]} />
          </View>
          <Text style={styles.progressText}>Step 5 of 6</Text>
        </View>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Personal information</Text>
          <Text style={styles.subtitle}>
            This helps us comply with financial regulations
          </Text>
        </View>

        {/* Employment Status */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Employment Status</Text>
          {renderOptions(EMPLOYMENT_OPTIONS, employmentStatus, setEmploymentStatus)}
        </View>

        {/* Source of Funds */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Source of Funds</Text>
          {renderOptions(SOURCE_OF_FUNDS_OPTIONS, sourceOfFunds, setSourceOfFunds)}
        </View>

        {/* Industry (if employed) */}
        {showEmployed && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Industry</Text>
            {renderOptions(INDUSTRY_OPTIONS, industry, setIndustry)}
          </View>
        )}

        {/* Continue Button */}
        <TouchableOpacity
          style={[
            styles.continueButton,
            (!employmentStatus || !sourceOfFunds || (showEmployed && !industry)) &&
              styles.continueButtonDisabled,
          ]}
          onPress={handleContinue}
          disabled={isPending || !employmentStatus || !sourceOfFunds || (showEmployed && !industry)}
          activeOpacity={0.8}
        >
          {isPending ? (
            <ActivityIndicator color={COLORS.bg} size="small" />
          ) : (
            <>
              <Text style={styles.continueText}>Continue</Text>
              <Ionicons name="arrow-forward" size={20} color={COLORS.bg} />
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: Platform.select({ ios: 60, android: 40, default: 40 }),
    paddingBottom: 40,
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  progressContainer: {
    marginBottom: 40,
  },
  progressBar: {
    height: 4,
    backgroundColor: COLORS.card,
    borderRadius: 2,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.accent,
    borderRadius: 2,
  },
  progressText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  header: {
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: '300',
    color: COLORS.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    lineHeight: 24,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
    marginBottom: 12,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  optionButtonSelected: {
    backgroundColor: COLORS.selected,
    borderColor: COLORS.accent,
  },
  optionText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  optionTextSelected: {
    color: COLORS.accent,
  },
  continueButton: {
    backgroundColor: COLORS.text,
    paddingVertical: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
    gap: 8,
  },
  continueButtonDisabled: {
    opacity: 0.5,
  },
  continueText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.bg,
  },
});
