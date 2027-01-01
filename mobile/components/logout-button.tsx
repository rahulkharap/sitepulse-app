import * as Haptics from 'expo-haptics';
import { LogOut } from 'lucide-react-native';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';

import { radius } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';

export function LogoutButton() {
  const { logout } = useAuth();
  const { theme } = useTheme();
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      if (process.env.EXPO_OS === 'ios') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      await logout();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <Pressable
      onPress={handleLogout}
      accessibilityRole="button"
      accessibilityLabel="Log out"
      hitSlop={8}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 10,
        height: 34,
        borderRadius: radius.sm,
        borderCurve: 'continuous',
        backgroundColor: pressed ? theme.dangerSoft : theme.surfaceElevated,
        borderWidth: 1,
        borderColor: pressed ? theme.dangerBorder : theme.border,
      })}
    >
      {signingOut ? (
        <ActivityIndicator size="small" color={theme.danger} />
      ) : (
        <>
          <LogOut size={14} color={theme.text} />
          <Text
            style={{
              color: theme.text,
              fontSize: 12,
              fontWeight: '600',
            }}
          >
            Logout
          </Text>
        </>
      )}
    </Pressable>
  );
}
