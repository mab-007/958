// app/card-detail.tsx
// 958 Neo Bank - Virtual Card L1 Screen
// Premium 958 Visa Infinite card design + View/Freeze/Settings

import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Platform, Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const C = {
  bg: '#0A0A0A', card: '#141414', border: 'rgba(255,255,255,0.08)',
  borderLight: 'rgba(255,255,255,0.12)', text: '#FFFFFF', sub: '#888888',
  dim: '#555555', accent: '#E8D5A3', silver: '#C0C0C0', silverDim: '#8A8A8A',
  success: '#34C759', frozen: '#636366',
  cardBg: '#111111', cardBorder: 'rgba(255,255,255,0.06)',
};

const card = { number: '4532 8901 2345 4242', expiry: '12/28', cvv: '958', last4: '4242' };

export default function CardDetailScreen() {
  const [showDetails, setShowDetails] = useState(false);
  const [isFrozen, setIsFrozen] = useState(false);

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
    <View style={s.container}>
      <StatusBar style="light" />

      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={C.text} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Virtual Card</Text>
        <View style={{ width: 44 }} />
      </View>

      {/* Card Visual — 958 Visa Infinite */}
      <View style={s.cardWrap}>
        <View style={[s.cardVisual, isFrozen && s.cardFrozen]}>
          {/* Top row: 958 + Chip */}
          <View style={s.cardTopRow}>
            <View style={s.brandWrap}>
              <Text style={s.brandText}>9</Text>
              <Text style={s.brandText}>5</Text>
              <Text style={s.brandText}>8</Text>
            </View>
            <View style={s.chipWrap}>
              <View style={s.chipOuter}>
                <View style={s.chipInner}>
                  <View style={s.chipLine} />
                  <View style={[s.chipLine, { transform: [{ rotate: '90deg' }] }]} />
                </View>
              </View>
            </View>
          </View>

          {/* Diagonal golden light striking through 958 */}
          {/* Outer glow */}
          <View style={s.glowOuter} pointerEvents="none" />
          {/* Mid glow */}
          <View style={s.glowMid} pointerEvents="none" />
          {/* Bright center dot */}
          <View style={s.glowHot} pointerEvents="none" />
          {/* Diagonal beam */}
          <View style={s.beamWrap} pointerEvents="none">
            <LinearGradient
              colors={['transparent', 'rgba(232,213,163,0.05)', 'rgba(255,248,200,0.5)', 'rgba(255,248,200,0.5)', 'rgba(232,213,163,0.05)', 'transparent']}
              locations={[0, 0.2, 0.45, 0.55, 0.8, 1]}
              style={{ flex: 1 }}
            />
          </View>

          {/* Card number (middle area) */}
          {showDetails && (
            <View style={s.cardMiddle}>
              <Text style={s.cardNumber}>{card.number}</Text>
              <View style={s.cardExpCvv}>
                <View>
                  <Text style={s.cardSmallLabel}>VALID THRU</Text>
                  <Text style={s.cardSmallValue}>{card.expiry}</Text>
                </View>
                <View>
                  <Text style={s.cardSmallLabel}>CVV</Text>
                  <Text style={s.cardSmallValue}>{card.cvv}</Text>
                </View>
              </View>
            </View>
          )}

          {/* Bottom row: VISA Infinite */}
          <View style={s.cardBottomRow}>
            <View />
            <View style={s.visaWrap}>
              <Text style={s.visaText}>VISA</Text>
              <Text style={s.infiniteText}>Infinite</Text>
            </View>
          </View>

          {/* Frozen overlay */}
          {isFrozen && (
            <View style={s.frozenOverlay}>
              <Ionicons name="snow" size={44} color="rgba(255,255,255,0.7)" />
              <Text style={s.frozenText}>CARD FROZEN</Text>
            </View>
          )}
        </View>
      </View>

      {/* Action Buttons */}
      <View style={s.actionsRow}>
        <TouchableOpacity style={s.actionBtn} onPress={() => setShowDetails(!showDetails)}>
          <View style={[s.actionCircle, showDetails && s.actionCircleActive]}>
            <Ionicons name={showDetails ? 'eye-off-outline' : 'eye-outline'} size={22} color={showDetails ? C.bg : C.text} />
          </View>
          <Text style={s.actionLabel}>{showDetails ? 'Hide' : 'View card'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.actionBtn} onPress={toggleFreeze}>
          <View style={[s.actionCircle, s.actionCircleLg, isFrozen && s.actionCircleActive]}>
            <Ionicons name="snow" size={26} color={isFrozen ? C.bg : C.text} />
          </View>
          <Text style={s.actionLabel}>{isFrozen ? 'Unfreeze' : 'Freeze'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.actionBtn} onPress={() => router.push('/card-settings')}>
          <View style={s.actionCircle}>
            <Ionicons name="settings-outline" size={22} color={C.text} />
          </View>
          <Text style={s.actionLabel}>Settings</Text>
        </TouchableOpacity>
      </View>

      {/* Info */}
      <View style={s.infoCard}>
        <View style={s.infoRow}>
          <Text style={s.infoLabel}>Card type</Text>
          <Text style={s.infoValue}>Virtual Visa Infinite</Text>
        </View>
        <View style={s.divider} />
        <View style={s.infoRow}>
          <Text style={s.infoLabel}>Status</Text>
          <View style={{flexDirection:'row', alignItems:'center', gap:6}}>
            <View style={[s.dot, isFrozen && {backgroundColor: C.frozen}]} />
            <Text style={[s.infoValue, isFrozen && {color: C.frozen}]}>{isFrozen ? 'Frozen' : 'Active'}</Text>
          </View>
        </View>
        <View style={s.divider} />
        <View style={s.infoRow}>
          <Text style={s.infoLabel}>Network</Text>
          <Text style={s.infoValue}>Base Sepolia</Text>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg, paddingTop: Platform.select({ ios: 60, android: 40, default: 40 }) },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 24 },
  backBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'flex-start' },
  headerTitle: { fontSize: 18, fontWeight: '600', color: C.text },
  // Card
  cardWrap: { alignItems: 'center', paddingHorizontal: 24, marginBottom: 32 },
  cardVisual: {
    width: '100%', aspectRatio: 1.58, borderRadius: 16, backgroundColor: C.cardBg,
    padding: 28, justifyContent: 'space-between',
    borderWidth: 1, borderColor: C.cardBorder,
  },
  cardFrozen: { opacity: 0.45 },
  // Top row
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  brandWrap: { flexDirection: 'row', alignItems: 'center' },
  brandText: { fontSize: 36, fontWeight: '700', color: C.silver, letterSpacing: 2 },
  // Light effect - direct children of cardVisual
  glowOuter: {
    position: 'absolute', left: 18, top: 12, width: 76, height: 76, borderRadius: 38,
    backgroundColor: 'rgba(232,213,163,0.08)', zIndex: 5,
  },
  glowMid: {
    position: 'absolute', left: 35, top: 27, width: 42, height: 42, borderRadius: 21,
    backgroundColor: 'rgba(255,240,180,0.15)', zIndex: 5,
  },
  glowHot: {
    position: 'absolute', left: 50, top: 42, width: 10, height: 10, borderRadius: 5,
    backgroundColor: '#FFFBE8', zIndex: 6,
  },
  beamWrap: {
    position: 'absolute', left: 40, top: -15, width: 6, height: 170,
    transform: [{ rotate: '-35deg' }], zIndex: 5, overflow: 'hidden' as any,
    borderRadius: 3,
  },
  // Chip
  chipWrap: { marginTop: 4 },
  chipOuter: { width: 40, height: 32, borderRadius: 6, backgroundColor: '#D4D4D4', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#B0B0B0' },
  chipInner: { width: 28, height: 20, borderRadius: 3, borderWidth: 1, borderColor: '#A0A0A0', justifyContent: 'center', alignItems: 'center' },
  chipLine: { position: 'absolute', width: '100%', height: 1, backgroundColor: '#A0A0A0' },
  // Middle
  cardMiddle: { paddingVertical: 8 },
  cardNumber: { fontSize: 18, fontWeight: '400', color: C.silver, letterSpacing: 3, fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }), marginBottom: 12 },
  cardExpCvv: { flexDirection: 'row', gap: 32 },
  cardSmallLabel: { fontSize: 8, color: C.silverDim, letterSpacing: 1, marginBottom: 2 },
  cardSmallValue: { fontSize: 14, color: C.silver, fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }) },
  // Bottom row
  cardBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  visaWrap: { alignItems: 'flex-end' },
  visaText: { fontSize: 22, fontWeight: '700', color: C.silver, letterSpacing: 2, fontStyle: 'italic' },
  infiniteText: { fontSize: 11, color: C.silverDim, letterSpacing: 1, marginTop: -2 },
  // Frozen overlay
  frozenOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  frozenText: { fontSize: 14, fontWeight: '700', color: 'rgba(255,255,255,0.7)', letterSpacing: 4, marginTop: 8 },
  // Actions
  actionsRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start', gap: 36, paddingHorizontal: 24, marginBottom: 32 },
  actionBtn: { alignItems: 'center', gap: 8 },
  actionCircle: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.card, borderWidth: 1, borderColor: C.borderLight, justifyContent: 'center', alignItems: 'center' },
  actionCircleLg: { width: 60, height: 60, borderRadius: 30 },
  actionCircleActive: { backgroundColor: C.text, borderColor: C.text },
  actionLabel: { fontSize: 12, color: C.sub },
  // Info
  infoCard: { marginHorizontal: 24, backgroundColor: C.card, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: C.border },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  infoLabel: { fontSize: 14, color: C.sub },
  infoValue: { fontSize: 14, color: C.text, fontWeight: '500' },
  divider: { height: 1, backgroundColor: C.border, marginVertical: 12 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.success },
});
