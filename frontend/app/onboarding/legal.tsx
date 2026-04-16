// app/onboarding/legal.tsx
// Terms & Conditions / Privacy Policy Screen

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  ScrollView,
  Linking,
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
  checkGreen: '#4ADE80',
};

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';
const PRIVACY_POLICY_URL = 'https://www.crossmint.com/legal/privacy-policy';

export default function LegalScreen() {
  const { user } = useCrossmintAuth();
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const handleContinue = async () => {
    if (!acceptedPrivacy || !acceptedTerms) {
      Alert.alert('Error', 'Please accept all terms to continue');
      return;
    }

    setIsPending(true);
    try {
      const response = await fetch(`${API_URL}/api/users/legal`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user?.email,
          acceptedPrivacyPolicy: true,
        }),
      });

      const data = await response.json();
      if (data.success) {
        router.push('/onboarding/name');
      } else {
        Alert.alert('Error', data.error || 'Failed to accept terms');
      }
    } catch (error) {
      console.error('Error accepting legal:', error);
      Alert.alert('Error', 'Failed to accept terms');
    } finally {
      setIsPending(false);
    }
  };

  const openPrivacyPolicy = () => {
    Linking.openURL(PRIVACY_POLICY_URL);
  };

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
            <View style={[styles.progressFill, { width: '33%' }]} />
          </View>
          <Text style={styles.progressText}>Step 2 of 6</Text>
        </View>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Terms & Privacy</Text>
          <Text style={styles.subtitle}>
            Please review and accept our terms to continue
          </Text>
        </View>

        {/* Crossmint Logo */}
        <View style={styles.logoContainer}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoText}>Powered by Crossmint</Text>
          </View>
        </View>

        {/* Checkboxes */}
        <View style={styles.checkboxContainer}>
          {/* Privacy Policy */}
          <TouchableOpacity
            style={styles.checkboxRow}
            onPress={() => setAcceptedPrivacy(!acceptedPrivacy)}
            activeOpacity={0.7}
          >
            <View style={[styles.checkbox, acceptedPrivacy && styles.checkboxChecked]}>
              {acceptedPrivacy && (
                <Ionicons name="checkmark" size={16} color={COLORS.bg} />
              )}
            </View>
            <Text style={styles.checkboxText}>
              I consent to my KYC data being processed by Crossmint in accordance with its{' '}
              <Text style={styles.linkText} onPress={openPrivacyPolicy}>
                Privacy Policy
              </Text>
            </Text>
          </TouchableOpacity>

          {/* Terms of Service */}
          <TouchableOpacity
            style={styles.checkboxRow}
            onPress={() => setAcceptedTerms(!acceptedTerms)}
            activeOpacity={0.7}
          >
            <View style={[styles.checkbox, acceptedTerms && styles.checkboxChecked]}>
              {acceptedTerms && (
                <Ionicons name="checkmark" size={16} color={COLORS.bg} />
              )}
            </View>
            <Text style={styles.checkboxText}>
              I agree to 958's Terms of Service and understand that my information will be used to verify my identity
            </Text>
          </TouchableOpacity>
        </View>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <Ionicons name="shield-checkmark-outline" size={24} color={COLORS.accent} />
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>Your data is secure</Text>
            <Text style={styles.infoText}>
              We use bank-level encryption to protect your personal information
            </Text>
          </View>
        </View>

        {/* Continue Button */}
        <TouchableOpacity
          style={[
            styles.continueButton,
            (!acceptedPrivacy || !acceptedTerms) && styles.continueButtonDisabled,
          ]}
          onPress={handleContinue}
          disabled={isPending || !acceptedPrivacy || !acceptedTerms}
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
    marginBottom: 24,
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
  logoContainer: {
    alignItems: 'flex-start',
    marginBottom: 32,
  },
  logoBadge: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  logoText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  checkboxContainer: {
    marginBottom: 32,
    gap: 20,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: COLORS.checkGreen,
    borderColor: COLORS.checkGreen,
  },
  checkboxText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 22,
  },
  linkText: {
    color: COLORS.accent,
    textDecorationLine: 'underline',
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 16,
    marginBottom: 32,
    gap: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
    marginBottom: 4,
  },
  infoText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  continueButton: {
    backgroundColor: COLORS.text,
    paddingVertical: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 'auto',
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
