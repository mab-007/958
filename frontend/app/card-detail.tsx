// app/card-detail.tsx
// 958 Neo Bank - Virtual Card L1 Screen
// Card visual + View Card / Freeze / Settings actions

import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Platform, Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const COLORS = {
  bg: '#0A0A0A', card: '#141414', border: 'rgba(255,255,255,0.08)',
  borderLight: 'rgba(255,255,255,0.12)', text: '#FFFFFF', textSecondary: '#888888',
  textTertiary: '#555555', accent: '#E8D5A3', accentDim: 'rgba(232,213,163,0.15)',
  success: '#4ADE80', frozen: '#6B7280',
};

export default function CardDetailScreen() {
  const [showDetails, setShowDetails] = useState(false);
  const [isFrozen, setIsFrozen] = useState(false);

  // Mock card data
  const card = {
    number: '4532 8901 2345 4242',
    expiry: '12/28',
    cvv: '958',
    last4: '4242',
    brand: 'Visa',
  };

  const toggleFreeze = () => {
    setIsFrozen(!isFrozen);
    if (!isFrozen) {
      Alert.alert('Card Frozen', 'Your virtual card has been frozen. No transactions will be processed.', [
        { text: 'OK' },
        { text: 'Unfreeze', onPress: () => setIsFrozen(false) },
      ]);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Virtual Card</Text>
        <View style={{ width: 44 }} />
      </View>

      {/* Card Visual */}
      <View style={styles.cardContainer}>
        <View style={[styles.cardVisual, isFrozen && styles.cardFrozen]}>
          {/* Brand */}
          <Text style={styles.cardBrand}>958</Text>
          <View style={styles.chipIcon}>
            <Ionicons name="hardware-chip-outline" size={28} color={isFrozen ? COLORS.frozen : COLORS.accent} />
          </View>

          {/* Card Number */}
          <Text style={styles.cardNumber}>
            {showDetails ? card.number : `•••• •••• •••• ${card.last4}`}
          </Text>

          {/* Expiry + CVV row */}
          <View style={styles.cardBottomRow}>
            <View>
              <Text style={styles.cardSmallLabel}>VALID THRU</Text>
              <Text style={styles.cardSmallValue}>{showDetails ? card.expiry : '••/••'}</Text>
            </View>
            <View>
              <Text style={styles.cardSmallLabel}>CVV</Text>
              <Text style={styles.cardSmallValue}>{showDetails ? card.cvv : '•••'}</Text>
            </View>
            <Text style={styles.cardType}>{card.brand}</Text>
          </View>

          {/* Frozen overlay */}
          {isFrozen && (
            <View style={styles.frozenOverlay}>
              <Ionicons name="snow" size={40} color={COLORS.text} />
              <Text style={styles.frozenText}>CARD FROZEN</Text>
            </View>
          )}
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsRow}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => setShowDetails(!showDetails)}>
          <View style={[styles.actionCircle, showDetails && styles.actionCircleActive]}>
            <Ionicons name={showDetails ? 'eye-off-outline' : 'eye-outline'} size={24} color={showDetails ? COLORS.bg : COLORS.text} />
          </View>
          <Text style={styles.actionLabel}>{showDetails ? 'Hide' : 'View card'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn} onPress={toggleFreeze}>
          <View style={[styles.actionCircle, styles.actionCircleLarge, isFrozen && styles.actionCircleActive]}>
            <Ionicons name="snow" size={28} color={isFrozen ? COLORS.bg : COLORS.text} />
          </View>
          <Text style={styles.actionLabel}>{isFrozen ? 'Unfreeze' : 'Freeze'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn} onPress={() => router.push('/card-settings')}>
          <View style={styles.actionCircle}>
            <Ionicons name="settings-outline" size={24} color={COLORS.text} />
          </View>
          <Text style={styles.actionLabel}>Settings</Text>
        </TouchableOpacity>
      </View>

      {/* Info */}
      <View style={styles.infoSection}>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Card type</Text>
          <Text style={styles.infoValue}>Virtual • {card.brand}</Text>
        </View>
        <View style={styles.infoDivider} />
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Status</Text>
          <View style={styles.statusBadge}>
            <View style={[styles.statusDot, isFrozen && { backgroundColor: COLORS.frozen }]} />
            <Text style={[styles.infoValue, isFrozen && { color: COLORS.frozen }]}>
              {isFrozen ? 'Frozen' : 'Active'}
            </Text>
          </View>
        </View>
        <View style={styles.infoDivider} />
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Network</Text>
          <Text style={styles.infoValue}>Base Sepolia</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, paddingTop: Platform.select({ ios: 60, android: 40, default: 40 }) },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 24 },
  backBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'flex-start' },
  headerTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text },
  // Card
  cardContainer: { alignItems: 'center', paddingHorizontal: 24, marginBottom: 32 },
  cardVisual: {
    width: '100%', aspectRatio: 1.6, borderRadius: 20, backgroundColor: '#1A1A2E',
    padding: 24, justifyContent: 'space-between',
    borderWidth: 1, borderColor: COLORS.borderLight,
  },
  cardFrozen: { opacity: 0.5, backgroundColor: '#1a1a1a' },
  cardBrand: { fontSize: 28, fontWeight: '200', color: COLORS.text, letterSpacing: 4, fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }) },
  chipIcon: { position: 'absolute', top: 28, right: 24 },
  cardNumber: { fontSize: 20, fontWeight: '400', color: COLORS.text, letterSpacing: 3, fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }) },
  cardBottomRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  cardSmallLabel: { fontSize: 8, color: COLORS.textTertiary, letterSpacing: 1, marginBottom: 2 },
  cardSmallValue: { fontSize: 14, color: COLORS.text, fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }) },
  cardType: { fontSize: 18, fontWeight: '700', color: COLORS.accent, letterSpacing: 1 },
  frozenOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  frozenText: { fontSize: 16, fontWeight: '700', color: COLORS.text, letterSpacing: 3, marginTop: 8 },
  // Actions
  actionsRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start', gap: 36, paddingHorizontal: 24, marginBottom: 32 },
  actionBtn: { alignItems: 'center', gap: 8 },
  actionCircle: { width: 52, height: 52, borderRadius: 26, backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.borderLight, justifyContent: 'center', alignItems: 'center' },
  actionCircleLarge: { width: 60, height: 60, borderRadius: 30 },
  actionCircleActive: { backgroundColor: COLORS.text, borderColor: COLORS.text },
  actionLabel: { fontSize: 12, color: COLORS.textSecondary },
  // Info
  infoSection: { marginHorizontal: 24, backgroundColor: COLORS.card, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: COLORS.border },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  infoLabel: { fontSize: 14, color: COLORS.textSecondary },
  infoValue: { fontSize: 14, color: COLORS.text, fontWeight: '500' },
  infoDivider: { height: 1, backgroundColor: COLORS.border, marginVertical: 12 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.success },
});
