import { Image, type ImageStyle } from 'expo-image';
import { ImageOff } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, type StyleProp, View } from 'react-native';

import { radius } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import { resolvePhotoUri } from '@/utils/media';

interface ProgressPhotoProps {
  photoUrl?: string | null;
  onPress?: (resolvedUri: string) => void;
  style: StyleProp<ImageStyle>;
  iconSize?: number;
  accessibilityLabel?: string;
}

/**
 * Renders a progress photo (supports Base64 Data URIs, HTTP(S) URLs, and legacy `/uploads/...`).
 * Displays a clean `ImageOff` fallback tile when empty or if loading fails.
 */
export function ProgressPhoto({
  photoUrl,
  onPress,
  style,
  iconSize = 20,
  accessibilityLabel = 'Preview progress photo',
}: ProgressPhotoProps) {
  const { theme } = useTheme();
  const resolvedUri = resolvePhotoUri(photoUrl);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [resolvedUri]);

  if (!resolvedUri || hasError) {
    return (
      <View
        style={[
          {
            backgroundColor: theme.surfaceElevated,
            borderRadius: radius.sm,
            borderWidth: 1,
            borderColor: theme.border,
            alignItems: 'center',
            justifyContent: 'center',
          },
          style,
        ]}
      >
        <ImageOff size={iconSize} color={theme.textSecondary} />
      </View>
    );
  }

  const image = (
    <Image
      source={{ uri: resolvedUri }}
      contentFit="cover"
      onError={() => setHasError(true)}
      style={[
        {
          borderRadius: radius.sm,
          borderWidth: 1,
          borderColor: theme.border,
          backgroundColor: theme.surfaceElevated,
        },
        style,
      ]}
    />
  );

  if (!onPress) {
    return image;
  }

  return (
    <Pressable
      onPress={() => onPress(resolvedUri)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      {image}
    </Pressable>
  );
}
