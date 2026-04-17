// app/(tabs)/agent.tsx
// 958 Neo Bank - AI Agent Chat Tab
// 1-line responses, rich action cards, suggestion chips

import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput, FlatList,
  ActivityIndicator, Platform, KeyboardAvoidingView, Modal, ScrollView,
  Alert, Switch,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useCrossmintAuth } from '@crossmint/client-sdk-react-native-ui';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';

const C = {
  bg: '#0A0A0A', card: '#141414', border: 'rgba(255,255,255,0.08)',
  borderLight: 'rgba(255,255,255,0.12)', text: '#FFFFFF', sub: '#888888',
  dim: '#555555', accent: '#E8D5A3', accentDim: 'rgba(232,213,163,0.15)',
  success: '#4ADE80', successDim: 'rgba(74,222,128,0.12)', error: '#F87171',
  frozen: '#6B7280', userBubble: '#1E1E1E', aiBubble: '#1A1714',
};

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

type Msg = {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  action?: any;
  chips?: string[];
};

export default function AgentTab() {
  const { user, logout } = useCrossmintAuth();
  const [messages, setMessages] = useState<Msg[]>([
    { id: '1', role: 'assistant', text: 'What can I help you with?',
      chips: ['Freeze card', 'Block payment', 'Auto-approve', 'Show rules'] },
  ]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [showCards, setShowCards] = useState(false);
  const [cards, setCards] = useState<any[]>([]);
  const [preferences, setPreferences] = useState<any[]>([]);
  const [cardFrozen, setCardFrozen] = useState(false);
  const [sessionId] = useState(() => `s_${Date.now()}_${Math.random().toString(36).slice(2)}`);
  const flatRef = useRef<FlatList>(null);

  useEffect(() => {
    if (user?.email) { fetchCards(); fetchPreferences(); }
  }, [user?.email]);

  const fetchCards = async () => {
    try { const r = await fetch(`${API_URL}/api/cards/${encodeURIComponent(user?.email||'')}`);
      const d = await r.json(); if (d.success) setCards(d.cards); } catch {}
  };
  const fetchPreferences = async () => {
    try { const r = await fetch(`${API_URL}/api/cards/preferences/${encodeURIComponent(user?.email||'')}`);
      const d = await r.json(); if (d.success) setPreferences(d.preferences); } catch {}
  };
  const addMockCard = async () => {
    const idx = cards.length % 4;
    const l4 = ['4242','1234','5678','9012'][idx];
    const br = ['Visa','Visa','Mastercard','Visa'][idx];
    try { const r = await fetch(`${API_URL}/api/cards`, { method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ email:user?.email, last4:l4, brand:br, nickname:`My ${br} ending ${l4}` }) });
      const d = await r.json(); if (d.success) { fetchCards(); Alert.alert('Card Added',`${br} ••${l4} saved.`); }
    } catch { Alert.alert('Error','Failed to add card'); }
  };
  const deleteCard = async (id:string) => { try { await fetch(`${API_URL}/api/cards/${id}`,{method:'DELETE'}); fetchCards(); } catch {} };
  const togglePref = async (p:any) => {
    try { await fetch(`${API_URL}/api/cards/preferences/${p._id}`,{method:'PUT',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({isEnabled:!p.isEnabled})}); fetchPreferences(); } catch {}
  };
  const deletePref = async (id:string) => { try { await fetch(`${API_URL}/api/cards/preferences/${id}`,{method:'DELETE'}); fetchPreferences(); } catch {} };

  const sendMessage = async (text?: string) => {
    const msg = text || input.trim();
    if (!msg || isSending) return;
    const uMsg: Msg = { id: Date.now().toString(), role: 'user', text: msg };
    setMessages(p => [...p, uMsg]);
    setInput('');
    setIsSending(true);
    try {
      const r = await fetch(`${API_URL}/api/cards/chat`, { method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ session_id: sessionId, message: msg, user_email: user?.email }) });
      const d = await r.json();
      const aiMsg: Msg = { id: (Date.now()+1).toString(), role: 'assistant',
        text: d.response || 'Done.', action: d.action,
        chips: getContextChips(d.action) };
      setMessages(p => [...p, aiMsg]);
      if (d.action) handleAction(d.action);
    } catch {
      setMessages(p => [...p, { id: (Date.now()+1).toString(), role: 'assistant', text: 'Something went wrong.' }]);
    } finally { setIsSending(false); }
  };

  const getContextChips = (action?: any): string[] => {
    if (!action) return ['Freeze card', 'Block payment', 'Auto-approve'];
    if (action.action === 'freeze_card') return ['Unfreeze card', 'Block payment'];
    if (action.action === 'unfreeze_card') return ['Freeze card', 'Auto-approve'];
    if (action.action === 'block_payment') return ['Unblock', 'Freeze card', 'Show rules'];
    return ['Freeze card', 'Block payment', 'Auto-approve'];
  };

  const handleAction = async (action: any) => {
    if (action.action === 'freeze_card') setCardFrozen(true);
    if (action.action === 'unfreeze_card') setCardFrozen(false);
    if (action.action === 'create_preference' && action.merchantName) {
      try { await fetch(`${API_URL}/api/cards/preferences`,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({email:user?.email,merchantName:action.merchantName,maxAmount:action.maxAmount||0,
          period:action.period||'monthly',isEnabled:action.isEnabled!==false})}); fetchPreferences(); } catch {}
    }
  };

  // Render card visual for freeze/unfreeze
  const renderCardVisual = (frozen: boolean) => (
    <View style={[s.chatCard, frozen && s.chatCardFrozen]}>
      <View style={s.chatCardTop}>
        <Text style={s.chatCardBrand}>958</Text>
        <Ionicons name={frozen ? 'snow' : 'shield-checkmark'} size={18} color={frozen ? C.frozen : C.success} />
      </View>
      <Text style={s.chatCardNum}>•••• •••• •••• 4242</Text>
      <Text style={[s.chatCardStatus, frozen && {color: C.frozen}]}>
        {frozen ? 'FROZEN' : 'ACTIVE'}
      </Text>
    </View>
  );

  // Render blocked payment visual
  const renderBlockedPayment = (merchant: string, amount?: number) => (
    <View style={s.blockedCard}>
      <View style={s.blockedIcon}>
        <Ionicons name="close-circle" size={20} color={C.error} />
      </View>
      <View style={{flex:1}}>
        <Text style={s.blockedMerchant}>{merchant}</Text>
        {amount ? <Text style={s.blockedAmount}>${amount}</Text> : null}
      </View>
      <Text style={s.blockedBadge}>Payment blocked</Text>
    </View>
  );

  // Render preference created visual
  const renderPreference = (merchant: string, amount: number, period: string) => (
    <View style={s.prefCard}>
      <Ionicons name="checkmark-circle" size={20} color={C.success} />
      <View style={{flex:1,marginLeft:10}}>
        <Text style={s.prefMerchant}>{merchant}</Text>
        <Text style={s.prefDetails}>Up to ${amount}/{period}</Text>
      </View>
      <Text style={s.prefBadge}>Auto-approved</Text>
    </View>
  );

  const renderMessage = ({ item }: { item: Msg }) => (
    <View>
      <View style={[s.msgRow, item.role === 'user' && s.msgRowUser]}>
        {item.role === 'assistant' && <View style={s.avatar}><Text style={s.avatarText}>9</Text></View>}
        <View style={[s.bubble, item.role === 'user' ? s.userBubble : s.aiBubble]}>
          <Text style={s.bubbleText}>{item.text}</Text>
        </View>
      </View>
      {/* Action visuals */}
      {item.action?.action === 'freeze_card' && <View style={s.actionWrap}>{renderCardVisual(true)}</View>}
      {item.action?.action === 'unfreeze_card' && <View style={s.actionWrap}>{renderCardVisual(false)}</View>}
      {item.action?.action === 'block_payment' && <View style={s.actionWrap}>{renderBlockedPayment(item.action.merchantName, item.action.amount)}</View>}
      {item.action?.action === 'create_preference' && <View style={s.actionWrap}>{renderPreference(item.action.merchantName, item.action.maxAmount, item.action.period||'monthly')}</View>}
      {/* Suggestion chips */}
      {item.chips && item.chips.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chipScroll} contentContainerStyle={s.chipContainer}>
          {item.chips.map((c,i) => (
            <TouchableOpacity key={i} style={s.chip} onPress={() => sendMessage(c)}>
              <Text style={s.chipText}>{c}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS==='ios'?'padding':'height'} keyboardVerticalOffset={Platform.select({ios:90,default:0})}>
      <StatusBar style="light" />
      <View style={s.header}>
        <TouchableOpacity style={s.cardsMgmtBtn} onPress={() => setShowCards(true)}>
          <Ionicons name="card-outline" size={22} color={C.accent} />
        </TouchableOpacity>
        <View style={s.headerCenter}>
          <Text style={s.headerTitle}>958 Agent</Text>
          <Text style={s.headerSub}>Powered by Claude</Text>
        </View>
        <View style={{width:44}} />
      </View>

      <FlatList ref={flatRef} data={messages} keyExtractor={i=>i.id} renderItem={renderMessage}
        contentContainerStyle={s.chatList} onContentSizeChange={()=>flatRef.current?.scrollToEnd({animated:true})}
        showsVerticalScrollIndicator={false} />

      {isSending && (
        <View style={s.typingRow}>
          <View style={s.avatar}><Text style={s.avatarText}>9</Text></View>
          <View style={s.typingBubble}><ActivityIndicator size="small" color={C.accent} /></View>
        </View>
      )}

      <View style={s.inputBar}>
        <TextInput style={s.textInput} placeholder="Ask anything..." placeholderTextColor={C.dim}
          value={input} onChangeText={setInput} multiline maxLength={500} returnKeyType="send" onSubmitEditing={() => sendMessage()} />
        <TouchableOpacity style={[s.sendBtn,(!input.trim()||isSending)&&s.sendBtnOff]} onPress={() => sendMessage()} disabled={!input.trim()||isSending}>
          <Ionicons name="arrow-up" size={20} color={C.bg} />
        </TouchableOpacity>
      </View>

      {/* Card Management Modal */}
      <Modal visible={showCards} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <View style={s.modalContent}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Card Management</Text>
              <TouchableOpacity onPress={()=>setShowCards(false)} style={s.closeBtn}>
                <Ionicons name="close" size={24} color={C.sub} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={s.secLabel}>SAVED CARDS</Text>
              {cards.length===0?<Text style={s.emptyText}>No cards saved yet</Text>:
                cards.map(c=>(
                  <View key={c._id} style={s.cardRow}>
                    <View style={s.cardIcon}><Ionicons name="card" size={20} color={C.accent}/></View>
                    <View style={{flex:1}}><Text style={s.cardName}>{c.nickname}</Text><Text style={s.cardDet}>{c.brand} •••• {c.last4}</Text></View>
                    <TouchableOpacity onPress={()=>deleteCard(c._id)}><Ionicons name="trash-outline" size={18} color={C.error}/></TouchableOpacity>
                  </View>
                ))}
              <TouchableOpacity style={s.addCardBtn} onPress={addMockCard}>
                <Ionicons name="add-circle-outline" size={20} color={C.accent}/><Text style={s.addCardText}>Add Card (Demo)</Text>
              </TouchableOpacity>
              <Text style={[s.secLabel,{marginTop:32}]}>SPENDING RULES</Text>
              {preferences.length===0?<Text style={s.emptyText}>No rules set. Ask the AI agent!</Text>:
                preferences.map(p=>(
                  <View key={p._id} style={s.prefRow}>
                    <View style={{flex:1}}><Text style={s.prefName}>{p.merchantName}</Text>
                      <Text style={s.prefDet}>Up to ${p.maxAmount}/{p.period}</Text></View>
                    <Switch value={p.isEnabled} onValueChange={()=>togglePref(p)} trackColor={{false:C.dim,true:C.accent}} thumbColor={C.text}/>
                    <TouchableOpacity onPress={()=>deletePref(p._id)} style={{marginLeft:8}}><Ionicons name="close-circle-outline" size={18} color={C.error}/></TouchableOpacity>
                  </View>
                ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container:{flex:1,backgroundColor:C.bg},
  header:{flexDirection:'row',alignItems:'center',paddingHorizontal:16,paddingTop:Platform.select({ios:56,android:36,default:36}),paddingBottom:12,borderBottomWidth:1,borderBottomColor:C.border},
  cardsMgmtBtn:{width:44,height:44,borderRadius:22,backgroundColor:C.card,borderWidth:1,borderColor:C.borderLight,justifyContent:'center',alignItems:'center'},
  headerCenter:{flex:1,alignItems:'center'},
  headerTitle:{fontSize:17,fontWeight:'600',color:C.text},
  headerSub:{fontSize:11,color:C.dim,marginTop:2},
  chatList:{paddingHorizontal:16,paddingVertical:16},
  msgRow:{flexDirection:'row',marginBottom:8,alignItems:'flex-end'},
  msgRowUser:{justifyContent:'flex-end'},
  avatar:{width:28,height:28,borderRadius:14,backgroundColor:C.accentDim,justifyContent:'center',alignItems:'center',marginRight:8},
  avatarText:{fontSize:12,fontWeight:'700',color:C.accent},
  bubble:{maxWidth:'80%',paddingHorizontal:14,paddingVertical:10,borderRadius:16},
  userBubble:{backgroundColor:C.userBubble,borderBottomRightRadius:4},
  aiBubble:{backgroundColor:C.aiBubble,borderWidth:1,borderColor:C.border,borderBottomLeftRadius:4},
  bubbleText:{fontSize:15,color:C.text,lineHeight:22},
  // Action visuals
  actionWrap:{marginLeft:36,marginBottom:12},
  chatCard:{backgroundColor:'#1A1A2E',borderRadius:14,padding:16,borderWidth:1,borderColor:C.borderLight,width:220},
  chatCardFrozen:{opacity:0.6,backgroundColor:'#1a1a1a'},
  chatCardTop:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:12},
  chatCardBrand:{fontSize:18,fontWeight:'200',color:C.text,letterSpacing:3,fontFamily:Platform.select({ios:'Menlo',android:'monospace',default:'monospace'})},
  chatCardNum:{fontSize:12,color:C.sub,letterSpacing:2,fontFamily:Platform.select({ios:'Menlo',android:'monospace',default:'monospace'}),marginBottom:8},
  chatCardStatus:{fontSize:11,fontWeight:'700',color:C.success,letterSpacing:2},
  blockedCard:{flexDirection:'row',alignItems:'center',backgroundColor:C.card,borderRadius:12,padding:14,gap:10,borderWidth:1,borderColor:C.border,width:280},
  blockedIcon:{width:36,height:36,borderRadius:18,backgroundColor:'rgba(248,113,113,0.12)',justifyContent:'center',alignItems:'center'},
  blockedMerchant:{fontSize:14,fontWeight:'600',color:C.text},
  blockedAmount:{fontSize:12,color:C.sub,marginTop:2},
  blockedBadge:{fontSize:10,fontWeight:'700',color:C.error,backgroundColor:'rgba(248,113,113,0.12)',paddingHorizontal:8,paddingVertical:4,borderRadius:6},
  prefCard:{flexDirection:'row',alignItems:'center',backgroundColor:C.card,borderRadius:12,padding:14,borderWidth:1,borderColor:C.border,width:280},
  prefMerchant:{fontSize:14,fontWeight:'600',color:C.text},
  prefDetails:{fontSize:12,color:C.sub,marginTop:2},
  prefBadge:{fontSize:10,fontWeight:'700',color:C.success,backgroundColor:C.successDim,paddingHorizontal:8,paddingVertical:4,borderRadius:6},
  // Chips
  chipScroll:{marginLeft:36,marginBottom:12},
  chipContainer:{gap:8},
  chip:{paddingHorizontal:14,paddingVertical:8,borderRadius:20,backgroundColor:C.card,borderWidth:1,borderColor:C.borderLight},
  chipText:{fontSize:13,color:C.accent,fontWeight:'500'},
  // Typing
  typingRow:{flexDirection:'row',alignItems:'center',paddingHorizontal:16,paddingBottom:8},
  typingBubble:{backgroundColor:C.aiBubble,borderWidth:1,borderColor:C.border,paddingHorizontal:16,paddingVertical:10,borderRadius:16,borderBottomLeftRadius:4},
  // Input
  inputBar:{flexDirection:'row',alignItems:'flex-end',paddingHorizontal:16,paddingVertical:12,borderTopWidth:1,borderTopColor:C.border,gap:8},
  textInput:{flex:1,backgroundColor:C.card,borderWidth:1,borderColor:C.borderLight,borderRadius:20,paddingHorizontal:16,paddingVertical:10,fontSize:15,color:C.text,maxHeight:100},
  sendBtn:{width:36,height:36,borderRadius:18,backgroundColor:C.accent,justifyContent:'center',alignItems:'center'},
  sendBtnOff:{opacity:0.3},
  // Modal
  modalOverlay:{flex:1,justifyContent:'flex-end',backgroundColor:'rgba(0,0,0,0.6)'},
  modalContent:{backgroundColor:C.card,borderTopLeftRadius:24,borderTopRightRadius:24,padding:24,paddingBottom:Platform.select({ios:40,default:24}),maxHeight:'80%',borderWidth:1,borderColor:C.borderLight,borderBottomWidth:0},
  modalHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:24},
  modalTitle:{fontSize:22,fontWeight:'300',color:C.text},
  closeBtn:{width:36,height:36,borderRadius:18,backgroundColor:C.bg,justifyContent:'center',alignItems:'center'},
  secLabel:{fontSize:11,color:C.dim,letterSpacing:1.5,marginBottom:12},
  emptyText:{fontSize:14,color:C.sub,marginBottom:16},
  cardRow:{flexDirection:'row',alignItems:'center',backgroundColor:C.bg,borderRadius:12,padding:14,marginBottom:8,gap:12},
  cardIcon:{width:40,height:40,borderRadius:10,backgroundColor:C.accentDim,justifyContent:'center',alignItems:'center'},
  cardName:{fontSize:15,color:C.text,fontWeight:'500'},
  cardDet:{fontSize:12,color:C.sub,marginTop:2},
  addCardBtn:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,paddingVertical:14,borderRadius:12,borderWidth:1,borderColor:C.borderLight,borderStyle:'dashed',marginTop:8},
  addCardText:{fontSize:14,color:C.accent,fontWeight:'500'},
  prefRow:{flexDirection:'row',alignItems:'center',backgroundColor:C.bg,borderRadius:12,padding:14,marginBottom:8},
  prefName:{fontSize:15,color:C.text,fontWeight:'500'},
  prefDet:{fontSize:12,color:C.sub,marginTop:2},
});
