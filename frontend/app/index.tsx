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

// Taglines inspired by Bolt's speed
const TAGLINES = [
  "Lightning fast payments.",
  "9.58 seconds to anywhere.",
  "Speed of a champion.",
  "Break records, not banks.",
];

export default function GetStartedScreen() {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [currentTaglineIndex, setCurrentTaglineIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(true);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  // Typing animation effect
  useEffect(() => {
    const currentTagline = TAGLINES[currentTaglineIndex];
    let charIndex = 0;
    setIsTyping(true);
    setDisplayedText('');

    const typingInterval = setInterval(() => {
      if (charIndex < currentTagline.length) {
        setDisplayedText(currentTagline.substring(0, charIndex + 1));
        charIndex++;
      } else {
        clearInterval(typingInterval);
        setIsTyping(false);
        
        // Wait then fade out and change tagline
        setTimeout(() => {
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 500,
            useNativeDriver: true,
          }).start(() => {
            setCurrentTaglineIndex((prev) => (prev + 1) % TAGLINES.length);
            Animated.timing(fadeAnim, {
              toValue: 1,
              duration: 300,
              useNativeDriver: true,
            }).start();
          });
        }, 2500);
      }
    }, 50);

    return () => clearInterval(typingInterval);
  }, [currentTaglineIndex]);

  const handleGetStarted = () => {
    console.log('Get Started pressed');
    // router.push('/onboarding');
  };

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

      {/* Overlay to cover original branding */}
      <View style={styles.brandingOverlay}>
        {/* Cover the original ARQ logo and DolarApp text */}
      </View>
      
      {/* Gradient Overlay - Stronger to cover original branding */}
      <LinearGradient
        colors={['rgba(0,0,0,0.1)', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.95)', '#0A0A0A']}
        locations={[0, 0.35, 0.58, 0.75]}
        style={styles.gradient}
      >
        {/* Content positioned at bottom */}
        <View style={styles.content}>
          {/* Main Tagline with typing effect */}
          <View style={styles.taglineContainer}>
            <Text style={styles.taglineStatic}>
              For travelers,{'\n'}entrepreneurs, and{'\n'}global investors.
            </Text>
          </View>

          {/* Dynamic typing tagline */}
          <Animated.View style={[styles.typingContainer, { opacity: fadeAnim }]}>
            <Text style={styles.typingText}>
              {displayedText}
              {isTyping && <Text style={styles.cursor}>|</Text>}
            </Text>
          </Animated.View>

          {/* 958 Branding with Visa */}
          <View style={styles.brandContainer}>
            <View style={styles.logoRow}>
              <Text style={styles.logoText}>958</Text>
              <View style={styles.visaBadge}>
                <Text style={styles.visaText}>VISA</Text>
              </View>
            </View>
            <Text style={styles.tagSubtext}>STABLECOIN BANKING • WORLD RECORD SPEED</Text>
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
  brandingOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '45%',
    backgroundColor: 'transparent',
  },
  gradient: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
  },
  content: {
    paddingHorizontal: 24,
    paddingBottom: Platform.select({ web: 40, ios: 50, android: 40, default: 40 }),
  },
  taglineContainer: {
    marginBottom: 16,
  },
  taglineStatic: {
    fontSize: 32,
    fontWeight: '300',
    color: '#FFFFFF',
    lineHeight: 42,
    letterSpacing: -0.5,
  },
  typingContainer: {
    height: 32,
    marginBottom: 24,
  },
  typingText: {
    fontSize: 18,
    fontWeight: '500',
    color: '#E8D5A3', // Muted gold accent
    letterSpacing: 0.5,
    fontFamily: Platform.select({
      ios: 'Menlo',
      android: 'monospace',
      default: 'monospace',
    }),
  },
  cursor: {
    color: '#E8D5A3',
    fontWeight: '300',
  },
  brandContainer: {
    marginBottom: 32,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  logoText: {
    fontSize: 42,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 4,
    fontFamily: Platform.select({
      ios: 'Menlo',
      android: 'monospace',
      default: 'monospace',
    }),
  },
  visaBadge: {
    marginLeft: 16,
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
  },
  visaText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1F71', // Visa blue
    letterSpacing: 2,
    fontStyle: 'italic',
  },
  tagSubtext: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.6)',
    letterSpacing: 2,
    textTransform: 'uppercase',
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
