// src/types/index.ts
// Global Type Definitions for 958 Neo Bank App

export interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  walletAddress?: string;
  kycStatus: KYCStatus;
  createdAt: string;
  updatedAt: string;
}

export type KYCStatus = 'pending' | 'in_progress' | 'verified' | 'rejected';

export interface Wallet {
  id: string;
  userId: string;
  address: string;
  balance: WalletBalance;
  createdAt: string;
}

export interface WalletBalance {
  usdc: number;
  usdt: number;
  total: number;
}

export interface Transaction {
  id: string;
  walletId: string;
  type: TransactionType;
  amount: number;
  currency: StablecoinType;
  status: TransactionStatus;
  fromAddress?: string;
  toAddress?: string;
  description?: string;
  createdAt: string;
}

export type TransactionType = 'deposit' | 'withdraw' | 'send' | 'receive';
export type TransactionStatus = 'pending' | 'completed' | 'failed';
export type StablecoinType = 'USDC' | 'USDT';

// Navigation types
export type RootStackParamList = {
  index: undefined;
  onboarding: undefined;
  home: undefined;
  wallet: undefined;
  send: undefined;
  receive: undefined;
  settings: undefined;
};

// Theme constants
export const COLORS = {
  // Backgrounds
  bgPrimary: '#0A0A0A',
  bgSecondary: '#111111',
  bgTertiary: '#141414',
  bgCard: '#1A1A1A',
  
  // Text
  textPrimary: '#FFFFFF',
  textSecondary: '#888888',
  textTertiary: '#444444',
  
  // Accent
  accent: '#E8D5A3', // Muted gold
  accentGreen: '#4ADE80',
  accentRed: '#F87171',
  accentYellow: '#FCD34D',
  
  // Borders
  border: 'rgba(255,255,255,0.08)',
  borderLight: 'rgba(255,255,255,0.12)',
  
  // Premium Green (from inspiration)
  premiumGreen: '#1A4D3A',
} as const;

export const TYPOGRAPHY = {
  fontMono: "'SF Mono', 'Roboto Mono', 'Courier New', monospace",
  fontSans: "-apple-system, 'Inter', sans-serif",
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
} as const;
