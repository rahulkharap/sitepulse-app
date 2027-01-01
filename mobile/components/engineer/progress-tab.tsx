import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Image as ImageIcon,
  Minus,
  Plus,
  Send,
  X,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { API_BASE_URL } from '@/constants/config';
import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import { api } from '@/services/api';
import type { ProgressUpdateSummary } from '@/types/admin';

interface SelectedPhoto {
  uri: string;
  name: string;
  type: string;
}

interface ProgressTabProps {
  siteId: string;
  currentProgress: number;
  updates: ProgressUpdateSummary[];
  refreshing: boolean;
  onRefresh: () => void;
  onSubmitted: (newProgress: number) => void;
}

function normalizePhotoAsset(asset: ImagePicker.ImagePickerAsset): SelectedPhoto {
  const rawMime = asset.mimeType?.toLowerCase() || '';
  let type = 'image/jpeg';
  let ext = '.jpg';

  if (rawMime === 'image/png' || asset.uri.toLowerCase().endsWith('.png')) {
    type = 'image/png';
    ext = '.png';
  } else if (rawMime === 'image/webp' || asset.uri.toLowerCase().endsWith('.webp')) {
    type = 'image/webp';
    ext = '.webp';
  }

  return {
    uri: asset.uri,
    name: asset.fileName || `progress-${Date.now()}${ext}`,
    type,
  };
}

export function ProgressTab({
  siteId,
  currentProgress,
  updates,
  refreshing,
  onRefresh,
  onSubmitted,
}: ProgressTabProps) {
  const { theme } = useTheme();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [progressValue, setProgressValue] = useState(String(currentProgress));
  const [photo, setPhoto] = useState<SelectedPhoto | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<{ uri: string; title: string } | null>(null);

  useEffect(() => {
    setProgressValue(String(currentProgress));
  }, [currentProgress]);

  const adjustProgress = (delta: number) => {
    const parsed = Number(progressValue);
    const base = Number.isFinite(parsed) ? parsed : currentProgress;
    const clamped = Math.min(Math.max(Math.round(base + delta), 0), 100);
    setProgressValue(String(clamped));
  };

  const handleTakePhoto = async () => {
    setErrorMessage(null);
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      setErrorMessage('Camera permission is required to take a site progress photo.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]) {
      setPhoto(normalizePhotoAsset(result.assets[0]));
    }
  };

  const handlePickFromGallery = async () => {
    setErrorMessage(null);
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      setErrorMessage('Photo library permission is required to attach a progress photo.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]) {
      setPhoto(normalizePhotoAsset(result.assets[0]));
    }
  };

  const handleSubmit = async () => {
    if (submitting) return;

    const cleanTitle = title.trim();
    const parsedProgress = Number(progressValue);

    if (!cleanTitle) {
      setErrorMessage('Please enter a progress update title.');
      return;
    }

    if (
      progressValue.trim() === '' ||
      !Number.isFinite(parsedProgress) ||
      parsedProgress < 0 ||
      parsedProgress > 100
    ) {
      setErrorMessage('Overall progress must be a number between 0 and 100.');
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('title', cleanTitle);
      formData.append('description', description.trim());
      formData.append('progressPercent', String(parsedProgress));

      if (photo) {
        formData.append('photo', {
          uri: photo.uri,
          name: photo.name,
          type: photo.type,
        } as unknown as Blob);
      }

      const res = await api.post<{
        success: boolean;
        overallProgress: number;
      }>(`/engineer/sites/${siteId}/progress`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (process.env.EXPO_OS === 'ios') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      setTitle('');
      setDescription('');
      setPhoto(null);
      setSuccessMessage(`Progress updated to ${res.data.overallProgress}%.`);
      onSubmitted(res.data.overallProgress);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Unable to submit progress update.';
      setErrorMessage(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const numericPreview = Number(progressValue);
  const clampedPreview = Number.isFinite(numericPreview)
    ? Math.min(Math.max(numericPreview, 0), 100)
    : 0;

  return (
    <>
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: spacing.lg,
          gap: spacing.lg,
          paddingBottom: spacing.xxxl,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primaryForeground}
            colors={[theme.primary]}
          />
        }
      >
        <View
          style={{
            backgroundColor: theme.surface,
            borderRadius: radius.lg,
            borderCurve: 'continuous',
            borderWidth: 1,
            borderColor: theme.border,
            padding: spacing.lg,
            gap: spacing.md,
            boxShadow: theme.cardShadow,
          }}
        >
          <Text style={{ color: theme.text, fontSize: 16, fontWeight: '700' }}>
            Post Daily Progress Update
          </Text>

          {successMessage && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
                backgroundColor: theme.successSoft,
                borderWidth: 1,
                borderColor: theme.successBorder,
                borderRadius: radius.md,
                padding: spacing.md,
              }}
            >
              <CheckCircle2 size={16} color={theme.success} />
              <Text style={{ color: theme.successText, fontSize: 13, flex: 1 }}>
                {successMessage}
              </Text>
            </View>
          )}

          {errorMessage && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
                backgroundColor: theme.dangerSoft,
                borderWidth: 1,
                borderColor: theme.dangerBorder,
                borderRadius: radius.md,
                padding: spacing.md,
              }}
            >
              <AlertCircle size={16} color={theme.danger} />
              <Text selectable style={{ color: theme.dangerText, fontSize: 13, flex: 1 }}>
                {errorMessage}
              </Text>
            </View>
          )}

          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Update title * (e.g. 7th Floor Slab Pour)"
            placeholderTextColor={theme.placeholder}
            editable={!submitting}
            style={{
              backgroundColor: theme.surfaceElevated,
              color: theme.text,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: theme.border,
              paddingHorizontal: spacing.md,
              paddingVertical: 12,
              fontSize: 14,
            }}
          />

          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Work completed, blockers, QA notes..."
            placeholderTextColor={theme.placeholder}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            editable={!submitting}
            style={{
              backgroundColor: theme.surfaceElevated,
              color: theme.text,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: theme.border,
              paddingHorizontal: spacing.md,
              paddingVertical: 12,
              fontSize: 14,
              minHeight: 84,
            }}
          />

          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text
                style={{
                  color: theme.textSecondary,
                  fontSize: 12,
                  fontWeight: '600',
                  textTransform: 'uppercase',
                  letterSpacing: 0.4,
                }}
              >
                Overall Progress %
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Pressable
                  onPress={() => adjustProgress(-5)}
                  style={{
                    padding: 7,
                    borderRadius: radius.sm,
                    backgroundColor: theme.surfaceElevated,
                    borderWidth: 1,
                    borderColor: theme.border,
                  }}
                >
                  <Minus size={14} color={theme.text} />
                </Pressable>
                <TextInput
                  value={progressValue}
                  onChangeText={setProgressValue}
                  keyboardType="number-pad"
                  maxLength={3}
                  style={{
                    width: 58,
                    textAlign: 'center',
                    backgroundColor: theme.surfaceElevated,
                    color: theme.primaryForeground,
                    borderRadius: radius.sm,
                    borderWidth: 1,
                    borderColor: theme.border,
                    paddingVertical: 6,
                    fontSize: 15,
                    fontWeight: '800',
                    fontVariant: ['tabular-nums'],
                  }}
                />
                <Pressable
                  onPress={() => adjustProgress(5)}
                  style={{
                    padding: 7,
                    borderRadius: radius.sm,
                    backgroundColor: theme.surfaceElevated,
                    borderWidth: 1,
                    borderColor: theme.border,
                  }}
                >
                  <Plus size={14} color={theme.text} />
                </Pressable>
              </View>
            </View>
            <View
              style={{
                height: 8,
                borderRadius: radius.pill,
                backgroundColor: theme.surfaceElevated,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  width: `${clampedPreview}%`,
                  height: '100%',
                  backgroundColor: theme.primary,
                  borderRadius: radius.pill,
                }}
              />
            </View>
          </View>

          <View style={{ gap: spacing.sm }}>
            <Text
              style={{
                color: theme.textSecondary,
                fontSize: 12,
                fontWeight: '600',
                textTransform: 'uppercase',
                letterSpacing: 0.4,
              }}
            >
              Photo Attachment (optional)
            </Text>

            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Pressable
                onPress={handleTakePhoto}
                disabled={submitting}
                style={({ pressed }) => ({
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingVertical: 11,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: pressed ? theme.primaryBorder : theme.border,
                  backgroundColor: pressed ? theme.primarySoft : theme.surfaceElevated,
                })}
              >
                <Camera size={16} color={theme.primaryForeground} />
                <Text style={{ color: theme.text, fontSize: 13, fontWeight: '600' }}>
                  Take Photo
                </Text>
              </Pressable>

              <Pressable
                onPress={handlePickFromGallery}
                disabled={submitting}
                style={({ pressed }) => ({
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingVertical: 11,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: pressed ? theme.primaryBorder : theme.border,
                  backgroundColor: pressed ? theme.primarySoft : theme.surfaceElevated,
                })}
              >
                <ImageIcon size={16} color={theme.primaryForeground} />
                <Text style={{ color: theme.text, fontSize: 13, fontWeight: '600' }}>
                  Gallery
                </Text>
              </Pressable>
            </View>

            {photo && (
              <View style={{ position: 'relative', alignSelf: 'flex-start', marginTop: 4 }}>
                <Image
                  source={{ uri: photo.uri }}
                  contentFit="cover"
                  style={{
                    width: 120,
                    height: 90,
                    borderRadius: radius.md,
                    borderWidth: 1,
                    borderColor: theme.primary,
                  }}
                />
                <Pressable
                  onPress={() => setPhoto(null)}
                  accessibilityLabel="Remove attached photo"
                  style={{
                    position: 'absolute',
                    top: -8,
                    right: -8,
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    backgroundColor: theme.danger,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <X size={14} color="#FFFFFF" />
                </Pressable>
              </View>
            )}
          </View>

          <Pressable
            onPress={handleSubmit}
            disabled={submitting}
            style={({ pressed }) => ({
              height: 48,
              borderRadius: radius.md,
              borderCurve: 'continuous',
              backgroundColor: pressed ? theme.primaryPressed : theme.primary,
              opacity: submitting ? 0.8 : 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              boxShadow: theme.buttonShadow,
            })}
          >
            {submitting ? (
              <ActivityIndicator size="small" color={theme.primaryTextOnAccent} />
            ) : (
              <>
                <Send size={16} color={theme.primaryTextOnAccent} />
                <Text
                  style={{
                    color: theme.primaryTextOnAccent,
                    fontSize: 14,
                    fontWeight: '800',
                  }}
                >
                  Submit Progress Update
                </Text>
              </>
            )}
          </Pressable>
        </View>

        <View style={{ gap: spacing.md }}>
          <Text
            style={{
              color: theme.textSecondary,
              fontSize: 12,
              fontWeight: '700',
              letterSpacing: 0.6,
              textTransform: 'uppercase',
            }}
          >
            Recent Updates ({updates.length})
          </Text>

          {updates.length > 0 ? (
            updates.map((update) => {
              const photoUrl = update.photoUrl ? `${API_BASE_URL}${update.photoUrl}` : null;
              return (
                <View
                  key={update._id}
                  style={{
                    backgroundColor: theme.surface,
                    borderRadius: radius.lg,
                    borderCurve: 'continuous',
                    borderWidth: 1,
                    borderColor: theme.border,
                    padding: spacing.lg,
                    gap: spacing.sm,
                    boxShadow: theme.cardShadow,
                  }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ color: theme.textSecondary, fontSize: 11, fontWeight: '600' }}>
                      {update.date} • {update.engineer?.name || 'Engineer'}
                    </Text>
                    <Text
                      style={{
                        color: theme.primaryForeground,
                        fontSize: 12,
                        fontWeight: '800',
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {update.progressPercent}%
                    </Text>
                  </View>

                  <Text style={{ color: theme.text, fontSize: 15, fontWeight: '700' }}>
                    {update.title}
                  </Text>

                  {update.description ? (
                    <Text style={{ color: theme.textSecondary, fontSize: 13, lineHeight: 19 }}>
                      {update.description}
                    </Text>
                  ) : null}

                  {photoUrl && (
                    <Pressable onPress={() => setPreviewPhoto({ uri: photoUrl, title: update.title })}>
                      <Image
                        source={{ uri: photoUrl }}
                        contentFit="cover"
                        style={{
                          width: '100%',
                          height: 170,
                          borderRadius: radius.md,
                          marginTop: 4,
                          borderWidth: 1,
                          borderColor: theme.border,
                        }}
                      />
                    </Pressable>
                  )}
                </View>
              );
            })
          ) : (
            <View
              style={{
                backgroundColor: theme.surface,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: theme.border,
                padding: spacing.xl,
                alignItems: 'center',
              }}
            >
              <Text style={{ color: theme.textSecondary, fontSize: 13 }}>
                No progress updates posted for this site yet.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      <Modal
        visible={previewPhoto !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewPhoto(null)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(9, 9, 11, 0.94)',
            justifyContent: 'center',
            padding: spacing.lg,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: spacing.md,
            }}
          >
            <Text
              numberOfLines={1}
              style={{ color: '#FAFAFA', fontSize: 15, fontWeight: '700', flex: 1 }}
            >
              {previewPhoto?.title}
            </Text>
            <Pressable
              onPress={() => setPreviewPhoto(null)}
              style={{
                padding: 8,
                borderRadius: radius.pill,
                backgroundColor: '#1C1C21',
                borderWidth: 1,
                borderColor: '#27272A',
              }}
            >
              <X size={20} color="#FAFAFA" />
            </Pressable>
          </View>
          {previewPhoto && (
            <Image
              source={{ uri: previewPhoto.uri }}
              contentFit="contain"
              style={{ width: '100%', height: '72%', borderRadius: radius.lg }}
            />
          )}
        </View>
      </Modal>
    </>
  );
}
