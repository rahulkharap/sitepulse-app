import React from 'react';
import { Text, View } from 'react-native';

import { radius } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import type { UserRole } from '@/types/auth';

type SiteStatus = 'active' | 'delayed' | 'completed';

export function SiteStatusBadge({ status }: { status: SiteStatus }) {
  const { theme } = useTheme();

  const palette =
    status === 'delayed'
      ? {
          bg: theme.warningSoft,
          border: theme.warningBorder,
          text: theme.warningText,
          label: 'Delayed',
        }
      : status === 'completed'
        ? {
            bg: theme.infoSoft,
            border: theme.infoBorder,
            text: theme.info,
            label: 'Completed',
          }
        : {
            bg: theme.successSoft,
            border: theme.successBorder,
            text: theme.successText,
            label: 'Active',
          };

  return (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: radius.pill,
        backgroundColor: palette.bg,
        borderWidth: 1,
        borderColor: palette.border,
      }}
    >
      <Text
        style={{
          color: palette.text,
          fontSize: 11,
          fontWeight: '700',
          letterSpacing: 0.4,
          textTransform: 'uppercase',
        }}
      >
        {palette.label}
      </Text>
    </View>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  const { theme } = useTheme();
  const isEngineer = role === 'engineer';
  const color = isEngineer ? theme.primaryForeground : theme.info;
  const bg = isEngineer ? theme.primarySoft : theme.infoSoft;
  const border = isEngineer ? theme.primaryBorder : theme.infoBorder;

  return (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: radius.pill,
        backgroundColor: bg,
        borderWidth: 1,
        borderColor: border,
      }}
    >
      <Text
        style={{
          color,
          fontSize: 11,
          fontWeight: '700',
          letterSpacing: 0.4,
          textTransform: 'uppercase',
        }}
      >
        {isEngineer ? 'Engineer' : role === 'worker' ? 'Worker' : 'Admin'}
      </Text>
    </View>
  );
}
