// app/auth.tsx
// 958 Neo Bank - Authentication Screen
// Email OTP + Google Sign-in with Crossmint

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useCrossmintAuth } from '@crossmint/client-sdk-react-native-ui';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const COLORS = {
  bg: '#0A0A0A',
  card: '#141414',
  border: 'rgba(255,255,255,0.1)',
  text: '#FFFFFF',
  textSecondary: '#888888',
  accent: '#E8D5A3',
  google: '#4285F4',
  error: '#F87171',
};

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

export default function AuthScreen() {
  const { crossmintAuth, createAuthSession, status, user, logout } = useCrossmintAuth();
  const { loginWithOAuth } = useCrossmintAuth();

  const [email, setEmail] = useState('');
  const [emailId, setEmailId] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [hasAttemptedLogin, setHasAttemptedLogin] = useState(false);
  const [showLoggedInState, setShowLoggedInState] = useState(false);

  const url = Linking.useURL();

  // Handle OAuth redirect
  useEffect(() => {
    if (url != null) {
      setHasAttemptedLogin(true);
      createAuthSession(url);
    }
  }, [url, createAuthSession]);

  // Check if user is already logged in when screen loads
  useEffect(() => {
    if (status === 'logged-in' && user && !hasAttemptedLogin) {
      // User was already logged in, show logged in state
      setShowLoggedInState(true);
    } else if (status === 'logged-in' && user && hasAttemptedLogin) {
      // User just logged in, proceed to onboarding
      initUser();
    }
  }, [status, user, hasAttemptedLogin]);

  const initUser = async () => {
    try {
      const response = await fetch(`${API_URL}/api/users/init`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user?.email }),
      });
      const data = await response.json();
      
      // Navigate based on onboarding step
      if (data.user?.onboardingStep === 'completed') {
        router.replace('/(tabs)');
      } else {
        router.replace('/onboarding/phone');
      }
    } catch (error) {
      console.error('Error initializing user:', error);
      router.replace('/onboarding/phone');
    }
  };

  const sendOtp = async () => {
    if (!email.trim() || !email.includes('@')) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }
    setIsPending(true);
    setHasAttemptedLogin(true);
    try {
      const res = await crossmintAuth?.sendEmailOtp(email);
      if (res == null) {
        throw new Error('Auth client not ready');
      }
      setEmailId(res.emailId);
      setOtpSent(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to send OTP';
      Alert.alert('Error', message);
    } finally {
      setIsPending(false);
    }
  };

  const verifyOtp = async () => {
    if (!otp.trim() || otp.length < 4) {
      Alert.alert('Error', 'Please enter the OTP code');
      return;
    }
    setIsPending(true);
    try {
      const oneTimeSecret = await crossmintAuth?.confirmEmailOtp(email, emailId, otp);
      if (oneTimeSecret == null) {
        throw new Error('Auth client not ready');
      }
      await createAuthSession(oneTimeSecret);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Invalid OTP. Please try again.';
      Alert.alert('Error', message);
    } finally {
      setIsPending(false);
    }
  };

  const handleGoogleSignIn = () => {
    setHasAttemptedLogin(true);
    loginWithOAuth('google');
  };

  const resetEmailFlow = () => {
    setOtpSent(false);
    setOtp('');
    setEmailId('');
  };

  if (status === 'initializing') {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color={COLORS.accent} />
        <Text style={styles.loadingText}>Initializing...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Back Button */}
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.logo}>958</Text>
          <Text style={styles.title}>
            {otpSent ? 'Enter verification code' : 'Welcome back'}
          </Text>
          <Text style={styles.subtitle}>
            {otpSent
              ? `We sent a code to ${email}`
              : 'Sign in to access your account'}
          </Text>
        </View>

        {/* Auth Form */}
        <View style={styles.form}>
          {!otpSent ? (
            <>
              {/* Email Input */}
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Email</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your email"
                  placeholderTextColor={COLORS.textSecondary}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              {/* Continue Button */}
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={sendOtp}
                disabled={isPending}
                activeOpacity={0.8}
              >
                {isPending ? (
                  <ActivityIndicator color={COLORS.bg} size="small" />
                ) : (
                  <Text style={styles.primaryButtonText}>Continue</Text>
                )}
              </TouchableOpacity>

              {/* Divider */}
              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>or</Text>
                <View style={styles.dividerLine} />
              </View>

              {/* Google Sign In */}
              <TouchableOpacity
                style={styles.googleButton}
                onPress={handleGoogleSignIn}
                activeOpacity={0.8}
              >
                <Ionicons name="logo-google" size={20} color={COLORS.text} />
                <Text style={styles.googleButtonText}>Continue with Google</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              {/* OTP Input */}
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Verification Code</Text>
                <TextInput
                  style={[styles.input, styles.otpInput]}
                  placeholder="Enter code"
                  placeholderTextColor={COLORS.textSecondary}
                  value={otp}
                  onChangeText={setOtp}
                  keyboardType="number-pad"
                  maxLength={6}
                  autoFocus
                />
              </View>

              {/* Verify Button */}
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={verifyOtp}
                disabled={isPending}
                activeOpacity={0.8}
              >
                {isPending ? (
                  <ActivityIndicator color={COLORS.bg} size="small" />
                ) : (
                  <Text style={styles.primaryButtonText}>Verify</Text>
                )}
              </TouchableOpacity>

              {/* Resend / Change Email */}
              <View style={styles.otpActions}>
                <TouchableOpacity onPress={sendOtp} disabled={isPending}>
                  <Text style={styles.linkText}>Resend code</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={resetEmailFlow}>
                  <Text style={styles.linkText}>Change email</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>

        {/* Footer */}
        <Text style={styles.footerText}>
          By continuing, you agree to our Terms of Service and Privacy Policy
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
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
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: COLORS.textSecondary,
    marginTop: 16,
    fontSize: 14,
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  header: {
    marginBottom: 40,
  },
  logo: {
    fontSize: 32,
    fontWeight: '300',
    color: COLORS.text,
    letterSpacing: 2,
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
  form: {
    flex: 1,
  },
  inputContainer: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  input: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 16,
    color: COLORS.text,
  },
  otpInput: {
    textAlign: 'center',
    fontSize: 24,
    letterSpacing: 8,
    fontFamily: Platform.select({
      ios: 'Menlo',
      android: 'monospace',
      default: 'monospace',
    }),
  },
  primaryButton: {
    backgroundColor: COLORS.text,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.bg,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },
  dividerText: {
    color: COLORS.textSecondary,
    paddingHorizontal: 16,
    fontSize: 14,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  googleButtonText: {
    fontSize: 16,
    color: COLORS.text,
    marginLeft: 12,
  },
  otpActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  linkText: {
    color: COLORS.accent,
    fontSize: 14,
  },
  footerText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 'auto',
  },
});
