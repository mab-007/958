// app/auth.tsx
// 958 Neo Bank - Authentication Screen
// Email OTP + Google Sign-in + Biometric for returning users
// No flash: shows loading while checking session, biometric gate for returning users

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
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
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
  success: '#4ADE80',
};

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';
const SESSION_KEY = '958_user_session';

type AuthPhase = 'loading' | 'biometric' | 'biometric_loading' | 'login' | 'otp';

export default function AuthScreen() {
  const { crossmintAuth, createAuthSession, status, user, logout } = useCrossmintAuth();
  const { loginWithOAuth } = useCrossmintAuth();

  const [phase, setPhase] = useState<AuthPhase>('loading');
  const [email, setEmail] = useState('');
  const [emailId, setEmailId] = useState('');
  const [otp, setOtp] = useState('');
  const [isPending, setIsPending] = useState(false);
  const [biometricType, setBiometricType] = useState<string>('Biometric');

  const url = Linking.useURL();

  // Handle OAuth redirect
  useEffect(() => {
    if (url != null) {
      createAuthSession(url);
    }
  }, [url, createAuthSession]);

  // Main session check on mount
  useEffect(() => {
    checkSession();
  }, []);

  // React to Crossmint status changes
  useEffect(() => {
    if (status === 'logged-in' && user && phase === 'loading') {
      // Session restored — check if returning user for biometric
      handleReturningUser();
    } else if (status === 'logged-in' && user && (phase === 'login' || phase === 'otp')) {
      // Just logged in via email/google — save session and proceed
      saveSessionAndProceed();
    } else if (status === 'logged-out' && phase === 'loading') {
      // No session — show login form
      setPhase('login');
    }
  }, [status, user]);

  const checkSession = async () => {
    try {
      const stored = await SecureStore.getItemAsync(SESSION_KEY);
      if (stored && status === 'logged-in' && user) {
        handleReturningUser();
      } else if (status === 'logged-out') {
        setPhase('login');
      }
      // If status is 'initializing', we wait for the useEffect above
    } catch {
      setPhase('login');
    }
  };

  const handleReturningUser = async () => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();

      if (hasHardware && isEnrolled) {
        // Determine biometric type for display
        if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
          setBiometricType('Face ID');
        } else if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
          setBiometricType('Fingerprint');
        } else {
          setBiometricType('Biometric');
        }
        setPhase('biometric');
        // Don't auto-prompt — let the screen render first, then prompt after a delay
        setTimeout(() => {
          triggerBiometric();
        }, 500);
      } else {
        // No biometric available — just proceed
        await navigateToHome();
      }
    } catch {
      await navigateToHome();
    }
  };

  const triggerBiometric = async () => {
    console.log('Triggering biometric auth...');
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock 958',
        disableDeviceFallback: false,
        cancelLabel: 'Switch account',
      });
      console.log('Biometric result:', result);

      if (result.success) {
        setPhase('biometric_loading');
        await navigateToHome();
      } else {
        console.log('Biometric not successful:', result.error);
        // Stay on biometric screen — user can tap again
      }
    } catch (error) {
      console.error('Biometric error:', error);
      // Stay on biometric screen — user can tap retry
    }
  };

  // Keep promptBiometric as alias for the button
  const promptBiometric = triggerBiometric;

  const saveSessionAndProceed = async () => {
    try {
      await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify({
        email: user?.email,
        timestamp: Date.now(),
      }));
    } catch {}
    await navigateToHome();
  };

  const navigateToHome = async () => {
    try {
      const response = await fetch(`${API_URL}/api/users/init`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user?.email }),
      });
      const data = await response.json();

      if (data.user?.onboardingStep === 'completed') {
        router.replace('/(tabs)');
      } else {
        router.replace('/onboarding/phone');
      }
    } catch {
      router.replace('/onboarding/phone');
    }
  };

  const sendOtp = async () => {
    if (!email.trim() || !email.includes('@')) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }
    setIsPending(true);
    try {
      const res = await crossmintAuth?.sendEmailOtp(email);
      if (res == null) throw new Error('Auth client not ready');
      setEmailId(res.emailId);
      setPhase('otp');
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
      if (oneTimeSecret == null) throw new Error('Auth client not ready');
      await createAuthSession(oneTimeSecret);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Invalid OTP. Please try again.';
      Alert.alert('Error', message);
    } finally {
      setIsPending(false);
    }
  };

  const handleGoogleSignIn = () => {
    loginWithOAuth('google');
  };

  const handleLogoutAndLogin = async () => {
    try {
      await SecureStore.deleteItemAsync(SESSION_KEY);
      await logout();
      setPhase('login');
    } catch {
      setPhase('login');
    }
  };

  // ===== RENDER PHASES =====

  // Phase: Loading (no flash — shows spinner while Crossmint initializes)
  if (phase === 'loading' || status === 'initializing') {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar style="light" />
        <Text style={styles.loadingLogo}>958</Text>
        <ActivityIndicator size="large" color={COLORS.accent} />
        <Text style={styles.loadingText}>Checking session...</Text>
      </View>
    );
  }

  // Phase: Biometric loading (after Face ID success, fetching data)
  if (phase === 'biometric_loading') {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar style="light" />
        <Text style={styles.loadingLogo}>958</Text>
        <ActivityIndicator size="large" color={COLORS.accent} />
        <Text style={styles.loadingText}>Loading your wallet...</Text>
      </View>
    );
  }

  // Phase: Biometric gate for returning users
  if (phase === 'biometric') {
    return (
      <View style={styles.biometricContainer}>
        <StatusBar style="light" />
        <Text style={styles.biometricLogo}>958</Text>
        <View style={styles.biometricIconWrap}>
          <Ionicons
            name={biometricType === 'Face ID' ? 'scan-outline' : 'finger-print-outline'}
            size={64}
            color={COLORS.accent}
          />
        </View>
        <Text style={styles.biometricTitle}>Welcome back</Text>
        <Text style={styles.biometricSubtitle}>
          Use {biometricType} to unlock 958
        </Text>

        <TouchableOpacity style={styles.biometricButton} onPress={promptBiometric}>
          <Ionicons
            name={biometricType === 'Face ID' ? 'scan-outline' : 'finger-print-outline'}
            size={20}
            color={COLORS.bg}
          />
          <Text style={styles.biometricButtonText}>Unlock with {biometricType}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.switchAccountBtn} onPress={handleLogoutAndLogin}>
          <Text style={styles.switchAccountText}>Switch account</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Phase: Login (email input) / OTP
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
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.logo}>958</Text>
          <Text style={styles.title}>
            {phase === 'otp' ? 'Enter verification code' : 'Welcome back'}
          </Text>
          <Text style={styles.subtitle}>
            {phase === 'otp'
              ? `We sent a code to ${email}`
              : 'Sign in to access your account'}
          </Text>
        </View>

        <View style={styles.form}>
          {phase === 'login' ? (
            <>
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

              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>or</Text>
                <View style={styles.dividerLine} />
              </View>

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

              <View style={styles.otpActions}>
                <TouchableOpacity onPress={sendOtp} disabled={isPending}>
                  <Text style={styles.linkText}>Resend code</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => { setPhase('login'); setOtp(''); }}>
                  <Text style={styles.linkText}>Change email</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>

        <Text style={styles.footerText}>
          By continuing, you agree to our Terms of Service and Privacy Policy
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: Platform.select({ ios: 60, android: 40, default: 40 }),
    paddingBottom: 40,
  },
  // Loading
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingLogo: {
    fontSize: 48,
    fontWeight: '200',
    color: COLORS.text,
    letterSpacing: 4,
    marginBottom: 32,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
  },
  loadingText: { color: COLORS.textSecondary, marginTop: 16, fontSize: 14 },
  // Biometric
  biometricContainer: {
    flex: 1,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  biometricLogo: {
    fontSize: 48,
    fontWeight: '200',
    color: COLORS.text,
    letterSpacing: 4,
    marginBottom: 48,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
  },
  biometricIconWrap: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(232,213,163,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
  },
  biometricTitle: {
    fontSize: 28,
    fontWeight: '300',
    color: COLORS.text,
    marginBottom: 8,
  },
  biometricSubtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginBottom: 40,
  },
  biometricButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.accent,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 14,
    gap: 10,
    width: '100%',
    marginBottom: 16,
  },
  biometricButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.bg,
  },
  switchAccountBtn: { paddingVertical: 12 },
  switchAccountText: { fontSize: 14, color: COLORS.textSecondary },
  // Login form
  backButton: { width: 44, height: 44, justifyContent: 'center', alignItems: 'flex-start', marginBottom: 24 },
  header: { marginBottom: 40 },
  logo: { fontSize: 32, fontWeight: '300', color: COLORS.text, letterSpacing: 2, marginBottom: 24 },
  title: { fontSize: 28, fontWeight: '300', color: COLORS.text, marginBottom: 8 },
  subtitle: { fontSize: 16, color: COLORS.textSecondary, lineHeight: 24 },
  form: { flex: 1 },
  inputContainer: { marginBottom: 24 },
  inputLabel: { fontSize: 12, color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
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
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
  },
  primaryButton: {
    backgroundColor: COLORS.text,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  primaryButtonText: { fontSize: 16, fontWeight: '600', color: COLORS.bg },
  divider: { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.border },
  dividerText: { color: COLORS.textSecondary, paddingHorizontal: 16, fontSize: 14 },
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
  googleButtonText: { fontSize: 16, color: COLORS.text, marginLeft: 12 },
  otpActions: { flexDirection: 'row', justifyContent: 'space-between' },
  linkText: { color: COLORS.accent, fontSize: 14 },
  footerText: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center', marginTop: 'auto' },
});
