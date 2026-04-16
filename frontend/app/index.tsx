// app/index.tsx
// 958 Neo Bank - Get Started Screen (Immersive Full-Screen)

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  TouchableOpacity,
  Dimensions,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';

const { width, height } = Dimensions.get('window');

// Reference image URL (the exact design inspiration)
const BACKGROUND_IMAGE = 'https://customer-assets.emergentagent.com/job_stablecoin-bank-1/artifacts/ia8i62nw_image.png';

export default function GetStartedScreen() {
  const handleGetStarted = () => {
    // Navigate to onboarding flow
    console.log('Get Started pressed');
    // router.push('/onboarding');
  };

  return (
    <View style={styles.container}>
      <ImageBackground
        source={{ uri: BACKGROUND_IMAGE }}
        style={styles.backgroundImage}
        resizeMode="cover"
      >
        {/* Subtle gradient overlay at bottom for better text readability */}
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.2)', 'rgba(0,0,0,0.5)']}
          locations={[0, 0.6, 1]}
          style={styles.gradient}
        >
          {/* Content positioned at bottom */}
          <View style={styles.content}>
            {/* Get Started Button - subtle at bottom */}
            <TouchableOpacity
              style={styles.getStartedButton}
              onPress={handleGetStarted}
              activeOpacity={0.8}
            >
              <Text style={styles.getStartedText}>Get Started</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0A',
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
    paddingBottom: Platform.select({ ios: 50, android: 40, default: 40 }),
  },
  getStartedButton: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  getStartedText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0A0A0A',
    letterSpacing: 0.5,
  },
});
