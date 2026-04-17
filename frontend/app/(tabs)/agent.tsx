// app/(tabs)/agent.tsx
// 958 Neo Bank - AI Agent Chat
// 1-line responses, animated action cards (slide-in), suggestion chips, SF font

import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput, FlatList,
  ActivityIndicator, Platform, KeyboardAvoidingView, Modal, ScrollView,
  Alert, Switch, Animated,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useCrossmintAuth } from '@crossmint/client-sdk-react-native-ui';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';

// SF Pro is system default on iOS; fallback for Android/web
const SF = Platform.select({ ios: undefined, default: undefined }); // system font = SF Pro on iOS
const MONO = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

const C = {
  bg: '#0A0A0A', card: '#111111', border: 'rgba(255,255,255,0.06)',
  borderLight: 'rgba(255,255,255,0.10)', text: '#FFFFFF', sub: '#8E8E93',
  dim: '#48484A', accent: '#E8D5A3', accentDim: 'rgba(232,213,163,0.12)',
  success: '#34C759', successDim: 'rgba(52,199,89,0.12)', error: '#FF453A',
  errorDim: 'rgba(255,69,58,0.12)', frozen: '#636366',
  userBubble: '#1C1C1E', aiBubble: '#1A1714',
};

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

type Msg = { id: string; role: 'user'|'assistant'; text: string; action?: any; chips?: string[] };

// Animated card wrapper
function SlideInCard({ children }: { children: React.ReactNode }) {
  const slide = useRef(new Animated.Value(-60)).current;
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.spring(slide, { toValue: 0, tension: 60, friction: 9, useNativeDriver: true }),
      Animated.timing(fade, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
  }, []);
  return (
    <Animated.View style={{ transform: [{ translateX: slide }], opacity: fade }}>
      {children}
    </Animated.View>
  );
}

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

  useEffect(() => { if (user?.email) { fetchCards(); fetchPrefs(); } }, [user?.email]);

  const fetchCards = async () => {
    try { const r = await fetch(`${API_URL}/api/cards/${encodeURIComponent(user?.email||'')}`);
      const d = await r.json(); if (d.success) setCards(d.cards); } catch {} };
  const fetchPrefs = async () => {
    try { const r = await fetch(`${API_URL}/api/cards/preferences/${encodeURIComponent(user?.email||'')}`);
      const d = await r.json(); if (d.success) setPreferences(d.preferences); } catch {} };
  const addMockCard = async () => {
    const i = cards.length%4; const l=['4242','1234','5678','9012'][i]; const b=['Visa','Visa','Mastercard','Visa'][i];
    try { const r = await fetch(`${API_URL}/api/cards`,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({email:user?.email,last4:l,brand:b,nickname:`${b} ••${l}`})}); const d = await r.json();
      if(d.success){fetchCards();Alert.alert('Added',`${b} ••${l}`);}
    } catch {} };
  const deleteCard = async (id:string) => { try{await fetch(`${API_URL}/api/cards/${id}`,{method:'DELETE'});fetchCards();}catch{} };
  const togglePref = async (p:any) => {
    try{await fetch(`${API_URL}/api/cards/preferences/${p._id}`,{method:'PUT',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({isEnabled:!p.isEnabled})});fetchPrefs();}catch{} };
  const deletePref = async (id:string) => { try{await fetch(`${API_URL}/api/cards/preferences/${id}`,{method:'DELETE'});fetchPrefs();}catch{} };

  const sendMessage = async (text?: string) => {
    const msg = text || input.trim();
    if (!msg || isSending) return;
    setMessages(p => [...p, { id: Date.now().toString(), role: 'user', text: msg }]);
    setInput('');
    setIsSending(true);
    try {
      const r = await fetch(`${API_URL}/api/cards/chat`,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({session_id:sessionId,message:msg,user_email:user?.email})});
      const d = await r.json();
      const aiMsg: Msg = { id:(Date.now()+1).toString(), role:'assistant',
        text: d.response||'Done.', action: d.action, chips: getChips(d.action) };
      setMessages(p => [...p, aiMsg]);
      if (d.action) handleAction(d.action);
    } catch {
      setMessages(p => [...p, { id:(Date.now()+1).toString(), role:'assistant', text:'Something went wrong.' }]);
    } finally { setIsSending(false); }
  };

  const getChips = (a?: any): string[] => {
    if (!a) return ['Freeze card','Block payment','Auto-approve'];
    if (a.action==='freeze_card') return ['Unfreeze card','Block payment'];
    if (a.action==='unfreeze_card') return ['Freeze card','Auto-approve'];
    if (a.action==='block_payment') return ['Freeze card','Show rules'];
    return ['Freeze card','Block payment','Auto-approve'];
  };

  const handleAction = async (a: any) => {
    if (a.action==='freeze_card') setCardFrozen(true);
    if (a.action==='unfreeze_card') setCardFrozen(false);
    if (a.action==='create_preference' && a.merchantName) {
      try{await fetch(`${API_URL}/api/cards/preferences`,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({email:user?.email,merchantName:a.merchantName,maxAmount:a.maxAmount||0,
          period:a.period||'monthly',isEnabled:a.isEnabled!==false})});fetchPrefs();}catch{} }
  };

  const renderMessage = ({ item }: { item: Msg }) => (
    <View style={{marginBottom: 12}}>
      {/* Message bubble */}
      <View style={[st.msgRow, item.role==='user' && st.msgRowUser]}>
        {item.role==='assistant' && <View style={st.avatar}><Text style={st.avatarText}>9</Text></View>}
        <View style={[st.bubble, item.role==='user' ? st.userBubble : st.aiBubble]}>
          <Text style={st.bubbleText}>{item.text}</Text>
        </View>
      </View>

      {/* Animated action cards */}
      {item.action?.action === 'freeze_card' && (
        <View style={st.actionWrap}><SlideInCard>
          <View style={[st.miniCard, st.miniCardFrozen]}>
            <View style={st.miniCardRow}>
              <View style={{flexDirection:'row',alignItems:'center'}}>
                <Text style={st.miniCardBrand}>958</Text>
                <View style={st.miniGleam} />
              </View>
              <View style={st.miniChip}><View style={st.miniChipInner} /></View>
            </View>
            <View style={st.miniCardBottomRow}>
              <Text style={[st.miniCardStatus, {color:'#636366'}]}>FROZEN</Text>
              <View><Text style={st.miniVisa}>VISA</Text><Text style={st.miniInfinite}>Infinite</Text></View>
            </View>
            <View style={st.miniFrozenOverlay}><Ionicons name="snow" size={22} color="rgba(255,255,255,0.6)" /></View>
          </View>
        </SlideInCard></View>
      )}
      {item.action?.action === 'unfreeze_card' && (
        <View style={st.actionWrap}><SlideInCard>
          <View style={st.miniCard}>
            <View style={st.miniCardRow}>
              <View style={{flexDirection:'row',alignItems:'center'}}>
                <Text style={st.miniCardBrand}>958</Text>
                <View style={st.miniGleam} />
              </View>
              <View style={st.miniChip}><View style={st.miniChipInner} /></View>
            </View>
            <View style={st.miniCardBottomRow}>
              <Text style={[st.miniCardStatus, {color:C.success}]}>ACTIVE</Text>
              <View><Text style={st.miniVisa}>VISA</Text><Text style={st.miniInfinite}>Infinite</Text></View>
            </View>
          </View>
        </SlideInCard></View>
      )}
      {item.action?.action === 'block_payment' && (
        <View style={st.actionWrap}><SlideInCard>
          <View style={st.blockCard}>
            <View style={st.blockIcon}><Ionicons name="close-circle" size={18} color={C.error} /></View>
            <View style={{flex:1}}>
              <Text style={st.blockMerchant}>{item.action.merchantName}</Text>
              {item.action.amount && <Text style={st.blockAmt}>${item.action.amount}</Text>}
            </View>
            <View style={st.blockBadge}><Text style={st.blockBadgeText}>Blocked</Text></View>
          </View>
        </SlideInCard></View>
      )}
      {item.action?.action === 'create_preference' && (
        <View style={st.actionWrap}><SlideInCard>
          <View style={st.approveCard}>
            <Ionicons name="checkmark-circle" size={18} color={C.success} />
            <View style={{flex:1, marginLeft:10}}>
              <Text style={st.approveMerchant}>{item.action.merchantName}</Text>
              <Text style={st.approveDetails}>Up to ${item.action.maxAmount}/{item.action.period||'monthly'}</Text>
            </View>
            <View style={st.approveBadge}><Text style={st.approveBadgeText}>Approved</Text></View>
          </View>
        </SlideInCard></View>
      )}

      {/* Suggestion chips */}
      {item.chips && item.chips.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          style={st.chipScroll} contentContainerStyle={st.chipContainer}>
          {item.chips.map((c,i) => (
            <TouchableOpacity key={i} style={st.chip} onPress={() => sendMessage(c)}>
              <Text style={st.chipText}>{c}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView style={st.container} behavior={Platform.OS==='ios'?'padding':'height'}
      keyboardVerticalOffset={Platform.select({ios:88,default:0})}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={st.header}>
        <Text style={st.headerTitle}>958</Text>
        <TouchableOpacity style={st.cardsMgmtBtn} onPress={() => setShowCards(true)}>
          <Ionicons name="card-outline" size={20} color={C.accent} />
        </TouchableOpacity>
      </View>

      {/* Chat */}
      <FlatList ref={flatRef} data={messages} keyExtractor={i=>i.id} renderItem={renderMessage}
        contentContainerStyle={st.chatList} onContentSizeChange={()=>flatRef.current?.scrollToEnd({animated:true})}
        showsVerticalScrollIndicator={false} />

      {isSending && (
        <View style={st.typingRow}>
          <View style={st.avatar}><Text style={st.avatarText}>9</Text></View>
          <View style={st.typingBubble}><ActivityIndicator size="small" color={C.accent} /></View>
        </View>
      )}

      {/* Input */}
      <View style={st.inputBar}>
        <TextInput style={st.textInput} placeholder="Ask anything..." placeholderTextColor={C.dim}
          value={input} onChangeText={setInput} multiline maxLength={500} returnKeyType="send"
          onSubmitEditing={() => sendMessage()} />
        <TouchableOpacity style={[st.sendBtn,(!input.trim()||isSending)&&st.sendBtnOff]}
          onPress={() => sendMessage()} disabled={!input.trim()||isSending}>
          <Ionicons name="arrow-up" size={18} color={C.bg} />
        </TouchableOpacity>
      </View>

      {/* Card Management Modal */}
      <Modal visible={showCards} animationType="slide" transparent>
        <View style={st.modalOverlay}>
          <View style={st.modalContent}>
            <View style={st.modalHeader}>
              <Text style={st.modalTitle}>Card Management</Text>
              <TouchableOpacity onPress={()=>setShowCards(false)} style={st.closeBtn}>
                <Ionicons name="close" size={22} color={C.sub} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={st.secLabel}>SAVED CARDS</Text>
              {cards.length===0?<Text style={st.emptyText}>No cards saved yet</Text>:
                cards.map(c=>(
                  <View key={c._id} style={st.mCardRow}>
                    <View style={st.mCardIcon}><Ionicons name="card" size={18} color={C.accent}/></View>
                    <View style={{flex:1}}><Text style={st.mCardName}>{c.nickname}</Text>
                      <Text style={st.mCardDet}>{c.brand} •••• {c.last4}</Text></View>
                    <TouchableOpacity onPress={()=>deleteCard(c._id)}><Ionicons name="trash-outline" size={16} color={C.error}/></TouchableOpacity>
                  </View>))}
              <TouchableOpacity style={st.addCardBtn} onPress={addMockCard}>
                <Ionicons name="add-circle-outline" size={18} color={C.accent}/>
                <Text style={st.addCardText}>Add Card (Demo)</Text>
              </TouchableOpacity>
              <Text style={[st.secLabel,{marginTop:28}]}>SPENDING RULES</Text>
              {preferences.length===0?<Text style={st.emptyText}>No rules set. Ask the AI agent!</Text>:
                preferences.map(p=>(
                  <View key={p._id} style={st.prefRow}>
                    <View style={{flex:1}}><Text style={st.prefName}>{p.merchantName}</Text>
                      <Text style={st.prefDet}>Up to ${p.maxAmount}/{p.period}</Text></View>
                    <Switch value={p.isEnabled} onValueChange={()=>togglePref(p)}
                      trackColor={{false:C.dim,true:C.accent}} thumbColor={C.text}/>
                    <TouchableOpacity onPress={()=>deletePref(p._id)} style={{marginLeft:8}}>
                      <Ionicons name="close-circle-outline" size={16} color={C.error}/></TouchableOpacity>
                  </View>))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  container:{flex:1,backgroundColor:C.bg},
  // Header
  header:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:20,paddingTop:Platform.select({ios:58,android:40,default:40}),paddingBottom:14,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:C.border},
  cardsMgmtBtn:{width:42,height:42,borderRadius:21,backgroundColor:C.card,borderWidth:1,borderColor:C.borderLight,justifyContent:'center',alignItems:'center'},
  headerTitle:{fontSize:26,fontWeight:'700',color:C.text},
  // Chat
  chatList:{paddingHorizontal:16,paddingTop:20,paddingBottom:8},
  msgRow:{flexDirection:'row',alignItems:'flex-end'},
  msgRowUser:{justifyContent:'flex-end'},
  avatar:{width:28,height:28,borderRadius:14,backgroundColor:C.accentDim,justifyContent:'center',alignItems:'center',marginRight:8},
  avatarText:{fontSize:12,fontWeight:'700',color:C.accent},
  bubble:{maxWidth:'78%',paddingHorizontal:14,paddingVertical:10,borderRadius:18},
  userBubble:{backgroundColor:C.userBubble,borderBottomRightRadius:4},
  aiBubble:{backgroundColor:C.aiBubble,borderWidth:StyleSheet.hairlineWidth,borderColor:C.border,borderBottomLeftRadius:4},
  bubbleText:{fontSize:15,color:C.text,lineHeight:21},
  // Action cards
  actionWrap:{marginLeft:36,marginTop:8},
  miniCard:{backgroundColor:'#111111',borderRadius:14,padding:16,width:200,borderWidth:1,borderColor:'rgba(255,255,255,0.06)'},
  miniCardFrozen:{opacity:0.45},
  miniCardRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start',marginBottom:12},
  miniCardBrand:{fontSize:22,fontWeight:'700',color:'#C0C0C0',letterSpacing:2},
  miniGleam:{width:4,height:14,backgroundColor:C.accent,borderRadius:2,transform:[{rotate:'-15deg'}],opacity:0.9,marginLeft:-8,marginTop:4},
  miniChip:{width:28,height:22,borderRadius:4,backgroundColor:'#D4D4D4',justifyContent:'center',alignItems:'center',borderWidth:1,borderColor:'#B0B0B0'},
  miniChipInner:{width:18,height:14,borderRadius:2,borderWidth:1,borderColor:'#A0A0A0'},
  miniCardBottomRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-end'},
  miniCardStatus:{fontSize:9,fontWeight:'700',letterSpacing:2,color:C.success},
  miniVisa:{fontSize:14,fontWeight:'700',color:'#C0C0C0',letterSpacing:1,fontStyle:'italic'},
  miniInfinite:{fontSize:8,color:'#8A8A8A',letterSpacing:1,textAlign:'right',marginTop:-1},
  miniFrozenOverlay:{...StyleSheet.absoluteFillObject,backgroundColor:'rgba(0,0,0,0.5)',borderRadius:14,justifyContent:'center',alignItems:'center'},
  blockCard:{flexDirection:'row',alignItems:'center',backgroundColor:C.card,borderRadius:12,padding:12,gap:10,borderWidth:1,borderColor:C.border,width:260},
  blockIcon:{width:32,height:32,borderRadius:16,backgroundColor:C.errorDim,justifyContent:'center',alignItems:'center'},
  blockMerchant:{fontSize:14,fontWeight:'600',color:C.text},
  blockAmt:{fontSize:12,color:C.sub,marginTop:1},
  blockBadge:{backgroundColor:C.errorDim,paddingHorizontal:8,paddingVertical:3,borderRadius:6},
  blockBadgeText:{fontSize:10,fontWeight:'700',color:C.error},
  approveCard:{flexDirection:'row',alignItems:'center',backgroundColor:C.card,borderRadius:12,padding:12,borderWidth:1,borderColor:C.border,width:260},
  approveMerchant:{fontSize:14,fontWeight:'600',color:C.text},
  approveDetails:{fontSize:12,color:C.sub,marginTop:1},
  approveBadge:{backgroundColor:C.successDim,paddingHorizontal:8,paddingVertical:3,borderRadius:6},
  approveBadgeText:{fontSize:10,fontWeight:'700',color:C.success},
  // Chips
  chipScroll:{marginLeft:36,marginTop:8},
  chipContainer:{gap:8,paddingRight:16},
  chip:{paddingHorizontal:14,paddingVertical:7,borderRadius:18,backgroundColor:C.card,borderWidth:1,borderColor:C.borderLight},
  chipText:{fontSize:13,color:C.accent,fontWeight:'500'},
  // Typing
  typingRow:{flexDirection:'row',alignItems:'center',paddingHorizontal:16,paddingBottom:4},
  typingBubble:{backgroundColor:C.aiBubble,borderWidth:StyleSheet.hairlineWidth,borderColor:C.border,paddingHorizontal:16,paddingVertical:10,borderRadius:18,borderBottomLeftRadius:4},
  // Input
  inputBar:{flexDirection:'row',alignItems:'flex-end',paddingHorizontal:16,paddingVertical:10,borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:C.border,gap:8},
  textInput:{flex:1,backgroundColor:C.card,borderWidth:1,borderColor:C.borderLight,borderRadius:22,paddingHorizontal:16,paddingVertical:10,fontSize:15,color:C.text,maxHeight:100},
  sendBtn:{width:34,height:34,borderRadius:17,backgroundColor:C.accent,justifyContent:'center',alignItems:'center'},
  sendBtnOff:{opacity:0.25},
  // Modal
  modalOverlay:{flex:1,justifyContent:'flex-end',backgroundColor:'rgba(0,0,0,0.6)'},
  modalContent:{backgroundColor:C.card,borderTopLeftRadius:24,borderTopRightRadius:24,padding:24,paddingBottom:Platform.select({ios:40,default:24}),maxHeight:'80%',borderWidth:1,borderColor:C.borderLight,borderBottomWidth:0},
  modalHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:20},
  modalTitle:{fontSize:20,fontWeight:'600',color:C.text},
  closeBtn:{width:34,height:34,borderRadius:17,backgroundColor:C.bg,justifyContent:'center',alignItems:'center'},
  secLabel:{fontSize:11,color:C.dim,letterSpacing:1.5,marginBottom:12,fontWeight:'600'},
  emptyText:{fontSize:14,color:C.sub,marginBottom:16},
  mCardRow:{flexDirection:'row',alignItems:'center',backgroundColor:C.bg,borderRadius:12,padding:14,marginBottom:8,gap:12},
  mCardIcon:{width:36,height:36,borderRadius:10,backgroundColor:C.accentDim,justifyContent:'center',alignItems:'center'},
  mCardName:{fontSize:14,color:C.text,fontWeight:'500'},
  mCardDet:{fontSize:12,color:C.sub,marginTop:1},
  addCardBtn:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,paddingVertical:12,borderRadius:12,borderWidth:1,borderColor:C.borderLight,borderStyle:'dashed',marginTop:8},
  addCardText:{fontSize:13,color:C.accent,fontWeight:'500'},
  prefRow:{flexDirection:'row',alignItems:'center',backgroundColor:C.bg,borderRadius:12,padding:14,marginBottom:8},
  prefName:{fontSize:14,color:C.text,fontWeight:'500'},
  prefDet:{fontSize:12,color:C.sub,marginTop:1},
});
