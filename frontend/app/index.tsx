// app/index.tsx
// 958 Neo Bank - Get Started Screen

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';

const { width, height } = Dimensions.get('window');

const COLORS = {
  bgPrimary: '#0A0A0A',
  textPrimary: '#FFFFFF',
  textSecondary: 'rgba(255,255,255,0.7)',
  accent: '#E8D5A3',
  border: 'rgba(255,255,255,0.15)',
};

export default function GetStartedScreen() {
  const insets = useSafeAreaInsets();

  const handleGetStarted = () => {
    // Navigate to onboarding flow
    // router.push('/onboarding');
    console.log('Get Started pressed');
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      <ImageBackground
        source={{ uri: 'https://images.unsplash.com/photo-1537724326059-2ea20251b9c8?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzF8MHwxfHNlYXJjaHwyfHxwcmVtaXVtJTIwY2FyZCUyMGJhbmtpbmd8ZW58MHx8fGJsYWNrfDE3NzYzMzY0NTh8MA&ixlib=rb-4.1.0&q=85' }}
        style={styles.backgroundImage}
        resizeMode="cover"
      >
        {/* Gradient Overlay */}
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.85)', '#0A0A0A']}
          locations={[0, 0.4, 0.7, 1]}
          style={styles.gradient}
        >
          {/* Content Container */}
          <View style={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
            {/* Tagline */}
            <View style={styles.taglineContainer}>
              <Text style={styles.tagline}>
                For travelers,{"\n"}entrepreneurs, and{"\n"}global investors.
              </Text>
            </View>

            {/* Logo / Brand */}
            <View style={styles.brandContainer}>
              <Text style={styles.logoText}>958</Text>
              <Text style={styles.tagSubtext}>Stablecoin Banking</Text>
            </View>

            {/* Get Started Button */}
            <TouchableOpacity
              style={styles.getStartedButton}
              onPress={handleGetStarted}
              activeOpacity={0.8}
            >
              <Text style={styles.getStartedText}>Get Started</Text>
            </TouchableOpacity>

            {/* Terms */}
            <Text style={styles.termsText}>
              By continuing, you agree to our Terms of Service
            </Text>
          </View>
        </LinearGradient>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  gradient: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  content: {
    paddingHorizontal: 24,
  },
  taglineContainer: {
    marginBottom: 32,
  },
  tagline: {
    fontSize: 32,
    fontWeight: '300',
    color: COLORS.textPrimary,
    lineHeight: 42,
    letterSpacing: -0.5,
    fontFamily: Platform.select({
      ios: 'System',
      android: 'sans-serif-light',
      default: 'System',
    }),
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 40,
  },
  logoText: {
    fontSize: 28,
    fontWeight: '600',
    color: COLORS.textPrimary,
    letterSpacing: 2,
    fontFamily: Platform.select({
      ios: 'Menlo',
      android: 'monospace',
      default: 'monospace',
    }),
  },
  tagSubtext: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginLeft: 12,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  getStartedButton: {
    backgroundColor: COLORS.textPrimary,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  getStartedText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.bgPrimary,
    letterSpacing: 0.5,
  },
  termsText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    opacity: 0.7,
  },
});
