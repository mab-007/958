// app/(tabs)/index.tsx
// 958 Neo Bank - Wallet Tab L0 (Two Card Layout)
// Card 1: Stablecoin Balance (tappable → L1 detail)
// Card 2: Yield Vault (placeholder)

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  ScrollView,
  RefreshControl,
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
  blue: '#60A5FA',
  blueDim: 'rgba(96,165,250,0.12)',
};

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

export default function WalletTab() {
  const { user, logout, status } = useCrossmintAuth();
  const { wallet } = useWallet();

  const [refreshing, setRefreshing] = useState(false);
  const [balance, setBalance] = useState<string | null>(null);
  const [walletSaved, setWalletSaved] = useState(false);

  useEffect(() => {
    if (wallet?.address && user?.email && !walletSaved) {
      saveWallet();
    }
  }, [wallet?.address, user?.email, walletSaved]);

  useEffect(() => {
    if (wallet) fetchBalance();
  }, [wallet]);

  const saveWallet = async () => {
    try {
      const res = await fetch(`${API_URL}/api/wallet/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user?.email, walletAddress: wallet?.address, chain: 'base-sepolia' }),
      });
      const data = await res.json();
      if (data.success) setWalletSaved(true);
    } catch {}
  };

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

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchBalance();
    setRefreshing(false);
  }, [wallet]);

  const handleLogout = async () => {
    try {
      await logout();
      router.replace('/');
    } catch { Alert.alert('Error', 'Failed to logout'); }
  };

  const handleAddMoney = async () => {
    if (!wallet) {
      Alert.alert('Wallet Not Ready', 'Please wait for wallet creation.');
      return;
    }
    try {
      const balances = await (wallet as any).stagingFund(10);
      Alert.alert('Funded!', '10 USDXM added to your wallet.');
      setBalance(null); // trigger refetch
      fetchBalance();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to add funds');
    }
  };

  const truncateAddress = (addr: string) => addr ? `····${addr.slice(-4)}` : '';
  const walletAddress = wallet?.address || '';

  if (status === 'initializing') {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color={COLORS.accent} />
      </View>
    );
  }

  if (status === 'logged-out') {
    router.replace('/');
    return null;
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />}
      >
        {/* Header */}
        <View style={styles.topBar}>
          <Text style={styles.pageTitle}>Banking</Text>
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={22} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Card 1: Stablecoin Balance */}
        <TouchableOpacity
          style={styles.balanceCard}
          activeOpacity={0.85}
          onPress={() => router.push('/wallet-detail')}
        >
          <Text style={styles.cardLabel}>
            Stablecoin Wallet {truncateAddress(walletAddress)}
          </Text>

          <Text style={styles.balanceAmount}>
            ${balance ?? '—'}
          </Text>

          <View style={styles.yieldHint}>
            <Ionicons name="trending-up" size={16} color={COLORS.success} />
            <Text style={styles.yieldHintText}>Earn yield on your stablecoins</Text>
          </View>

          {/* Add Money CTA inside card */}
          <TouchableOpacity style={styles.addMoneyCTA} onPress={handleAddMoney} activeOpacity={0.8}>
            <Ionicons name="add-circle-outline" size={20} color={COLORS.accent} />
            <Text style={styles.addMoneyText}>Add Money</Text>
            <Text style={styles.addMoneySubtext}>Get 10 USDXM testnet tokens</Text>
          </TouchableOpacity>
        </TouchableOpacity>

        {/* Card 2: Yield Vault */}
        <View style={styles.yieldCard}>
          <View style={styles.yieldCardHeader}>
            <Text style={styles.cardLabel}>Yield Vault</Text>
            <View style={styles.comingSoonBadge}>
              <Ionicons name="flash" size={12} color={COLORS.blue} />
              <Text style={styles.comingSoonText}>Coming Soon</Text>
            </View>
          </View>

          <Text style={styles.yieldBalance}>$0</Text>

          <View style={styles.yieldHint}>
            <Ionicons name="trending-up" size={16} color={COLORS.blue} />
            <Text style={[styles.yieldHintText, { color: COLORS.blue }]}>
              Earn up to 5% APY on USDXM
            </Text>
          </View>

          <TouchableOpacity
            style={styles.investButton}
            onPress={() => Alert.alert('Coming Soon', 'Yield Vault is under development. Stake your USDXM and earn up to 5% APY.')}
            activeOpacity={0.8}
          >
            <Text style={styles.investButtonText}>Invest now</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: Platform.select({ ios: 60, android: 40, default: 40 }),
    paddingBottom: 24,
  },
  loadingContainer: { flex: 1, backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center' },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.text,
  },
  logoutBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border,
    justifyContent: 'center', alignItems: 'center',
  },
  // Balance Card
  balanceCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: 16,
  },
  cardLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  balanceAmount: {
    fontSize: 48,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
  },
  yieldHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 20,
  },
  yieldHintText: {
    fontSize: 13,
    color: COLORS.success,
    fontWeight: '500',
  },
  addMoneyCTA: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accentDim,
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  addMoneyText: {
    fontSize: 15,
    color: COLORS.accent,
    fontWeight: '600',
  },
  addMoneySubtext: {
    fontSize: 12,
    color: COLORS.textTertiary,
    marginLeft: 'auto',
  },
  // Yield Card
  yieldCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: 16,
  },
  yieldCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  comingSoonBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.blueDim,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  comingSoonText: {
    fontSize: 11,
    color: COLORS.blue,
    fontWeight: '600',
  },
  yieldBalance: {
    fontSize: 48,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
  },
  investButton: {
    backgroundColor: COLORS.text,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  investButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.bg,
  },
});
