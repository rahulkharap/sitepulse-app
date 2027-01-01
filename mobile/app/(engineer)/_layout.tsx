import { Stack } from 'expo-router';
import React from 'react';

import { HeaderActions } from '@/components/header-actions';
import { useTheme } from '@/context/ThemeContext';

export default function EngineerLayout() {
  const { theme } = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: theme.surface,
        },
        headerTintColor: theme.text,
        headerTitleStyle: {
          fontWeight: '700',
          fontSize: 18,
        },
        headerShadowVisible: false,
        contentStyle: {
          backgroundColor: theme.background,
          borderTopWidth: 1,
          borderTopColor: theme.border,
        },
        headerRight: () => <HeaderActions />,
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: 'My Sites',
        }}
      />
      <Stack.Screen
        name="site/[id]"
        options={{
          title: 'Site Operations',
        }}
      />
    </Stack>
  );
}
