// app/index.tsx
// 958 Neo Bank - Get Started Screen (Immersive Full-Screen)
// 958 = Inspired by Usain Bolt's 9.58s world record

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Dimensions,
  Platform,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('screen');

// Reference image URL
const BACKGROUND_IMAGE = 'https://customer-assets.emergentagent.com/job_stablecoin-bank-1/artifacts/ia8i62nw_image.png';

// All text lines to type (main tagline + bolt-inspired lines)
const TYPING_LINES = [
  "For travelers,\nentrepreneurs, and\nglobal investors.",
  "Lightning fast payments.",
  "9.58 seconds to anywhere.",
  "Speed of a champion.",
  "Break records, not banks.",
];

export default function GetStartedScreen() {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(true);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  // Typing animation effect
  useEffect(() => {
    const currentLine = TYPING_LINES[currentLineIndex];
    let charIndex = 0;
    setIsTyping(true);
    setDisplayedText('');

    const typingInterval = setInterval(() => {
      if (charIndex < currentLine.length) {
        setDisplayedText(currentLine.substring(0, charIndex + 1));
        charIndex++;
      } else {
        clearInterval(typingInterval);
        setIsTyping(false);
        
        // Wait then fade out and change line
        setTimeout(() => {
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }).start(() => {
            setCurrentLineIndex((prev) => (prev + 1) % TYPING_LINES.length);
            Animated.timing(fadeAnim, {
              toValue: 1,
              duration: 300,
              useNativeDriver: true,
            }).start();
          });
        }, 2000);
      }
    }, 40);

    return () => clearInterval(typingInterval);
  }, [currentLineIndex]);

  const handleGetStarted = () => {
    console.log('Get Started pressed');
    // router.push('/onboarding');
  };

  // Check if current line is the main tagline (multiline)
  const isMainTagline = currentLineIndex === 0;

  return (
    <View style={styles.container}>
      {/* Background Image */}
      <Image
        source={{ uri: BACKGROUND_IMAGE }}
        style={styles.backgroundImage}
        resizeMode="cover"
        onLoad={() => setImageLoaded(true)}
      />
      
      {/* Loading indicator while image loads */}
      {!imageLoaded && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#FFFFFF" />
        </View>
      )}

      {/* 958 Overlay on the card */}
      <View style={styles.cardOverlay}>
        <Text style={styles.cardLogoText}>958</Text>
      </View>
      
      {/* Gradient Overlay - Stronger to cover original branding */}
      <LinearGradient
        colors={['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.95)', '#0A0A0A']}
        locations={[0, 0.35, 0.58, 0.75]}
        style={styles.gradient}
      >
        {/* Content positioned at bottom */}
        <View style={styles.content}>
          {/* Dynamic typing text */}
          <Animated.View style={[styles.typingContainer, { opacity: fadeAnim }]}>
            <Text style={isMainTagline ? styles.mainTagline : styles.secondaryTagline}>
              {displayedText}
              {isTyping && <Text style={styles.cursor}>|</Text>}
            </Text>
          </Animated.View>

          {/* 958 Branding with Visa */}
          <View style={styles.brandContainer}>
            <View style={styles.logoRow}>
              <Text style={styles.logoText}>958</Text>
              <Text style={styles.visaText}>visa</Text>
            </View>
          </View>

          {/* Get Started Button */}
          <TouchableOpacity
            style={styles.getStartedButton}
            onPress={handleGetStarted}
            activeOpacity={0.8}
          >
            <Text style={styles.getStartedText}>Get Started</Text>
            <Ionicons name="arrow-forward" size={20} color="#0A0A0A" style={styles.buttonIcon} />
          </TouchableOpacity>

          {/* Terms */}
          <Text style={styles.termsText}>
            By continuing, you agree to our Terms of Service
          </Text>
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0A',
    ...Platform.select({
      web: {
        position: 'fixed' as any,
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
      },
      default: {
        flex: 1,
      },
    }),
  },
  backgroundImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0A0A0A',
  },
  cardOverlay: {
    position: 'absolute',
    top: '28%',
    left: '15%',
    zIndex: 10,
  },
  cardLogoText: {
    fontSize: 28,
    fontWeight: '300',
    color: '#FFFFFF',
    letterSpacing: 3,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  gradient: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
  },
  content: {
    paddingHorizontal: 24,
    paddingBottom: Platform.select({ web: 40, ios: 50, android: 40, default: 40 }),
  },
  typingContainer: {
    minHeight: 140,
    marginBottom: 24,
    justifyContent: 'flex-end',
  },
  mainTagline: {
    fontSize: 32,
    fontWeight: '300',
    color: '#FFFFFF',
    lineHeight: 42,
    letterSpacing: -0.5,
  },
  secondaryTagline: {
    fontSize: 24,
    fontWeight: '300',
    color: '#E8D5A3', // Muted gold accent
    lineHeight: 32,
    letterSpacing: 0,
  },
  cursor: {
    color: '#E8D5A3',
    fontWeight: '200',
  },
  brandContainer: {
    marginBottom: 32,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  logoText: {
    fontSize: 32,
    fontWeight: '300',
    color: '#FFFFFF',
    letterSpacing: 2,
  },
  visaText: {
    fontSize: 20,
    fontWeight: '300',
    color: '#FFFFFF',
    marginLeft: 16,
    fontStyle: 'italic',
    letterSpacing: 1,
  },
  getStartedButton: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  getStartedText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0A0A0A',
    letterSpacing: 0.5,
  },
  buttonIcon: {
    marginLeft: 8,
  },
  termsText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
    textAlign: 'center',
  },
});
