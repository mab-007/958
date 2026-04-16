// app/(tabs)/index.tsx
// 958 Neo Bank - Wallet Tab (Single Page)
// USD + PHP balance, Add Money numpad, Wallet address copy, Card, Transactions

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
  Modal,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useCrossmintAuth, useWallet } from '@crossmint/client-sdk-react-native-ui';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';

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
  numPadBg: '#1A1A1A',
  error: '#F87171',
};

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';
const PHP_RATE = 56.2; // 1 USD ≈ 56.2 PHP

type TxItem = {
  id: string;
  label: string;
  date: string;
  amount: string;
  type: 'credit' | 'debit';
  icon: string;
  iconColor: string;
  iconBg: string;
};

// Demo transactions matching the reference design
const DEMO_TRANSACTIONS: TxItem[] = [
  { id: '1', label: 'Netflix', date: 'Today, 12:45 PM', amount: '-$15.99', type: 'debit', icon: 'film-outline', iconColor: '#E50914', iconBg: 'rgba(229,9,20,0.12)' },
  { id: '2', label: 'Apple TV+', date: 'Yesterday, 10:00 AM', amount: '-$9.99', type: 'debit', icon: 'tv-outline', iconColor: '#888888', iconBg: 'rgba(136,136,136,0.12)' },
  { id: '3', label: 'Spotify', date: 'Yesterday, 8:30 AM', amount: '-$9.99', type: 'debit', icon: 'musical-notes-outline', iconColor: '#1DB954', iconBg: 'rgba(29,185,84,0.12)' },
  { id: '4', label: 'YouTube', date: 'Oct 1, 9:00 AM', amount: '-$13.99', type: 'debit', icon: 'play-circle-outline', iconColor: '#FF0000', iconBg: 'rgba(255,0,0,0.12)' },
  { id: '5', label: 'Salary Deposit', date: 'Sep 30, 12:00 PM', amount: '+$5,000.00', type: 'credit', icon: 'arrow-down-circle-outline', iconColor: '#4ADE80', iconBg: 'rgba(74,222,128,0.12)' },
];

export default function WalletTab() {
  const { user, logout, status } = useCrossmintAuth();
  const { wallet } = useWallet();

  const [refreshing, setRefreshing] = useState(false);
  const [usdBalance, setUsdBalance] = useState('0.00');
  const [walletSaved, setWalletSaved] = useState(false);
  const [cards, setCards] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<TxItem[]>(DEMO_TRANSACTIONS);
  const [toastVisible, setToastVisible] = useState(false);

  // Add Money modal
  const [showAddMoney, setShowAddMoney] = useState(false);
  const [addAmount, setAddAmount] = useState('0');
  const [addPhase, setAddPhase] = useState<'input' | 'loading' | 'success'>('input');

  useEffect(() => {
    if (wallet?.address && user?.email && !walletSaved) saveWallet();
  }, [wallet?.address, user?.email, walletSaved]);

  useEffect(() => {
    if (wallet?.address) fetchBalance();
    if (user?.email) fetchCards();
  }, [wallet?.address, user?.email]);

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
      const res = await fetch(`${API_URL}/api/wallet/balance/${wallet?.address}`);
      const data = await res.json();
      if (data.success && data.balance) {
        const bal = parseFloat(data.balance);
        setUsdBalance(isNaN(bal) ? '0.00' : bal.toFixed(2));
      }
    } catch { }
  };

  const fetchCards = async () => {
    try {
      const res = await fetch(`${API_URL}/api/cards/${encodeURIComponent(user?.email || '')}`);
      const data = await res.json();
      if (data.success) setCards(data.cards);
    } catch {}
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchBalance();
    await fetchCards();
    setRefreshing(false);
  }, [wallet?.address, user?.email]);

  const handleLogout = async () => {
    try { await logout(); router.replace('/'); } catch {}
  };

  const copyWalletAddress = async () => {
    if (wallet?.address) {
      await Clipboard.setStringAsync(wallet.address);
      setToastVisible(true);
      setTimeout(() => setToastVisible(false), 2000);
    }
  };

  // PHP conversion
  const phpBalance = (parseFloat(usdBalance) * PHP_RATE).toFixed(2);

  // === Add Money Numpad ===
  const handleNumPress = (key: string) => {
    if (key === '<') {
      setAddAmount(addAmount.length <= 1 ? '0' : addAmount.slice(0, -1));
    } else if (key === '.') {
      if (!addAmount.includes('.')) setAddAmount(addAmount + '.');
    } else {
      if (addAmount === '0' && key !== '.') setAddAmount(key);
      else {
        const parts = addAmount.split('.');
        if (parts.length === 2 && parts[1].length >= 2) return;
        if (addAmount.replace('.', '').length >= 6) return;
        setAddAmount(addAmount + key);
      }
    }
  };

  const executeAddMoney = async () => {
    const amt = parseFloat(addAmount);
    if (amt <= 0 || !wallet) return;
    if (amt > 100) {
      Alert.alert('Limit', 'Maximum 100 USDXM per transaction on staging.');
      return;
    }
    setAddPhase('loading');
    try {
      await (wallet as any).stagingFund(amt);
      setAddPhase('success');
      // Refresh balance after a short delay to allow blockchain confirmation
      setTimeout(async () => {
        await fetchBalance();
      }, 1500);
      setTimeout(() => {
        setShowAddMoney(false);
        setAddAmount('0');
        setAddPhase('input');
      }, 2500);
    } catch (e: any) {
      setAddPhase('input');
      Alert.alert('Error', e?.message || 'Failed to add funds');
    }
  };

  const truncAddr = (a: string) => a ? `${a.slice(0, 6)}...${a.slice(-4)}` : '';
  const numKeys = [['1','2','3'],['4','5','6'],['7','8','9'],['.','0','<']];

  if (status === 'initializing') {
    return <View style={styles.center}><StatusBar style="light" /><ActivityIndicator size="large" color={COLORS.accent} /></View>;
  }
  if (status === 'logged-out') { router.replace('/'); return null; }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Toast */}
      {toastVisible && (
        <View style={styles.toast}>
          <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
          <Text style={styles.toastText}>Address copied to clipboard</Text>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Cash Details</Text>
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Balance Card */}
        <View style={styles.balanceCard}>
          {/* Dual currency row */}
          <View style={styles.dualBalanceRow}>
            <View style={styles.balanceCol}>
              <Text style={styles.balLabel}>USD Balance</Text>
              <Text style={styles.balAmount}>${usdBalance}</Text>
            </View>
            <View style={styles.balDivider} />
            <View style={styles.balanceCol}>
              <Text style={styles.balLabel}>PHP Balance</Text>
              <Text style={styles.balAmount}>&#8369;{phpBalance}</Text>
            </View>
          </View>

          {/* Interest pill */}
          <View style={styles.interestPill}>
            <Text style={styles.interestText}>+ $12.45 Interest this month</Text>
          </View>

          {/* CTAs */}
          <View style={styles.ctaRow}>
            <TouchableOpacity style={styles.addMoneyBtn} onPress={() => setShowAddMoney(true)} activeOpacity={0.8}>
              <Ionicons name="add" size={18} color={COLORS.bg} />
              <Text style={styles.addMoneyBtnText}>Add money</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.exchangeBtn} onPress={() => Alert.alert('Coming Soon', 'Exchange feature under development.')} activeOpacity={0.8}>
              <Ionicons name="swap-horizontal" size={18} color={COLORS.text} />
              <Text style={styles.exchangeBtnText}>Exchange</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Details Section */}
        <Text style={styles.sectionLabel}>DETAILS</Text>

        {/* Wallet Address - tap to copy */}
        <TouchableOpacity style={styles.detailRow} onPress={copyWalletAddress} activeOpacity={0.7}>
          <View style={styles.detailIconWrap}>
            <Ionicons name="wallet-outline" size={20} color={COLORS.textSecondary} />
          </View>
          <View style={styles.detailInfo}>
            <Text style={styles.detailTitle}>Wallet Address</Text>
            <Text style={styles.detailValue}>{truncAddr(wallet?.address || '')}</Text>
          </View>
          <Ionicons name="copy-outline" size={18} color={COLORS.textTertiary} />
        </TouchableOpacity>

        {/* Virtual Card */}
        <View style={styles.detailRow}>
          <View style={styles.detailIconWrap}>
            <Ionicons name="card-outline" size={20} color={COLORS.textSecondary} />
          </View>
          <View style={styles.detailInfo}>
            <Text style={styles.detailTitle}>Card</Text>
            <Text style={styles.detailValue}>
              xx {cards.length > 0 ? cards[0].last4 : '4242'}
            </Text>
          </View>
          <View style={styles.orderCardBadge}>
            <Text style={styles.orderCardText}>ORDER PHYSICAL CARD</Text>
          </View>
        </View>

        {/* Transactions */}
        <Text style={[styles.sectionLabel, { marginTop: 28 }]}>Recent transactions</Text>

        {transactions.map((tx) => (
          <View key={tx.id} style={styles.txRow}>
            <View style={[styles.txIcon, { backgroundColor: tx.iconBg }]}>
              <Ionicons name={tx.icon as any} size={20} color={tx.iconColor} />
            </View>
            <View style={styles.txInfo}>
              <Text style={styles.txLabel}>{tx.label}</Text>
              <Text style={styles.txDate}>{tx.date}</Text>
            </View>
            <Text style={[styles.txAmount, tx.type === 'credit' && { color: COLORS.success }]}>
              {tx.amount}
            </Text>
          </View>
        ))}
      </ScrollView>

      {/* Add Money Modal */}
      <Modal visible={showAddMoney} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {addPhase === 'success' ? (
              <View style={styles.delightView}>
                <Ionicons name="checkmark-circle" size={80} color={COLORS.success} />
                <Text style={styles.delightTitle}>Funded!</Text>
                <Text style={styles.delightSub}>${addAmount} USD added to your wallet</Text>
              </View>
            ) : addPhase === 'loading' ? (
              <View style={styles.delightView}>
                <ActivityIndicator size="large" color={COLORS.accent} />
                <Text style={styles.loadingTitle}>Adding funds...</Text>
                <Text style={styles.delightSub}>This may take a moment</Text>
              </View>
            ) : (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Add Money</Text>
                  <TouchableOpacity onPress={() => { setShowAddMoney(false); setAddAmount('0'); }} style={styles.closeBtn}>
                    <Ionicons name="close" size={24} color={COLORS.textSecondary} />
                  </TouchableOpacity>
                </View>

                <View style={styles.amountDisplay}>
                  <Text style={styles.amountText}>${addAmount}</Text>
                  <Text style={styles.amountHint}>Max $100 per transaction</Text>
                </View>

                <View style={styles.numPad}>
                  {numKeys.map((row, ri) => (
                    <View key={ri} style={styles.numRow}>
                      {row.map((key) => (
                        <TouchableOpacity key={key} style={styles.numKey} onPress={() => handleNumPress(key)} activeOpacity={0.5}>
                          {key === '<' ? (
                            <Ionicons name="backspace-outline" size={24} color={COLORS.text} />
                          ) : (
                            <Text style={styles.numKeyText}>{key}</Text>
                          )}
                        </TouchableOpacity>
                      ))}
                    </View>
                  ))}
                </View>

                <TouchableOpacity
                  style={[styles.addBtn, parseFloat(addAmount) <= 0 && styles.addBtnDisabled]}
                  onPress={executeAddMoney}
                  disabled={parseFloat(addAmount) <= 0}
                  activeOpacity={0.8}
                >
                  <Text style={styles.addBtnText}>Add</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center' },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: Platform.select({ ios: 60, android: 40, default: 40 }),
    paddingBottom: 24,
  },
  // Toast
  toast: {
    position: 'absolute',
    top: Platform.select({ ios: 100, android: 80, default: 80 }),
    left: 40, right: 40,
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    zIndex: 999,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  toastText: { fontSize: 14, color: COLORS.text, fontWeight: '500' },
  // Header
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  headerTitle: { fontSize: 26, fontWeight: '700', color: COLORS.text },
  logoutBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, justifyContent: 'center', alignItems: 'center' },
  // Balance Card
  balanceCard: { backgroundColor: COLORS.card, borderRadius: 20, padding: 24, borderWidth: 1, borderColor: COLORS.borderLight, marginBottom: 28 },
  dualBalanceRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  balanceCol: { flex: 1, alignItems: 'center' },
  balLabel: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 6 },
  balAmount: { fontSize: 32, fontWeight: '700', color: COLORS.text, fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }) },
  balDivider: { width: 1, height: 50, backgroundColor: COLORS.borderLight, marginHorizontal: 4 },
  interestPill: { backgroundColor: COLORS.successDim, alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginBottom: 20 },
  interestText: { fontSize: 13, color: COLORS.success, fontWeight: '600' },
  ctaRow: { flexDirection: 'row', gap: 12 },
  addMoneyBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: COLORS.text, paddingVertical: 14, borderRadius: 28 },
  addMoneyBtnText: { fontSize: 15, fontWeight: '700', color: COLORS.bg },
  exchangeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderColor: COLORS.borderLight, paddingVertical: 14, borderRadius: 28 },
  exchangeBtnText: { fontSize: 15, fontWeight: '500', color: COLORS.text },
  // Details
  sectionLabel: { fontSize: 12, color: COLORS.textTertiary, letterSpacing: 1.5, marginBottom: 16 },
  detailRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, borderRadius: 14, padding: 16, marginBottom: 10, gap: 14 },
  detailIconWrap: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: COLORS.border, justifyContent: 'center', alignItems: 'center' },
  detailInfo: { flex: 1 },
  detailTitle: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 2 },
  detailValue: { fontSize: 16, fontWeight: '700', color: COLORS.text, fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }) },
  orderCardBadge: { backgroundColor: COLORS.accentDim, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  orderCardText: { fontSize: 9, color: COLORS.accent, fontWeight: '700', letterSpacing: 0.5 },
  // Transactions
  txRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  txIcon: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  txInfo: { flex: 1 },
  txLabel: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  txDate: { fontSize: 12, color: COLORS.textTertiary, marginTop: 2 },
  txAmount: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: COLORS.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: Platform.select({ ios: 40, default: 24 }), borderWidth: 1, borderColor: COLORS.borderLight, borderBottomWidth: 0, minHeight: '70%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  modalTitle: { fontSize: 22, fontWeight: '600', color: COLORS.text },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center' },
  amountDisplay: { alignItems: 'center', paddingVertical: 20 },
  amountText: { fontSize: 52, fontWeight: '700', color: COLORS.accent },
  amountHint: { fontSize: 12, color: COLORS.textTertiary, marginTop: 6 },
  numPad: { flex: 1, justifyContent: 'center', paddingHorizontal: 8, marginBottom: 12 },
  numRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 8 },
  numKey: { width: 68, height: 52, borderRadius: 14, backgroundColor: COLORS.numPadBg, justifyContent: 'center', alignItems: 'center' },
  numKeyText: { fontSize: 26, fontWeight: '300', color: COLORS.text },
  addBtn: { backgroundColor: COLORS.accent, paddingVertical: 16, borderRadius: 16, alignItems: 'center' },
  addBtnDisabled: { opacity: 0.4 },
  addBtnText: { fontSize: 18, fontWeight: '700', color: COLORS.bg },
  // Delight
  delightView: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 60 },
  delightTitle: { fontSize: 28, fontWeight: '600', color: COLORS.text, marginTop: 20 },
  loadingTitle: { fontSize: 22, fontWeight: '300', color: COLORS.text, marginTop: 20 },
  delightSub: { fontSize: 16, color: COLORS.textSecondary, marginTop: 8 },
});
