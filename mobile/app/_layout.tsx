import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { spacing } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import type { UserRole } from '@/types/auth';

const ROLE_HOME: Record<UserRole, '/(admin)' | '/(engineer)' | '/(worker)'> = {
  admin: '/(admin)',
  engineer: '/(engineer)',
  worker: '/(worker)',
};

const ROLE_SEGMENT: Record<UserRole, string> = {
  admin: '(admin)',
  engineer: '(engineer)',
  worker: '(worker)',
};

function RootNavigator() {
  const { user, loading } = useAuth();
  const { theme, isDark } = useTheme();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const currentSegment = segments[0];
    const inLoginScreen = currentSegment === 'login';

    if (!user) {
      if (!inLoginScreen) {
        router.replace('/login');
      }
      return;
    }

    const expectedSegment = ROLE_SEGMENT[user.role];
    if (currentSegment !== expectedSegment) {
      router.replace(ROLE_HOME[user.role]);
    }
  }, [user, loading, segments, router]);

  // Gate routing on auth hydration so the wrong screen never flashes on cold start
  if (loading) {
    return (
      <>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <View
          style={{
            flex: 1,
            backgroundColor: theme.background,
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.md,
          }}
        >
          <ActivityIndicator size="large" color={theme.primaryForeground} />
          <Text style={{ color: theme.textSecondary, fontSize: 14, fontWeight: '500' }}>
            Loading SitePulse...
          </Text>
        </View>
      </>
    );
  }

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="login" options={{ animation: 'fade' }} />
        <Stack.Screen name="(admin)" options={{ animation: 'fade' }} />
        <Stack.Screen name="(engineer)" options={{ animation: 'fade' }} />
        <Stack.Screen name="(worker)" options={{ animation: 'fade' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
