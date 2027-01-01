import * as Haptics from 'expo-haptics';
import { Moon, Sun } from 'lucide-react-native';
import React from 'react';
import { Pressable } from 'react-native';

import { radius } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';

export function ThemeToggleButton() {
  const { theme, isDark, toggleTheme } = useTheme();

  const handlePress = async () => {
    if (process.env.EXPO_OS === 'ios') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    await toggleTheme();
  };

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      hitSlop={8}
      style={({ pressed }) => ({
        width: 34,
        height: 34,
        borderRadius: radius.sm,
        borderCurve: 'continuous',
        backgroundColor: pressed ? theme.primarySoft : theme.surfaceElevated,
        borderWidth: 1,
        borderColor: pressed ? theme.primaryBorder : theme.border,
        alignItems: 'center',
        justifyContent: 'center',
      })}
    >
      {isDark ? (
        <Sun size={16} color={theme.primaryForeground} strokeWidth={2.2} />
      ) : (
        <Moon size={16} color={theme.primaryForeground} strokeWidth={2.2} />
      )}
    </Pressable>
  );
}
