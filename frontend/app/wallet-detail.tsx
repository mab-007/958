// app/wallet-detail.tsx
// 958 Neo Bank - Wallet Detail L1 Page
// Hero balance, wallet address, add money, chain info

import React, { useState, useEffect } from 'react';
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
  successDim: 'rgba(74,222,128,0.12)',
};

export default function WalletDetailScreen() {
  const { user } = useCrossmintAuth();
  const { wallet } = useWallet();

  const [balance, setBalance] = useState<string | null>(null);
  const [isFunding, setIsFunding] = useState(false);
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);

  useEffect(() => {
    if (wallet) fetchBalance();
  }, [wallet]);

  const fetchBalance = async () => {
    try {
      if (wallet && typeof (wallet as any).getBalances === 'function') {
        const bals = await (wallet as any).getBalances();
        const usdxm = bals?.find?.((b: any) => b.token === 'usdxm' || b.symbol === 'USDXM');
        if (usdxm) {
          setBalance(usdxm.balance || usdxm.amount || '0');
          return;
        }
      }
      setBalance('0.00');
    } catch {
      setBalance('0.00');
    }
  };

  const handleFund = async (amount: number) => {
    if (!wallet) return;
    setIsFunding(true);
    setSelectedAmount(amount);
    try {
      await (wallet as any).stagingFund(amount);
      Alert.alert('Success', `${amount} USDXM added to your wallet!`);
      await fetchBalance();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to fund wallet');
    } finally {
      setIsFunding(false);
      setSelectedAmount(null);
    }
  };

  const copyAddress = () => {
    if (wallet?.address) {
      Alert.alert('Wallet Address', wallet.address);
    }
  };

  const truncate = (addr: string) => addr ? `${addr.slice(0, 8)}...${addr.slice(-6)}` : '';

  const fundAmounts = [10, 50, 100, 500];

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header with back */}
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Stablecoin Wallet</Text>
          <View style={{ width: 44 }} />
        </View>

        {/* Hero Balance */}
        <View style={styles.heroSection}>
          <Text style={styles.heroLabel}>TOTAL BALANCE</Text>
          <Text style={styles.heroBalance}>
            ${balance ?? '—'}
          </Text>
          <Text style={styles.heroToken}>USDXM</Text>
        </View>

        {/* Wallet Address Card */}
        <TouchableOpacity style={styles.addressCard} onPress={copyAddress} activeOpacity={0.7}>
          <View style={styles.addressRow}>
            <View style={styles.addressIconWrap}>
              <Ionicons name="wallet-outline" size={20} color={COLORS.accent} />
            </View>
            <View style={styles.addressInfo}>
              <Text style={styles.addressLabel}>Wallet Address</Text>
              <Text style={styles.addressValue}>{truncate(wallet?.address || '')}</Text>
            </View>
            <Ionicons name="copy-outline" size={18} color={COLORS.textSecondary} />
          </View>
        </TouchableOpacity>

        {/* Add Money Section */}
        <View style={styles.addMoneySection}>
          <Text style={styles.sectionTitle}>Add Money</Text>
          <Text style={styles.sectionSubtitle}>Fund with USDXM staging tokens</Text>

          <View style={styles.amountGrid}>
            {fundAmounts.map((amt) => (
              <TouchableOpacity
                key={amt}
                style={[styles.amountBtn, isFunding && selectedAmount === amt && styles.amountBtnActive]}
                onPress={() => handleFund(amt)}
                disabled={isFunding}
                activeOpacity={0.7}
              >
                {isFunding && selectedAmount === amt ? (
                  <ActivityIndicator size="small" color={COLORS.accent} />
                ) : (
                  <Text style={styles.amountBtnText}>${amt}</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Wallet Info */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Chain</Text>
            <Text style={styles.infoValue}>Base Sepolia</Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Type</Text>
            <Text style={styles.infoValue}>Smart Wallet</Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Recovery</Text>
            <Text style={styles.infoValue}>Email</Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Network</Text>
            <View style={styles.statusDot} />
            <Text style={[styles.infoValue, { color: COLORS.success }]}>Active</Text>
          </View>
        </View>
      </ScrollView>
    </View>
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 32,
  },
  backBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'flex-start' },
  headerTitle: { fontSize: 17, fontWeight: '600', color: COLORS.text },
  // Hero
  heroSection: { alignItems: 'center', marginBottom: 32 },
  heroLabel: {
    fontSize: 12,
    color: COLORS.textTertiary,
    letterSpacing: 2,
    marginBottom: 8,
  },
  heroBalance: {
    fontSize: 56,
    fontWeight: '700',
    color: COLORS.text,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
  },
  heroToken: {
    fontSize: 14,
    color: COLORS.accent,
    letterSpacing: 2,
    marginTop: 4,
    fontWeight: '500',
  },
  // Address
  addressCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 24,
  },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  addressIconWrap: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: COLORS.accentDim,
    justifyContent: 'center', alignItems: 'center',
  },
  addressInfo: { flex: 1 },
  addressLabel: { fontSize: 12, color: COLORS.textTertiary, marginBottom: 2 },
  addressValue: {
    fontSize: 14, color: COLORS.text,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
  },
  // Add Money
  addMoneySection: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: 24,
  },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text, marginBottom: 4 },
  sectionSubtitle: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 20 },
  amountGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  amountBtn: {
    flex: 1,
    minWidth: '45%',
    paddingVertical: 16,
    borderRadius: 14,
    backgroundColor: COLORS.accentDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountBtnActive: { borderWidth: 1, borderColor: COLORS.accent },
  amountBtnText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.accent,
  },
  // Info
  infoCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  infoLabel: { fontSize: 14, color: COLORS.textSecondary },
  infoValue: { fontSize: 14, color: COLORS.text, fontWeight: '500' },
  infoDivider: { height: 1, backgroundColor: COLORS.border, marginVertical: 12 },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.success, marginRight: 6 },
});
