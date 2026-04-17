// app/add-money.tsx
// 958 Neo Bank - Full Page Add Money Screen
// Numpad → Loading → Success → Redirect to wallet

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  Alert,
  Animated,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useCrossmintAuth, useWallet } from '@crossmint/client-sdk-react-native-ui';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const COLORS = {
  bg: '#0A0A0A',
  card: '#141414',
  border: 'rgba(255,255,255,0.08)',
  borderLight: 'rgba(255,255,255,0.12)',
  text: '#FFFFFF',
  textSecondary: '#888888',
  textTertiary: '#555555',
  accent: '#E8D5A3',
  accentDim: 'rgba(232,213,163,0.15)',
  success: '#4ADE80',
  numPadBg: '#1A1A1A',
};

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

type Phase = 'input' | 'loading' | 'success';

export default function AddMoneyScreen() {
  const { user } = useCrossmintAuth();
  const { wallet } = useWallet();

  const [amount, setAmount] = useState('0');
  const [phase, setPhase] = useState<Phase>('input');

  // Zigzag animation
  const bounce = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(bounce, { toValue: -6, duration: 600, useNativeDriver: true }),
        Animated.timing(bounce, { toValue: 6, duration: 600, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const handleNumPress = (key: string) => {
    if (key === '<') {
      setAmount(amount.length <= 1 ? '0' : amount.slice(0, -1));
    } else if (key === '.') {
      if (!amount.includes('.')) setAmount(amount + '.');
    } else {
      if (amount === '0' && key !== '.') setAmount(key);
      else {
        const parts = amount.split('.');
        if (parts.length === 2 && parts[1].length >= 2) return;
        if (amount.replace('.', '').length >= 6) return;
        setAmount(amount + key);
      }
    }
  };

  const executeAdd = async () => {
    const amt = parseFloat(amount);
    if (amt <= 0 || !wallet) return;
    if (amt > 100) {
      Alert.alert('Limit', 'Maximum $100 per transaction on staging.');
      return;
    }

    setPhase('loading');
    try {
      await (wallet as any).stagingFund(amt);

      // Record transaction in backend
      try {
        await fetch(`${API_URL}/api/wallet/tx`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: user?.email,
            type: 'add_money',
            amount: amt,
            description: `Added $${amt.toFixed(2)}`,
            status: 'completed',
          }),
        });
      } catch {}

      setPhase('success');
      // Redirect to wallet after delight
      setTimeout(() => {
        router.replace('/(tabs)');
      }, 2500);
    } catch (e: any) {
      setPhase('input');
      Alert.alert('Error', e?.message || 'Failed to add funds');
    }
  };

  const numKeys = [['1','2','3'],['4','5','6'],['7','8','9'],['.','0','<']];

  // Loading phase
  if (phase === 'loading') {
    return (
      <View style={styles.fullScreen}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color={COLORS.accent} />
        <Text style={styles.phaseTitle}>Adding funds...</Text>
        <Text style={styles.phaseSub}>Processing ${amount} USD</Text>
      </View>
    );
  }

  // Success / delight phase
  if (phase === 'success') {
    return (
      <View style={styles.fullScreen}>
        <StatusBar style="light" />
        <Ionicons name="checkmark-circle" size={96} color={COLORS.success} />
        <Text style={styles.phaseTitle}>Funded!</Text>
        <Text style={styles.phaseSub}>${amount} USD added to your wallet</Text>
      </View>
    );
  }

  // Input phase
  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Money</Text>
        <View style={{ width: 44 }} />
      </View>

      {/* Amount */}
      <View style={styles.amountSection}>
        <Animated.View style={{ transform: [{ translateY: bounce }] }}>
          <Ionicons name="flash" size={28} color={COLORS.accent} />
        </Animated.View>
        <Text style={styles.amountText}>${amount}</Text>
        <Text style={styles.amountHint}>Max $100 per transaction</Text>
      </View>

      {/* Suggestion chips */}
      <View style={styles.chipRow}>
        {[10, 25, 50, 100].map((v) => (
          <TouchableOpacity key={v} style={styles.chip} onPress={() => setAmount(String(v))} activeOpacity={0.7}>
            <Text style={styles.chipText}>${v}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Numpad */}
      <View style={styles.numPad}>
        {numKeys.map((row, ri) => (
          <View key={ri} style={styles.numRow}>
            {row.map((key) => (
              <TouchableOpacity key={key} style={styles.numKey} onPress={() => handleNumPress(key)} activeOpacity={0.5}>
                {key === '<' ? (
                  <Ionicons name="backspace-outline" size={26} color={COLORS.text} />
                ) : (
                  <Text style={styles.numKeyText}>{key}</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </View>

      {/* Add button */}
      <View style={styles.bottomSection}>
        <TouchableOpacity
          style={[styles.addBtn, parseFloat(amount) <= 0 && styles.addBtnDisabled]}
          onPress={executeAdd}
          disabled={parseFloat(amount) <= 0}
          activeOpacity={0.8}
        >
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, paddingTop: Platform.select({ ios: 60, android: 40, default: 40 }) },
  fullScreen: { flex: 1, backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 },
  phaseTitle: { fontSize: 28, fontWeight: '600', color: COLORS.text, marginTop: 24 },
  phaseSub: { fontSize: 16, color: COLORS.textSecondary, marginTop: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 16 },
  backBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'flex-start' },
  headerTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text },
  amountSection: { alignItems: 'center', paddingVertical: 24, paddingHorizontal: 24, minHeight: 120 },
  amountText: { fontSize: 56, fontWeight: '700', color: COLORS.accent },
  amountHint: { fontSize: 12, color: COLORS.textTertiary, marginTop: 8 },
  chipRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, paddingHorizontal: 24, marginBottom: 8 },
  chip: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 20, backgroundColor: COLORS.numPadBg, borderWidth: 1, borderColor: COLORS.borderLight },
  chipText: { fontSize: 14, fontWeight: '600', color: COLORS.accent },
  numPad: { flex: 1, justifyContent: 'center', paddingHorizontal: 32 },
  numRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 10 },
  numKey: { width: 72, height: 56, borderRadius: 16, backgroundColor: COLORS.numPadBg, justifyContent: 'center', alignItems: 'center' },
  numKeyText: { fontSize: 28, fontWeight: '300', color: COLORS.text },
  bottomSection: { paddingHorizontal: 24, paddingBottom: Platform.select({ ios: 40, android: 24, default: 24 }) },
  addBtn: { backgroundColor: COLORS.accent, paddingVertical: 18, borderRadius: 16, alignItems: 'center' },
  addBtnDisabled: { opacity: 0.4 },
  addBtnText: { fontSize: 18, fontWeight: '700', color: COLORS.bg },
});
