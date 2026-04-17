// app/(tabs)/transfers.tsx
// 958 Neo Bank - Transfer Screen (Cash App-inspired)
// Uses Crossmint wallet.send() for token transfers

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Linking,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useCrossmintAuth, useWallet } from '@crossmint/client-sdk-react-native-ui';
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
  accentBright: '#F0DFB4',
  success: '#4ADE80',
  error: '#F87171',
  numPadBg: '#1A1A1A',
};

export default function TransfersTab() {
  const { user } = useCrossmintAuth();
  const { wallet } = useWallet();

  const [amount, setAmount] = useState('0');
  const [showPayModal, setShowPayModal] = useState(false);
  const [recipientAddress, setRecipientAddress] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [txResult, setTxResult] = useState<{ hash: string; explorerLink: string } | null>(null);
  const [usdBalance, setUsdBalance] = useState('0');
  const [currency, setCurrency] = useState<'USD'|'PHP'>('USD');
  const [recentRecipients, setRecentRecipients] = useState<{address:string;lastAmount:number}[]>([]);

  // Fetch balance
  const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';
  useEffect(() => {
    if (wallet?.address) fetchBalance();
    if (user?.email) fetchRecipients();
  }, [wallet?.address, user?.email]);
  const fetchBalance = async () => {
    try {
      const r = await fetch(`${API_URL}/api/wallet/balance/${wallet?.address}`);
      const d = await r.json();
      if (d.success && d.balance) { const b = parseFloat(d.balance); setUsdBalance(isNaN(b)?'0':b.toFixed(2)); }
    } catch {}
  };
  const fetchRecipients = async () => {
    try {
      const r = await fetch(`${API_URL}/api/wallet/tx/recipients/${encodeURIComponent(user?.email||'')}`);
      const d = await r.json();
      if (d.success) setRecentRecipients(d.recipients || []);
    } catch {}
  };
  const phpBalance = (parseFloat(usdBalance) * 56.2).toFixed(2);
  const currencySymbol = currency === 'USD' ? '$' : '₱';

  // Number pad input handler
  const handleNumPress = (key: string) => {
    if (key === '<') {
      // Backspace
      if (amount.length <= 1) {
        setAmount('0');
      } else {
        setAmount(amount.slice(0, -1));
      }
    } else if (key === '.') {
      // Decimal point - only allow one
      if (!amount.includes('.')) {
        setAmount(amount + '.');
      }
    } else {
      // Number key
      if (amount === '0' && key !== '.') {
        setAmount(key);
      } else {
        // Limit decimal places to 2
        const parts = amount.split('.');
        if (parts.length === 2 && parts[1].length >= 2) return;
        // Limit total length
        if (amount.replace('.', '').length >= 10) return;
        setAmount(amount + key);
      }
    }
  };

  const handlePay = () => {
    const numAmount = parseFloat(amount);
    if (numAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter an amount greater than 0');
      return;
    }
    if (!wallet) {
      Alert.alert('Wallet Not Ready', 'Please wait for your wallet to be created');
      return;
    }
    setShowPayModal(true);
  };

  const handlePool = () => {
    Alert.alert('Pool', 'Pool feature coming soon. Split payments with friends.');
  };

  const handleRequest = () => {
    Alert.alert('Request', 'Request feature coming soon. Request payments from others.');
  };

  const executeSend = async () => {
    if (!recipientAddress.trim()) {
      Alert.alert('Error', 'Please enter a recipient wallet address');
      return;
    }
    if (!wallet) {
      Alert.alert('Error', 'Wallet not available');
      return;
    }

    setIsSending(true);
    try {
      const result = await wallet.send(recipientAddress.trim(), 'usdxm', amount);
      setTxResult({
        hash: result.hash,
        explorerLink: result.explorerLink,
      });

      // Record transaction in backend
      try {
        await fetch(`${API_URL}/api/wallet/tx`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: user?.email,
            type: 'transfer_out',
            amount: parseFloat(amount),
            description: `Sent $${amount} to ${recipientAddress.trim().slice(0, 8)}...`,
            recipientAddress: recipientAddress.trim(),
            txHash: result.hash,
            status: 'completed',
          }),
        });
      } catch {}

      console.log('Transfer successful:', result.hash);
    } catch (error: any) {
      console.error('Transfer error:', error);
      const message = error?.message || 'Transfer failed. Please check the recipient address and try again.';
      Alert.alert('Transfer Failed', message);
    } finally {
      setIsSending(false);
    }
  };

  const closeModal = () => {
    setShowPayModal(false);
    setRecipientAddress('');
    if (txResult) {
      setAmount('0');
      setTxResult(null);
      // Refresh balance after transfer
      fetchBalance();
      fetchRecipients();
    }
  };

  const openExplorer = () => {
    if (txResult?.explorerLink) {
      Linking.openURL(txResult.explorerLink);
    }
  };

  const numKeys = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['.', '0', '<'],
  ];

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>Transfer</Text>
      </View>

      {/* Amount Display */}
      <View style={styles.amountSection}>
        <Text
          style={[
            styles.amountText,
            amount.length > 6 && styles.amountTextSmall,
            amount.length > 9 && styles.amountTextXSmall,
          ]}
        >
          {currencySymbol}{amount}
        </Text>
      </View>

      {/* Balance chip — tappable to switch currency */}
      <View style={styles.balanceChipRow}>
        <TouchableOpacity style={[styles.balanceChipBase, currency === 'USD' && styles.balanceChipActive]} onPress={() => setCurrency('USD')}>
          <Text style={[styles.balanceChipText, currency === 'USD' && styles.balanceChipActiveText]}>USD  ${usdBalance}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.balanceChipBase, currency === 'PHP' && styles.balanceChipActive]} onPress={() => setCurrency('PHP')}>
          <Text style={[styles.balanceChipText, currency === 'PHP' && styles.balanceChipActiveText]}>PHP  &#8369;{phpBalance}</Text>
        </TouchableOpacity>
      </View>

      {/* Suggestion chips */}
      <View style={styles.chipRow}>
        {[10, 25, 50, 75].map((v) => (
          <TouchableOpacity key={v} style={styles.chip} onPress={() => setAmount(String(v))} activeOpacity={0.7}>
            <Text style={styles.chipText}>${v}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Number Pad */}
      <View style={styles.numPad}>
        {numKeys.map((row, rowIdx) => (
          <View key={rowIdx} style={styles.numRow}>
            {row.map((key) => (
              <TouchableOpacity
                key={key}
                style={styles.numKey}
                onPress={() => handleNumPress(key)}
                activeOpacity={0.5}
              >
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

      {/* Action Buttons */}
      <View style={styles.actions}>
        {/* Pay Button */}
        <TouchableOpacity
          style={[
            styles.payButton,
            parseFloat(amount) <= 0 && styles.payButtonDisabled,
          ]}
          onPress={handlePay}
          disabled={parseFloat(amount) <= 0}
          activeOpacity={0.8}
        >
          <Text style={styles.payButtonText}>Pay</Text>
        </TouchableOpacity>
      </View>

      {/* Pay Modal */}
      <Modal
        visible={showPayModal}
        animationType="slide"
        transparent={true}
        onRequestClose={closeModal}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalContent}>
            {txResult ? (
              // Success State
              <View style={styles.successContainer}>
                <View style={styles.successIcon}>
                  <Ionicons name="checkmark-circle" size={64} color={COLORS.success} />
                </View>
                <Text style={styles.successTitle}>Transfer Sent!</Text>
                <Text style={styles.successAmount}>${amount} USDXM</Text>
                <Text style={styles.successHash} numberOfLines={1}>
                  Tx: {txResult.hash.slice(0, 10)}...{txResult.hash.slice(-6)}
                </Text>

                <TouchableOpacity style={styles.explorerButton} onPress={openExplorer}>
                  <Ionicons name="open-outline" size={16} color={COLORS.accent} />
                  <Text style={styles.explorerButtonText}>View on Explorer</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.doneButton} onPress={closeModal}>
                  <Text style={styles.doneButtonText}>Done</Text>
                </TouchableOpacity>
              </View>
            ) : (
              // Input State
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Send ${amount}</Text>
                  <TouchableOpacity onPress={closeModal} style={styles.closeButton}>
                    <Ionicons name="close" size={24} color={COLORS.textSecondary} />
                  </TouchableOpacity>
                </View>

                <Text style={styles.modalLabel}>RECIPIENT WALLET ADDRESS</Text>
                <TextInput
                  style={styles.addressInput}
                  placeholder="0x... or ENS name"
                  placeholderTextColor={COLORS.textTertiary}
                  value={recipientAddress}
                  onChangeText={setRecipientAddress}
                  autoCapitalize="none"
                  autoCorrect={false}
                  multiline={false}
                />

                {/* Recent Recipients */}
                {recentRecipients.length > 0 && !recipientAddress.trim() && (
                  <View style={styles.recentSection}>
                    <Text style={styles.recentLabel}>RECENT</Text>
                    {recentRecipients.map((r, i) => (
                      <TouchableOpacity key={i} style={styles.recentRow}
                        onPress={() => setRecipientAddress(r.address)} activeOpacity={0.7}>
                        <View style={styles.recentIcon}>
                          <Ionicons name="time-outline" size={16} color={COLORS.textSecondary} />
                        </View>
                        <View style={{flex:1}}>
                          <Text style={styles.recentAddr}>{r.address.slice(0,6)}...{r.address.slice(-4)}</Text>
                          <Text style={styles.recentAmt}>Last sent ${r.lastAmount}</Text>
                        </View>
                        <Ionicons name="arrow-forward" size={16} color={COLORS.textTertiary} />
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                <View style={styles.modalInfo}>
                  <Ionicons name="information-circle-outline" size={16} color={COLORS.textSecondary} />
                  <Text style={styles.modalInfoText}>
                    Sending USDXM on Base Sepolia testnet
                  </Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.confirmButton,
                    (!recipientAddress.trim() || isSending) && styles.confirmButtonDisabled,
                  ]}
                  onPress={executeSend}
                  disabled={!recipientAddress.trim() || isSending}
                  activeOpacity={0.8}
                >
                  {isSending ? (
                    <ActivityIndicator color={COLORS.bg} size="small" />
                  ) : (
                    <Text style={styles.confirmButtonText}>Confirm Transfer</Text>
                  )}
                </TouchableOpacity>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    paddingTop: Platform.select({ ios: 60, android: 40, default: 40 }),
  },
  headerRow: {
    paddingHorizontal: 24,
    marginBottom: 0,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.text,
  },
  // Amount Display
  amountSection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  amountText: {
    fontSize: 64,
    fontWeight: '700',
    color: COLORS.accent,
    letterSpacing: -1,
  },
  amountTextSmall: {
    fontSize: 48,
  },
  amountTextXSmall: {
    fontSize: 36,
  },
  // Balance chip
  balanceChipRow: {
    flexDirection: 'row',
    alignSelf: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 24,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    overflow: 'hidden',
  },
  balanceChipBase: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 24,
  },
  balanceChipActive: {
    backgroundColor: COLORS.text,
  },
  balanceChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  balanceChipActiveText: {
    color: COLORS.bg,
    fontWeight: '600',
  },
  tokenLabel: {
    fontSize: 12,
    color: COLORS.textTertiary,
    letterSpacing: 2,
    marginTop: 4,
  },
  // Number Pad — clean, no key bg, full width
  numPad: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  numRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 4,
  },
  numKey: {
    flex: 1,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  numKeyText: {
    fontSize: 30,
    fontWeight: '400',
    color: COLORS.text,
  },
  // Actions
  actions: {
    paddingHorizontal: 24,
    paddingTop: 4,
    paddingBottom: Platform.select({ ios: 16, android: 16, default: 16 }),
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  secondaryButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: COLORS.text,
  },
  payButton: {
    backgroundColor: COLORS.accent,
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payButtonDisabled: {
    opacity: 0.4,
  },
  payButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.bg,
    letterSpacing: 0.5,
  },
  // Chips
  chipRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, paddingHorizontal: 24, marginBottom: 8 },
  chip: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 20, backgroundColor: COLORS.numPadBg, borderWidth: 1, borderColor: COLORS.borderLight },
  chipText: { fontSize: 14, fontWeight: '600', color: COLORS.accentBright },
  // Modal
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  modalContent: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: Platform.select({ ios: 40, android: 24, default: 24 }),
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderBottomWidth: 0,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '300',
    color: COLORS.text,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalLabel: {
    fontSize: 11,
    color: COLORS.textTertiary,
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  addressInput: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 15,
    color: COLORS.text,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
    marginBottom: 16,
  },
  // Recent recipients
  recentSection: {
    marginBottom: 16,
  },
  recentLabel: {
    fontSize: 11,
    color: COLORS.textTertiary,
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    gap: 12,
  },
  recentIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.06)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  recentAddr: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
  },
  recentAmt: {
    fontSize: 12,
    color: COLORS.textTertiary,
    marginTop: 2,
  },
  modalInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 24,
  },
  modalInfoText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  confirmButton: {
    backgroundColor: COLORS.accent,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmButtonDisabled: {
    opacity: 0.4,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.bg,
  },
  // Success
  successContainer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  successIcon: {
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '300',
    color: COLORS.text,
    marginBottom: 8,
  },
  successAmount: {
    fontSize: 18,
    color: COLORS.accent,
    fontWeight: '500',
    marginBottom: 12,
  },
  successHash: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
    marginBottom: 24,
  },
  explorerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: 16,
  },
  explorerButtonText: {
    fontSize: 14,
    color: COLORS.accent,
    fontWeight: '500',
  },
  doneButton: {
    backgroundColor: COLORS.text,
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 14,
    alignItems: 'center',
  },
  doneButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.bg,
  },
});
