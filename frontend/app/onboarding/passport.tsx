// app/onboarding/passport.tsx
// Passport Upload Screen (Front + Back)

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  ScrollView,
  Alert,
  Image,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCrossmintAuth } from '@crossmint/client-sdk-react-native-ui';
import * as ImagePicker from 'expo-image-picker';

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

export default function PassportScreen() {
  const { user } = useCrossmintAuth();
  const [frontImage, setFrontImage] = useState<string | null>(null);
  const [backImage, setBackImage] = useState<string | null>(null);
  const [uploadingFront, setUploadingFront] = useState(false);
  const [uploadingBack, setUploadingBack] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const pickImage = async (side: 'front' | 'back') => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Camera permission is required to take photos');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      const base64Data = `data:image/jpeg;base64,${result.assets[0].base64}`;
      
      if (side === 'front') {
        setFrontImage(base64Data);
        await uploadDocument('id-passport-front', base64Data, setUploadingFront);
      } else {
        setBackImage(base64Data);
        await uploadDocument('id-passport-back', base64Data, setUploadingBack);
      }
    }
  };

  const pickFromGallery = async (side: 'front' | 'back') => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Gallery permission is required to select photos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      const base64Data = `data:image/jpeg;base64,${result.assets[0].base64}`;
      
      if (side === 'front') {
        setFrontImage(base64Data);
        await uploadDocument('id-passport-front', base64Data, setUploadingFront);
      } else {
        setBackImage(base64Data);
        await uploadDocument('id-passport-back', base64Data, setUploadingBack);
      }
    }
  };

  const uploadDocument = async (
    documentType: string,
    data: string,
    setUploading: (v: boolean) => void
  ) => {
    setUploading(true);
    try {
      const response = await fetch(`${API_URL}/api/users/documents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user?.email,
          documentType,
          data,
        }),
      });

      const result = await response.json();
      if (!result.success) {
        Alert.alert('Error', result.error || 'Failed to upload document');
      }
    } catch (error) {
      console.error('Error uploading document:', error);
      Alert.alert('Error', 'Failed to upload document');
    } finally {
      setUploading(false);
    }
  };

  const showImageOptions = (side: 'front' | 'back') => {
    Alert.alert(
      'Select Image Source',
      'Choose how to capture your passport',
      [
        { text: 'Camera', onPress: () => pickImage(side) },
        { text: 'Gallery', onPress: () => pickFromGallery(side) },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleContinue = () => {
    if (!frontImage || !backImage) {
      Alert.alert('Error', 'Please upload both pages of your passport');
      return;
    }
    router.push('/onboarding/personal-info');
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Back Button */}
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>

        {/* Progress */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: '66%' }]} />
          </View>
          <Text style={styles.progressText}>Step 4 of 6</Text>
        </View>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Upload your passport</Text>
          <Text style={styles.subtitle}>
            Take clear photos of your passport's front and back pages
          </Text>
        </View>

        {/* Front Page Upload */}
        <View style={styles.uploadSection}>
          <Text style={styles.uploadLabel}>Front Page (Photo Page)</Text>
          <TouchableOpacity
            style={[styles.uploadBox, frontImage && styles.uploadBoxFilled]}
            onPress={() => showImageOptions('front')}
            disabled={uploadingFront}
          >
            {uploadingFront ? (
              <ActivityIndicator color={COLORS.accent} size="large" />
            ) : frontImage ? (
              <>
                <Image source={{ uri: frontImage }} style={styles.previewImage} />
                <View style={styles.uploadedBadge}>
                  <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
                  <Text style={styles.uploadedText}>Uploaded</Text>
                </View>
              </>
            ) : (
              <>
                <Ionicons name="camera-outline" size={48} color={COLORS.textSecondary} />
                <Text style={styles.uploadText}>Tap to capture front page</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Back Page Upload */}
        <View style={styles.uploadSection}>
          <Text style={styles.uploadLabel}>Back Page</Text>
          <TouchableOpacity
            style={[styles.uploadBox, backImage && styles.uploadBoxFilled]}
            onPress={() => showImageOptions('back')}
            disabled={uploadingBack}
          >
            {uploadingBack ? (
              <ActivityIndicator color={COLORS.accent} size="large" />
            ) : backImage ? (
              <>
                <Image source={{ uri: backImage }} style={styles.previewImage} />
                <View style={styles.uploadedBadge}>
                  <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
                  <Text style={styles.uploadedText}>Uploaded</Text>
                </View>
              </>
            ) : (
              <>
                <Ionicons name="camera-outline" size={48} color={COLORS.textSecondary} />
                <Text style={styles.uploadText}>Tap to capture back page</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Tips */}
        <View style={styles.tipsCard}>
          <Text style={styles.tipsTitle}>Tips for a good photo</Text>
          <View style={styles.tipRow}>
            <Ionicons name="sunny-outline" size={16} color={COLORS.accent} />
            <Text style={styles.tipText}>Good lighting, no glare</Text>
          </View>
          <View style={styles.tipRow}>
            <Ionicons name="scan-outline" size={16} color={COLORS.accent} />
            <Text style={styles.tipText}>All corners visible</Text>
          </View>
          <View style={styles.tipRow}>
            <Ionicons name="eye-outline" size={16} color={COLORS.accent} />
            <Text style={styles.tipText}>Text clearly readable</Text>
          </View>
        </View>

        {/* Continue Button */}
        <TouchableOpacity
          style={[
            styles.continueButton,
            (!frontImage || !backImage) && styles.continueButtonDisabled,
          ]}
          onPress={handleContinue}
          disabled={!frontImage || !backImage || isPending}
          activeOpacity={0.8}
        >
          {isPending ? (
            <ActivityIndicator color={COLORS.bg} size="small" />
          ) : (
            <>
              <Text style={styles.continueText}>Continue</Text>
              <Ionicons name="arrow-forward" size={20} color={COLORS.bg} />
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: Platform.select({ ios: 60, android: 40, default: 40 }),
    paddingBottom: 40,
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  progressContainer: {
    marginBottom: 40,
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
  header: {
    marginBottom: 32,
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
    lineHeight: 24,
  },
  uploadSection: {
    marginBottom: 24,
  },
  uploadLabel: {
    fontSize: 14,
    color: COLORS.text,
    marginBottom: 12,
    fontWeight: '500',
  },
  uploadBox: {
    height: 180,
    backgroundColor: COLORS.card,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  uploadBoxFilled: {
    borderStyle: 'solid',
    borderColor: COLORS.success,
  },
  uploadText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 12,
  },
  previewImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  uploadedBadge: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  uploadedText: {
    fontSize: 12,
    color: COLORS.success,
  },
  tipsCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 16,
    marginBottom: 32,
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
    marginBottom: 12,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  tipText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  continueButton: {
    backgroundColor: COLORS.text,
    paddingVertical: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 'auto',
    gap: 8,
  },
  continueButtonDisabled: {
    opacity: 0.5,
  },
  continueText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.bg,
  },
});
