import React from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useTheme } from '@/context/ThemeContext';

export default function IndexScreen() {
  const { theme } = useTheme();

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: theme.background,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <ActivityIndicator size="large" color={theme.primaryForeground} />
    </View>
  );
}
