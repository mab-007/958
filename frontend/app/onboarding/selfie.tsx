// app/onboarding/selfie.tsx
// Selfie Capture Screen with Liveness Verification

import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  Alert,
  Image,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCrossmintAuth } from '@crossmint/client-sdk-react-native-ui';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import * as SecureStore from 'expo-secure-store';

const COLORS = {
  bg: '#0A0A0A',
  card: '#141414',
  border: 'rgba(255,255,255,0.1)',
  text: '#FFFFFF',
  textSecondary: '#888888',
  accent: '#E8D5A3',
  success: '#4ADE80',
};

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

export default function SelfieScreen() {
  const { user } = useCrossmintAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [livenessScore, setLivenessScore] = useState<number | null>(null);
  const cameraRef = useRef<CameraView>(null);

  const takePicture = async () => {
    if (!cameraRef.current || !cameraReady) return;

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.3, // Reduced quality for smaller file size
        base64: true,
      });

      if (photo?.base64) {
        const base64Data = `data:image/jpeg;base64,${photo.base64}`;
        setCapturedImage(base64Data);
      }
    } catch (error) {
      console.error('Error taking picture:', error);
      Alert.alert('Error', 'Failed to capture selfie');
    }
  };

  const retakePicture = () => {
    setCapturedImage(null);
    setLivenessScore(null);
  };

  const handleSubmit = async () => {
    if (!capturedImage) {
      Alert.alert('Error', 'Please capture a selfie first');
      return;
    }

    setIsPending(true);
    try {
      const now = new Date().toISOString();
      
      const response = await fetch(`${API_URL}/api/users/selfie`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user?.email,
          imageData: capturedImage,
          idVerificationTimestamp: now,
          livenessVerificationTimestamp: now,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setLivenessScore(data.livenessScore);
        
        // Trigger verification
        const verifyResponse = await fetch(`${API_URL}/api/users/verify`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: user?.email }),
        });

        const verifyData = await verifyResponse.json();
        
        // Navigate to home after verification
        setTimeout(async () => {
          try {
            await SecureStore.setItemAsync('958_user_session', JSON.stringify({
              email: user?.email,
              timestamp: Date.now(),
            }));
          } catch {}
          router.replace('/(tabs)');
        }, 2000);
      } else {
        Alert.alert('Error', data.error || 'Failed to submit selfie');
      }
    } catch (error) {
      console.error('Error submitting selfie:', error);
      Alert.alert('Error', 'Failed to submit selfie');
    } finally {
      setIsPending(false);
    }
  };

  if (!permission) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <ActivityIndicator color={COLORS.accent} size="large" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.permissionContainer}>
          <Ionicons name="camera-outline" size={64} color={COLORS.textSecondary} />
          <Text style={styles.permissionTitle}>Camera Permission Required</Text>
          <Text style={styles.permissionText}>
            We need camera access to capture your selfie for identity verification
          </Text>
          <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        
        {/* Progress */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: '100%' }]} />
          </View>
          <Text style={styles.progressText}>Step 6 of 6</Text>
        </View>

        <Text style={styles.title}>Take a selfie</Text>
        <Text style={styles.subtitle}>
          Position your face within the circle
        </Text>
      </View>

      {/* Camera or Preview */}
      <View style={styles.cameraContainer}>
        {capturedImage ? (
          <View style={styles.previewContainer}>
            <Image source={{ uri: capturedImage }} style={styles.previewImage} />
            {livenessScore !== null && (
              <View style={styles.scoreOverlay}>
                <Ionicons name="checkmark-circle" size={48} color={COLORS.success} />
                <Text style={styles.scoreText}>Liveness Score: {livenessScore}%</Text>
                <Text style={styles.verifyingText}>Verification complete!</Text>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.camera}>
            <CameraView
              ref={cameraRef}
              style={StyleSheet.absoluteFillObject}
              facing="front"
              onCameraReady={() => setCameraReady(true)}
            />
            {/* Face Overlay Guide */}
            <View style={styles.faceGuide}>
              <View style={styles.faceCircle} />
            </View>
          </View>
        )}
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        {capturedImage ? (
          livenessScore !== null ? (
            <View style={styles.successMessage}>
              <Ionicons name="checkmark-circle" size={24} color={COLORS.success} />
              <Text style={styles.successText}>Redirecting to home...</Text>
            </View>
          ) : (
            <View style={styles.buttonRow}>
              <TouchableOpacity style={styles.retakeButton} onPress={retakePicture}>
                <Ionicons name="refresh" size={20} color={COLORS.text} />
                <Text style={styles.retakeText}>Retake</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.submitButton}
                onPress={handleSubmit}
                disabled={isPending}
              >
                {isPending ? (
                  <ActivityIndicator color={COLORS.bg} size="small" />
                ) : (
                  <>
                    <Text style={styles.submitText}>Submit</Text>
                    <Ionicons name="checkmark" size={20} color={COLORS.bg} />
                  </>
                )}
              </TouchableOpacity>
            </View>
          )
        ) : (
          <TouchableOpacity
            style={styles.captureButton}
            onPress={takePicture}
            disabled={!cameraReady}
          >
            <View style={styles.captureButtonInner} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: Platform.select({ ios: 60, android: 40, default: 40 }),
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  progressContainer: {
    marginBottom: 24,
  },
  progressBar: {
    height: 4,
    backgroundColor: COLORS.card,
    borderRadius: 2,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.accent,
    borderRadius: 2,
  },
  progressText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  title: {
    fontSize: 28,
    fontWeight: '300',
    color: COLORS.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginBottom: 24,
  },
  cameraContainer: {
    flex: 1,
    marginHorizontal: 24,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: COLORS.card,
  },
  camera: {
    flex: 1,
  },
  faceGuide: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  faceCircle: {
    width: 250,
    height: 320,
    borderRadius: 125,
    borderWidth: 3,
    borderColor: COLORS.accent,
    borderStyle: 'dashed',
  },
  previewContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  scoreOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scoreText: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 16,
  },
  verifyingText: {
    fontSize: 14,
    color: COLORS.success,
    marginTop: 8,
  },
  controls: {
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: 'center',
  },
  captureButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: COLORS.text,
    padding: 4,
  },
  captureButtonInner: {
    flex: 1,
    borderRadius: 30,
    backgroundColor: COLORS.text,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 16,
    width: '100%',
  },
  retakeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  retakeText: {
    fontSize: 16,
    color: COLORS.text,
  },
  submitButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.text,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  submitText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.bg,
  },
  successMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  successText: {
    fontSize: 16,
    color: COLORS.success,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 48,
  },
  permissionTitle: {
    fontSize: 20,
    fontWeight: '500',
    color: COLORS.text,
    marginTop: 24,
    marginBottom: 12,
  },
  permissionText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  permissionButton: {
    backgroundColor: COLORS.text,
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  permissionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.bg,
  },
});
