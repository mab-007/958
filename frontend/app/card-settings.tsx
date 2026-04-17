// app/card-settings.tsx
// 958 Neo Bank - Card Settings L2 Screen
// Toggle switches for online/offline/contactless + order physical card

import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Platform, Switch, Alert, ScrollView,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const COLORS = {
  bg: '#0A0A0A', card: '#141414', border: 'rgba(255,255,255,0.08)',
  borderLight: 'rgba(255,255,255,0.12)', text: '#FFFFFF', textSecondary: '#888888',
  textTertiary: '#555555', accent: '#E8D5A3', accentDim: 'rgba(232,213,163,0.15)',
};

export default function CardSettingsScreen() {
  const [onlineSpends, setOnlineSpends] = useState(true);
  const [offlineSpends, setOfflineSpends] = useState(true);
  const [contactless, setContactless] = useState(true);
  const [atmWithdrawal, setAtmWithdrawal] = useState(false);

  const handleOrderPhysical = () => {
    Alert.alert(
      'Order Physical Card',
      'Your 958 physical card will be delivered within 5-7 business days. A $10 fee applies.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Order Now', onPress: () => Alert.alert('Ordered!', 'Your physical card is on its way.') },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Card Settings</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Spending Controls */}
        <Text style={styles.sectionLabel}>SPENDING CONTROLS</Text>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Ionicons name="globe-outline" size={22} color={COLORS.textSecondary} />
            <View style={styles.settingText}>
              <Text style={styles.settingTitle}>Online spends</Text>
              <Text style={styles.settingDesc}>Enable online transactions</Text>
            </View>
          </View>
          <Switch
            value={onlineSpends}
            onValueChange={setOnlineSpends}
            trackColor={{ false: COLORS.textTertiary, true: COLORS.accent }}
            thumbColor={COLORS.text}
          />
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Ionicons name="storefront-outline" size={22} color={COLORS.textSecondary} />
            <View style={styles.settingText}>
              <Text style={styles.settingTitle}>Offline spends</Text>
              <Text style={styles.settingDesc}>POS terminal payments</Text>
            </View>
          </View>
          <Switch
            value={offlineSpends}
            onValueChange={setOfflineSpends}
            trackColor={{ false: COLORS.textTertiary, true: COLORS.accent }}
            thumbColor={COLORS.text}
          />
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Ionicons name="radio-outline" size={22} color={COLORS.textSecondary} />
            <View style={styles.settingText}>
              <Text style={styles.settingTitle}>Contactless payments</Text>
              <Text style={styles.settingDesc}>Tap-to-pay at terminals</Text>
            </View>
          </View>
          <Switch
            value={contactless}
            onValueChange={setContactless}
            trackColor={{ false: COLORS.textTertiary, true: COLORS.accent }}
            thumbColor={COLORS.text}
          />
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Ionicons name="cash-outline" size={22} color={COLORS.textSecondary} />
            <View style={styles.settingText}>
              <Text style={styles.settingTitle}>ATM withdrawal</Text>
              <Text style={styles.settingDesc}>Cash withdrawal at ATMs</Text>
            </View>
          </View>
          <Switch
            value={atmWithdrawal}
            onValueChange={setAtmWithdrawal}
            trackColor={{ false: COLORS.textTertiary, true: COLORS.accent }}
            thumbColor={COLORS.text}
          />
        </View>

        {/* Physical Card */}
        <Text style={[styles.sectionLabel, { marginTop: 32 }]}>PHYSICAL CARD</Text>

        <TouchableOpacity style={styles.orderCard} onPress={handleOrderPhysical} activeOpacity={0.8}>
          <View style={styles.orderCardIcon}>
            <Ionicons name="card" size={28} color={COLORS.accent} />
          </View>
          <View style={styles.orderCardInfo}>
            <Text style={styles.orderCardTitle}>Order Physical Card</Text>
            <Text style={styles.orderCardDesc}>Get a 958 branded Visa card delivered to your door</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textTertiary} />
        </TouchableOpacity>

        {/* Security */}
        <Text style={[styles.sectionLabel, { marginTop: 32 }]}>SECURITY</Text>

        <TouchableOpacity style={styles.menuRow} onPress={() => Alert.alert('PIN', 'Change your card PIN')}>
          <Ionicons name="lock-closed-outline" size={22} color={COLORS.textSecondary} />
          <Text style={styles.menuText}>Change PIN</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textTertiary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuRow} onPress={() => Alert.alert('Limits', 'Manage spending limits')}>
          <Ionicons name="speedometer-outline" size={22} color={COLORS.textSecondary} />
          <Text style={styles.menuText}>Spending limits</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textTertiary} />
        </TouchableOpacity>

        <TouchableOpacity style={[styles.menuRow, { borderBottomWidth: 0 }]} onPress={() => Alert.alert('Terminate', 'Are you sure you want to terminate this card?', [{ text: 'Cancel' }, { text: 'Terminate', style: 'destructive' }])}>
          <Ionicons name="close-circle-outline" size={22} color="#F87171" />
          <Text style={[styles.menuText, { color: '#F87171' }]}>Terminate card</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textTertiary} />
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, paddingTop: Platform.select({ ios: 60, android: 40, default: 40 }) },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 24 },
  backBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'flex-start' },
  headerTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },
  sectionLabel: { fontSize: 12, color: COLORS.textTertiary, letterSpacing: 1.5, marginBottom: 16 },
  settingRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: COLORS.card, borderRadius: 14, padding: 16, marginBottom: 10,
  },
  settingInfo: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 14 },
  settingText: { flex: 1 },
  settingTitle: { fontSize: 15, fontWeight: '500', color: COLORS.text },
  settingDesc: { fontSize: 12, color: COLORS.textTertiary, marginTop: 2 },
  orderCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card,
    borderRadius: 16, padding: 20, gap: 16, borderWidth: 1, borderColor: COLORS.borderLight,
  },
  orderCardIcon: {
    width: 52, height: 52, borderRadius: 14, backgroundColor: COLORS.accentDim,
    justifyContent: 'center', alignItems: 'center',
  },
  orderCardInfo: { flex: 1 },
  orderCardTitle: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  orderCardDesc: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  menuRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 16,
    borderBottomWidth: 1, borderBottomColor: COLORS.border, gap: 14,
  },
  menuText: { flex: 1, fontSize: 15, color: COLORS.text, fontWeight: '500' },
});
