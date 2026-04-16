// app/home.tsx
// 958 Neo Bank - Home / Wallet Screen
// Post-onboarding landing page with Crossmint wallet integration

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
  cardElevated: '#1A1A1A',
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

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

export default function HomeScreen() {
  const { user, logout, status } = useCrossmintAuth();
  const { wallet } = useWallet();

  const [refreshing, setRefreshing] = useState(false);
  const [walletSaved, setWalletSaved] = useState(false);
  const [walletData, setWalletData] = useState<any>(null);

  // Save wallet to backend when it becomes available
  useEffect(() => {
    if (wallet?.address && user?.email && !walletSaved) {
      saveWalletToBackend();
    }
  }, [wallet?.address, user?.email, walletSaved]);

  // Fetch wallet data from backend on mount
  useEffect(() => {
    if (user?.email) {
      fetchWalletFromBackend();
    }
  }, [user?.email]);

  const saveWalletToBackend = async () => {
    try {
      const response = await fetch(`${API_URL}/api/wallet/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user?.email,
          walletAddress: wallet?.address,
          chain: 'base-sepolia',
        }),
      });
      const data = await response.json();
      if (data.success) {
        setWalletSaved(true);
        setWalletData(data.wallet);
        console.log('Wallet saved to backend:', data.wallet.walletAddress);
      }
    } catch (error) {
      console.error('Error saving wallet:', error);
    }
  };

  const fetchWalletFromBackend = async () => {
    try {
      const response = await fetch(`${API_URL}/api/wallet/${encodeURIComponent(user?.email || '')}`);
      const data = await response.json();
      if (data.success) {
        setWalletData(data.wallet);
        setWalletSaved(true);
      }
    } catch (error) {
      console.error('Error fetching wallet:', error);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchWalletFromBackend();
    setRefreshing(false);
  }, [user?.email]);

  const handleLogout = async () => {
    try {
      await logout();
      router.replace('/');
    } catch (error) {
      Alert.alert('Error', 'Failed to logout');
    }
  };

  const truncateAddress = (address: string) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const copyAddress = () => {
    const address = wallet?.address || walletData?.walletAddress;
    if (address) {
      Alert.alert('Wallet Address', address);
    }
  };

  // Show loading while auth initializes
  if (status === 'initializing') {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color={COLORS.accent} />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  // Redirect if not logged in
  if (status === 'logged-out') {
    router.replace('/');
    return null;
  }

  const walletAddress = wallet?.address || walletData?.walletAddress;
  const chain = walletData?.chain || 'base-sepolia';

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.accent}
          />
        }
      >
        {/* Top Bar */}
        <View style={styles.topBar}>
          <View>
            <Text style={styles.greeting}>
              {getGreeting()}
            </Text>
            <Text style={styles.email}>{user?.email}</Text>
          </View>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={22} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Brand */}
        <Text style={styles.brand}>958</Text>

        {/* Wallet Card */}
        <View style={styles.walletCard}>
          <View style={styles.walletCardHeader}>
            <View style={styles.walletBadge}>
              <View style={styles.walletDot} />
              <Text style={styles.walletBadgeText}>Crossmint Wallet</Text>
            </View>
            <View style={styles.chainBadge}>
              <Text style={styles.chainText}>{formatChainName(chain)}</Text>
            </View>
          </View>

          {walletAddress ? (
            <>
              <TouchableOpacity onPress={copyAddress} activeOpacity={0.7}>
                <Text style={styles.walletAddressLabel}>WALLET ADDRESS</Text>
                <View style={styles.addressRow}>
                  <Text style={styles.walletAddress}>
                    {truncateAddress(walletAddress)}
                  </Text>
                  <Ionicons name="copy-outline" size={16} color={COLORS.textSecondary} />
                </View>
              </TouchableOpacity>

              <View style={styles.walletDivider} />

              <View style={styles.walletInfoRow}>
                <View style={styles.walletInfoItem}>
                  <Text style={styles.walletInfoLabel}>CHAIN</Text>
                  <Text style={styles.walletInfoValue}>{formatChainName(chain)}</Text>
                </View>
                <View style={styles.walletInfoItem}>
                  <Text style={styles.walletInfoLabel}>TYPE</Text>
                  <Text style={styles.walletInfoValue}>Smart Wallet</Text>
                </View>
                <View style={styles.walletInfoItem}>
                  <Text style={styles.walletInfoLabel}>RECOVERY</Text>
                  <Text style={styles.walletInfoValue}>Email</Text>
                </View>
              </View>
            </>
          ) : (
            <View style={styles.walletLoading}>
              <ActivityIndicator size="small" color={COLORS.accent} />
              <Text style={styles.walletLoadingText}>
                Creating your wallet...
              </Text>
            </View>
          )}
        </View>

        {/* Status Card */}
        <View style={styles.statusCard}>
          <View style={styles.statusRow}>
            <View style={[styles.statusIcon, !walletAddress && styles.statusIconPending]}>
              <Ionicons
                name={walletAddress ? 'checkmark-circle' : 'time-outline'}
                size={20}
                color={walletAddress ? COLORS.success : COLORS.accent}
              />
            </View>
            <View style={styles.statusContent}>
              <Text style={styles.statusTitle}>
                {walletAddress ? 'Wallet Active' : 'Setting Up Wallet'}
              </Text>
              <Text style={styles.statusDescription}>
                {walletAddress
                  ? 'Your wallet is ready on Base Sepolia testnet'
                  : 'Your wallet is being created automatically...'}
              </Text>
            </View>
          </View>
        </View>

        {/* KYC Status */}
        <View style={styles.statusCard}>
          <View style={styles.statusRow}>
            <View style={styles.statusIcon}>
              <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.success} />
            </View>
            <View style={styles.statusContent}>
              <Text style={styles.statusTitle}>Onboarding Complete</Text>
              <Text style={styles.statusDescription}>
                Identity verification submitted
              </Text>
            </View>
          </View>
        </View>

        {/* Saved confirmation */}
        {walletSaved && walletAddress && (
          <View style={styles.savedBanner}>
            <Ionicons name="cloud-done-outline" size={16} color={COLORS.success} />
            <Text style={styles.savedText}>Wallet synced to your account</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatChainName(chain: string): string {
  switch (chain) {
    case 'base-sepolia':
      return 'Base Sepolia';
    case 'base':
      return 'Base';
    case 'ethereum':
      return 'Ethereum';
    case 'polygon':
      return 'Polygon';
    default:
      return chain;
  }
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
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  greeting: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  email: {
    fontSize: 16,
    color: COLORS.text,
    fontWeight: '500',
  },
  logoutButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  brand: {
    fontSize: 48,
    fontWeight: '200',
    color: COLORS.text,
    letterSpacing: 4,
    marginBottom: 32,
    fontFamily: Platform.select({
      ios: 'Menlo',
      android: 'monospace',
      default: 'monospace',
    }),
  },
  // Wallet Card
  walletCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: 16,
  },
  walletCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  walletBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  walletDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.success,
  },
  walletBadgeText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  chainBadge: {
    backgroundColor: COLORS.accentDim,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  chainText: {
    fontSize: 11,
    color: COLORS.accent,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  walletAddressLabel: {
    fontSize: 11,
    color: COLORS.textTertiary,
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  walletAddress: {
    fontSize: 22,
    fontWeight: '300',
    color: COLORS.text,
    fontFamily: Platform.select({
      ios: 'Menlo',
      android: 'monospace',
      default: 'monospace',
    }),
    letterSpacing: 1,
  },
  walletDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 20,
  },
  walletInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  walletInfoItem: {
    flex: 1,
  },
  walletInfoLabel: {
    fontSize: 10,
    color: COLORS.textTertiary,
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  walletInfoValue: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  walletLoading: {
    alignItems: 'center',
    paddingVertical: 24,
    gap: 12,
  },
  walletLoadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  // Status Cards
  statusCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.successDim,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusIconPending: {
    backgroundColor: COLORS.accentDim,
  },
  statusContent: {
    flex: 1,
  },
  statusTitle: {
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '500',
    marginBottom: 2,
  },
  statusDescription: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  // Saved banner
  savedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    marginTop: 8,
  },
  savedText: {
    fontSize: 13,
    color: COLORS.success,
    fontWeight: '500',
  },
});
