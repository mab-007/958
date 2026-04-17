// app/(tabs)/index.tsx
// 958 Neo Bank - Wallet Tab
// Real balance from Crossmint, real transactions from local DB
// Refreshes on focus (coming back from add-money)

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
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as SecureStore from 'expo-secure-store';

const COLORS = {
  bg: '#0A0A0A', card: '#141414', border: 'rgba(255,255,255,0.08)',
  borderLight: 'rgba(255,255,255,0.12)', text: '#FFFFFF', textSecondary: '#888888',
  textTertiary: '#555555', accent: '#E8D5A3', accentDim: 'rgba(232,213,163,0.15)',
  success: '#4ADE80', successDim: 'rgba(74,222,128,0.12)',
};

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';
const PHP_RATE = 56.2;

export default function WalletTab() {
  const { user, logout, status } = useCrossmintAuth();
  const { wallet } = useWallet();
  const [refreshing, setRefreshing] = useState(false);
  const [usdBalance, setUsdBalance] = useState<string | null>(null);
  const [walletSaved, setWalletSaved] = useState(false);
  const [cards, setCards] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [toastVisible, setToastVisible] = useState(false);

  // Save wallet on first load
  useEffect(() => {
    if (wallet?.address && user?.email && !walletSaved) saveWallet();
  }, [wallet?.address, user?.email, walletSaved]);

  // Fetch data on mount
  useEffect(() => {
    if (user?.email) { fetchCards(); fetchTransactions(); }
  }, [user?.email]);

  // Fetch balance whenever wallet is available
  useEffect(() => {
    if (wallet?.address) fetchBalance();
  }, [wallet?.address]);

  // Re-fetch on screen focus (coming back from add-money, etc.)
  useFocusEffect(
    useCallback(() => {
      if (wallet?.address) fetchBalance();
      if (user?.email) fetchTransactions();
    }, [wallet?.address, user?.email])
  );

  const saveWallet = async () => {
    try {
      const res = await fetch(`${API_URL}/api/wallet/save`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user?.email, walletAddress: wallet?.address, chain: 'base-sepolia' }),
      });
      const data = await res.json();
      if (data.success) setWalletSaved(true);
    } catch {}
  };

  const fetchBalance = async () => {
    try {
      const res = await fetch(`${API_URL}/api/wallet/balance/${wallet?.address}`);
      const data = await res.json();
      if (data.success && data.balance) {
        const bal = parseFloat(data.balance);
        setUsdBalance(isNaN(bal) ? '0.00' : bal.toFixed(2));
      }
    } catch {}
  };

  const fetchCards = async () => {
    try {
      const res = await fetch(`${API_URL}/api/cards/${encodeURIComponent(user?.email || '')}`);
      const data = await res.json();
      if (data.success) setCards(data.cards);
    } catch {}
  };

  const fetchTransactions = async () => {
    try {
      const res = await fetch(`${API_URL}/api/wallet/tx/${encodeURIComponent(user?.email || '')}`);
      const data = await res.json();
      if (data.success) setTransactions(data.transactions || []);
    } catch {}
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([fetchBalance(), fetchCards(), fetchTransactions()]);
    setRefreshing(false);
  }, [wallet?.address, user?.email]);

  const handleLogout = async () => {
    try {
      await SecureStore.deleteItemAsync('958_user_session');
      await logout();
      router.replace('/');
    } catch { router.replace('/'); }
  };

  const copyWalletAddress = async () => {
    if (wallet?.address) {
      await Clipboard.setStringAsync(wallet.address);
      setToastVisible(true);
      setTimeout(() => setToastVisible(false), 2000);
    }
  };

  const balNum = parseFloat(usdBalance || '0');
  const phpBalance = (balNum * PHP_RATE).toFixed(2);
  const truncAddr = (a: string) => a ? `${a.slice(0, 6)}...${a.slice(-4)}` : '';

  const getTxIcon = (type: string) => {
    switch (type) {
      case 'add_money': return { name: 'arrow-down-circle-outline' as const, color: COLORS.success, bg: COLORS.successDim };
      case 'transfer_out': return { name: 'arrow-up-circle-outline' as const, color: COLORS.accent, bg: COLORS.accentDim };
      default: return { name: 'swap-horizontal-outline' as const, color: COLORS.textSecondary, bg: COLORS.card };
    }
  };

  const formatDate = (d: string) => {
    const diff = Date.now() - new Date(d).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  };

  if (status === 'initializing') return <View style={styles.center}><StatusBar style="light" /><ActivityIndicator size="large" color={COLORS.accent} /></View>;
  if (status === 'logged-out') { router.replace('/'); return null; }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      {toastVisible && (
        <View style={styles.toast}>
          <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
          <Text style={styles.toastText}>Address copied to clipboard</Text>
        </View>
      )}
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />}>
        
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Cash Details</Text>
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Balance Card */}
        <View style={styles.balanceCard}>
          <View style={styles.dualBalanceRow}>
            <View style={styles.balanceCol}>
              <Text style={styles.balLabel}>USD Balance</Text>
              <Text style={styles.balAmount} numberOfLines={1} adjustsFontSizeToFit>${usdBalance ?? '—'}</Text>
            </View>
            <View style={styles.balDivider} />
            <View style={styles.balanceCol}>
              <Text style={styles.balLabel}>PHP Balance</Text>
              <Text style={styles.balAmount} numberOfLines={1} adjustsFontSizeToFit>&#8369;{usdBalance ? phpBalance : '—'}</Text>
            </View>
          </View>

          {/* Conditional: yield hint when 0, interest when > 0 */}
          {balNum > 0 ? (
            <View style={styles.interestPill}>
              <Text style={styles.interestText}>+ $12.45 Interest this month</Text>
            </View>
          ) : (
            <View style={styles.yieldPill}>
              <Ionicons name="trending-up" size={14} color={COLORS.accent} />
              <Text style={styles.yieldText}>Earn yield up to 5% APY</Text>
            </View>
          )}

          <View style={styles.ctaRow}>
            <TouchableOpacity style={styles.addMoneyBtn} onPress={() => router.push('/add-money')} activeOpacity={0.8}>
              <Ionicons name="add" size={18} color={COLORS.bg} />
              <Text style={styles.addMoneyBtnText}>Add money</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.exchangeBtn} onPress={() => Alert.alert('Coming Soon', 'Exchange feature under development.')} activeOpacity={0.8}>
              <Ionicons name="swap-horizontal" size={18} color={COLORS.text} />
              <Text style={styles.exchangeBtnText}>Exchange</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Details */}
        <Text style={styles.sectionLabel}>DETAILS</Text>
        <TouchableOpacity style={styles.detailRow} onPress={copyWalletAddress} activeOpacity={0.7}>
          <View style={styles.detailIconWrap}><Ionicons name="wallet-outline" size={20} color={COLORS.textSecondary} /></View>
          <View style={styles.detailInfo}>
            <Text style={styles.detailTitle}>Wallet Address</Text>
            <Text style={styles.detailValue}>{truncAddr(wallet?.address || '')}</Text>
          </View>
          <Ionicons name="copy-outline" size={18} color={COLORS.textTertiary} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.detailRow} onPress={() => router.push('/card-detail')} activeOpacity={0.7}>
          <View style={styles.detailIconWrap}><Ionicons name="card-outline" size={20} color={COLORS.textSecondary} /></View>
          <View style={styles.detailInfo}>
            <Text style={styles.detailTitle}>Card</Text>
            <Text style={styles.detailValue}>xx {cards.length > 0 ? cards[0].last4 : '4242'}</Text>
          </View>
          <View style={styles.orderCardBadge}><Text style={styles.orderCardText}>ORDER PHYSICAL CARD</Text></View>
        </TouchableOpacity>

        {/* Transactions */}
        <Text style={[styles.sectionLabel, { marginTop: 28 }]}>Recent transactions</Text>
        {transactions.length === 0 ? (
          <View style={styles.emptyTx}>
            <Ionicons name="receipt-outline" size={40} color={COLORS.textTertiary} />
            <Text style={styles.emptyTxText}>No transactions yet</Text>
            <Text style={styles.emptyTxSub}>Add money or make a transfer to get started</Text>
          </View>
        ) : transactions.map((tx: any) => {
          const icon = getTxIcon(tx.type);
          return (
            <View key={tx._id} style={styles.txRow}>
              <View style={[styles.txIcon, { backgroundColor: icon.bg }]}>
                <Ionicons name={icon.name} size={20} color={icon.color} />
              </View>
              <View style={styles.txInfo}>
                <Text style={styles.txLabel}>{tx.description}</Text>
                <Text style={styles.txDate}>{formatDate(tx.createdAt)}</Text>
              </View>
              <Text style={[styles.txAmount, tx.type === 'add_money' && { color: COLORS.success }]}>
                {tx.type === 'add_money' ? '+' : '-'}${tx.amount.toFixed(2)}
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center' },
  scroll: { flexGrow: 1, paddingHorizontal: 20, paddingTop: Platform.select({ ios: 60, android: 40, default: 40 }), paddingBottom: 24 },
  toast: { position: 'absolute', top: Platform.select({ ios: 100, default: 80 }), left: 40, right: 40, backgroundColor: '#1E1E1E', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, zIndex: 999, borderWidth: 1, borderColor: COLORS.borderLight },
  toastText: { fontSize: 14, color: COLORS.text, fontWeight: '500' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  headerTitle: { fontSize: 26, fontWeight: '700', color: COLORS.text },
  logoutBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, justifyContent: 'center', alignItems: 'center' },
  balanceCard: { backgroundColor: COLORS.card, borderRadius: 20, padding: 24, borderWidth: 1, borderColor: COLORS.borderLight, marginBottom: 28 },
  dualBalanceRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  balanceCol: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  balLabel: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 6 },
  balAmount: { fontSize: 24, fontWeight: '700', color: COLORS.text, fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }) },
  balDivider: { width: 1, height: 50, backgroundColor: COLORS.borderLight, marginHorizontal: 2 },
  interestPill: { backgroundColor: COLORS.successDim, alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginBottom: 20 },
  interestText: { fontSize: 13, color: COLORS.success, fontWeight: '600' },
  yieldPill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: 6, backgroundColor: COLORS.accentDim, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginBottom: 20 },
  yieldText: { fontSize: 13, color: COLORS.accent, fontWeight: '600' },
  ctaRow: { flexDirection: 'row', gap: 12 },
  addMoneyBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: COLORS.text, paddingVertical: 14, borderRadius: 28 },
  addMoneyBtnText: { fontSize: 15, fontWeight: '700', color: COLORS.bg },
  exchangeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderColor: COLORS.borderLight, paddingVertical: 14, borderRadius: 28 },
  exchangeBtnText: { fontSize: 15, fontWeight: '500', color: COLORS.text },
  sectionLabel: { fontSize: 12, color: COLORS.textTertiary, letterSpacing: 1.5, marginBottom: 16 },
  detailRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, borderRadius: 14, padding: 16, marginBottom: 10, gap: 14 },
  detailIconWrap: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: COLORS.border, justifyContent: 'center', alignItems: 'center' },
  detailInfo: { flex: 1 },
  detailTitle: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 2 },
  detailValue: { fontSize: 16, fontWeight: '700', color: COLORS.text, fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }) },
  orderCardBadge: { backgroundColor: COLORS.accentDim, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  orderCardText: { fontSize: 9, color: COLORS.accent, fontWeight: '700', letterSpacing: 0.5 },
  emptyTx: { alignItems: 'center', paddingVertical: 40 },
  emptyTxText: { fontSize: 16, color: COLORS.textSecondary, marginTop: 12 },
  emptyTxSub: { fontSize: 13, color: COLORS.textTertiary, marginTop: 4 },
  txRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  txIcon: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  txInfo: { flex: 1 },
  txLabel: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  txDate: { fontSize: 12, color: COLORS.textTertiary, marginTop: 2 },
  txAmount: { fontSize: 16, fontWeight: '600', color: COLORS.text },
});
