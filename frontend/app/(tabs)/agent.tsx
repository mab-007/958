// app/(tabs)/agent.tsx
// 958 Neo Bank - AI Agent Chat Tab
// Claude-powered chat for card management and spending preferences

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
  Modal,
  ScrollView,
  Alert,
  Switch,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useCrossmintAuth } from '@crossmint/client-sdk-react-native-ui';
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
  error: '#F87171',
  userBubble: '#1E1E1E',
  aiBubble: '#1A1714',
};

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

type Message = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: Date;
};

type CardType = {
  _id: string;
  last4: string;
  brand: string;
  nickname: string;
  isActive: boolean;
};

type PrefType = {
  _id: string;
  merchantName: string;
  maxAmount: number;
  period: string;
  isEnabled: boolean;
};

export default function AgentTab() {
  const { user } = useCrossmintAuth();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      text: "Welcome to 958 AI Agent. I can help you manage your payment cards and set spending preferences.\n\nTry saying:\n• \"Allow Netflix up to $999/month\"\n• \"Pre-approve Amazon payments up to $10,000\"\n• \"Show my spending rules\"",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [showCards, setShowCards] = useState(false);
  const [cards, setCards] = useState<CardType[]>([]);
  const [preferences, setPreferences] = useState<PrefType[]>([]);
  const [sessionId] = useState(() => `session_${Date.now()}_${Math.random().toString(36).slice(2)}`);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (user?.email) {
      fetchCards();
      fetchPreferences();
    }
  }, [user?.email]);

  const fetchCards = async () => {
    try {
      const res = await fetch(`${API_URL}/api/cards/${encodeURIComponent(user?.email || '')}`);
      const data = await res.json();
      if (data.success) setCards(data.cards);
    } catch (e) { console.error('Fetch cards error:', e); }
  };

  const fetchPreferences = async () => {
    try {
      const res = await fetch(`${API_URL}/api/cards/preferences/${encodeURIComponent(user?.email || '')}`);
      const data = await res.json();
      if (data.success) setPreferences(data.preferences);
    } catch (e) { console.error('Fetch prefs error:', e); }
  };

  const addMockCard = async () => {
    const last4s = ['4242', '1234', '5678', '9012'];
    const brands = ['Visa', 'Visa', 'Mastercard', 'Visa'];
    const idx = cards.length % 4;
    try {
      const res = await fetch(`${API_URL}/api/cards`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user?.email,
          last4: last4s[idx],
          brand: brands[idx],
          nickname: `My ${brands[idx]} ending ${last4s[idx]}`,
        }),
      });
      const data = await res.json();
      if (data.success) {
        fetchCards();
        Alert.alert('Card Added', `${brands[idx]} ending in ${last4s[idx]} saved successfully.`);
      }
    } catch (e) { Alert.alert('Error', 'Failed to add card'); }
  };

  const deleteCard = async (cardId: string) => {
    try {
      await fetch(`${API_URL}/api/cards/${cardId}`, { method: 'DELETE' });
      fetchCards();
    } catch (e) { Alert.alert('Error', 'Failed to remove card'); }
  };

  const togglePref = async (pref: PrefType) => {
    try {
      await fetch(`${API_URL}/api/cards/preferences/${pref._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isEnabled: !pref.isEnabled }),
      });
      fetchPreferences();
    } catch (e) { Alert.alert('Error', 'Failed to update preference'); }
  };

  const deletePref = async (prefId: string) => {
    try {
      await fetch(`${API_URL}/api/cards/preferences/${prefId}`, { method: 'DELETE' });
      fetchPreferences();
    } catch (e) { Alert.alert('Error', 'Failed to delete preference'); }
  };

  const sendMessage = async () => {
    if (!input.trim() || isSending) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input.trim(),
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    try {
      const res = await fetch(`${API_URL}/api/cards/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: sessionId,
          message: input.trim(),
          user_email: user?.email,
        }),
      });
      const data = await res.json();

      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: data.response || 'Sorry, I could not process that.',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, aiMsg]);

      // Handle structured action from AI
      if (data.action) {
        await handleAIAction(data.action);
      }
    } catch (error) {
      const errMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errMsg]);
    } finally {
      setIsSending(false);
    }
  };

  const handleAIAction = async (action: any) => {
    if (action.action === 'create_preference') {
      try {
        await fetch(`${API_URL}/api/cards/preferences`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: user?.email,
            merchantName: action.merchantName,
            maxAmount: action.maxAmount,
            period: action.period || 'monthly',
            isEnabled: action.isEnabled !== false,
          }),
        });
        fetchPreferences();
      } catch (e) { console.error('Create pref error:', e); }
    }
  };

  const renderMessage = ({ item }: { item: Message }) => (
    <View style={[styles.msgRow, item.role === 'user' && styles.msgRowUser]}>
      {item.role === 'assistant' && (
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>9</Text>
        </View>
      )}
      <View style={[styles.bubble, item.role === 'user' ? styles.userBubble : styles.aiBubble]}>
        <Text style={styles.bubbleText}>{item.text}</Text>
      </View>
    </View>
  );

  const formatAmount = (amount: number) =>
    amount >= 1000 ? `$${(amount / 1000).toFixed(0)}k` : `$${amount}`;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.select({ ios: 90, default: 0 })}
    >
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.cardsMgmtBtn} onPress={() => setShowCards(true)}>
          <Ionicons name="card-outline" size={22} color={COLORS.accent} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>958 Agent</Text>
          <Text style={styles.headerSubtitle}>Powered by Claude</Text>
        </View>
        <View style={{ width: 44 }} />
      </View>

      {/* Chat Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.chatList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        showsVerticalScrollIndicator={false}
      />

      {/* Typing indicator */}
      {isSending && (
        <View style={styles.typingRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>9</Text>
          </View>
          <View style={styles.typingBubble}>
            <ActivityIndicator size="small" color={COLORS.accent} />
            <Text style={styles.typingText}>Thinking...</Text>
          </View>
        </View>
      )}

      {/* Input Bar */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.textInput}
          placeholder="Ask about cards or preferences..."
          placeholderTextColor={COLORS.textTertiary}
          value={input}
          onChangeText={setInput}
          multiline
          maxLength={500}
          onSubmitEditing={sendMessage}
          returnKeyType="send"
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!input.trim() || isSending) && styles.sendBtnDisabled]}
          onPress={sendMessage}
          disabled={!input.trim() || isSending}
        >
          <Ionicons name="arrow-up" size={20} color={COLORS.bg} />
        </TouchableOpacity>
      </View>

      {/* Card Management Modal */}
      <Modal visible={showCards} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Card Management</Text>
              <TouchableOpacity onPress={() => setShowCards(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={styles.modalScroll}>
              {/* Saved Cards */}
              <Text style={styles.sectionLabel}>SAVED CARDS</Text>
              {cards.length === 0 ? (
                <Text style={styles.emptyText}>No cards saved yet</Text>
              ) : (
                cards.map((card) => (
                  <View key={card._id} style={styles.cardRow}>
                    <View style={styles.cardIcon}>
                      <Ionicons name="card" size={20} color={COLORS.accent} />
                    </View>
                    <View style={styles.cardInfo}>
                      <Text style={styles.cardName}>{card.nickname}</Text>
                      <Text style={styles.cardDetails}>{card.brand} •••• {card.last4}</Text>
                    </View>
                    <TouchableOpacity onPress={() => deleteCard(card._id)}>
                      <Ionicons name="trash-outline" size={18} color={COLORS.error} />
                    </TouchableOpacity>
                  </View>
                ))
              )}
              <TouchableOpacity style={styles.addCardBtn} onPress={addMockCard}>
                <Ionicons name="add-circle-outline" size={20} color={COLORS.accent} />
                <Text style={styles.addCardText}>Add Card (Demo)</Text>
              </TouchableOpacity>

              {/* Preferences */}
              <Text style={[styles.sectionLabel, { marginTop: 32 }]}>SPENDING RULES</Text>
              {preferences.length === 0 ? (
                <Text style={styles.emptyText}>No rules set. Ask the AI agent to create one!</Text>
              ) : (
                preferences.map((pref) => (
                  <View key={pref._id} style={styles.prefRow}>
                    <View style={styles.prefInfo}>
                      <Text style={styles.prefMerchant}>{pref.merchantName}</Text>
                      <Text style={styles.prefDetails}>
                        Up to {formatAmount(pref.maxAmount)} / {pref.period}
                      </Text>
                    </View>
                    <Switch
                      value={pref.isEnabled}
                      onValueChange={() => togglePref(pref)}
                      trackColor={{ false: COLORS.textTertiary, true: COLORS.accent }}
                      thumbColor={COLORS.text}
                    />
                    <TouchableOpacity onPress={() => deletePref(pref._id)} style={{ marginLeft: 8 }}>
                      <Ionicons name="close-circle-outline" size={18} color={COLORS.error} />
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.select({ ios: 56, android: 36, default: 36 }),
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  cardsMgmtBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.text,
  },
  headerSubtitle: {
    fontSize: 11,
    color: COLORS.textTertiary,
    marginTop: 2,
  },
  chatList: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  msgRow: {
    flexDirection: 'row',
    marginBottom: 16,
    alignItems: 'flex-end',
  },
  msgRowUser: {
    justifyContent: 'flex-end',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.accentDim,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.accent,
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
  userBubble: {
    backgroundColor: COLORS.userBubble,
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    backgroundColor: COLORS.aiBubble,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderBottomLeftRadius: 4,
  },
  bubbleText: {
    fontSize: 15,
    color: COLORS.text,
    lineHeight: 22,
  },
  typingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.aiBubble,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
  },
  typingText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 8,
  },
  textInput: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    color: COLORS.text,
    maxHeight: 100,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.3,
  },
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
    paddingBottom: Platform.select({ ios: 40, default: 24 }),
    maxHeight: '80%',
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
    fontSize: 22,
    fontWeight: '300',
    color: COLORS.text,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalScroll: {
    flexGrow: 0,
  },
  sectionLabel: {
    fontSize: 11,
    color: COLORS.textTertiary,
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 16,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    gap: 12,
  },
  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.accentDim,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardInfo: {
    flex: 1,
  },
  cardName: {
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '500',
  },
  cardDetails: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  addCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderStyle: 'dashed',
    marginTop: 8,
  },
  addCardText: {
    fontSize: 14,
    color: COLORS.accent,
    fontWeight: '500',
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  prefInfo: {
    flex: 1,
  },
  prefMerchant: {
    fontSize: 15,
    color: COLORS.text,
    fontWeight: '500',
  },
  prefDetails: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
