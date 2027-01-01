import React from 'react';
import { View } from 'react-native';

import { LogoutButton } from '@/components/logout-button';
import { ThemeToggleButton } from '@/components/ThemeToggleButton';

export function HeaderActions() {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginRight: 12,
      }}
    >
      <ThemeToggleButton />
      <LogoutButton />
    </View>
  );
}
