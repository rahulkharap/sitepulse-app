import React from 'react';
import { ScrollView, Text, View } from 'react-native';

import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';

interface PlaceholderScreenProps {
  badge: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  details?: Array<{ label: string; value: string }>;
  children?: React.ReactNode;
}

export function PlaceholderScreen({
  badge,
  title,
  subtitle,
  icon,
  details,
  children,
}: PlaceholderScreenProps) {
  const { theme } = useTheme();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={{
        padding: spacing.lg,
        gap: spacing.lg,
        paddingBottom: spacing.xxxl,
      }}
    >
      <View
        style={{
          backgroundColor: theme.surface,
          borderRadius: radius.lg,
          borderCurve: 'continuous',
          borderWidth: 1,
          borderColor: theme.border,
          padding: spacing.xl,
          gap: spacing.md,
          boxShadow: theme.cardShadow,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: radius.md,
              borderCurve: 'continuous',
              backgroundColor: theme.primarySoft,
              borderWidth: 1,
              borderColor: theme.primaryBorder,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {icon}
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text
              style={{
                color: theme.primaryForeground,
                fontSize: 11,
                fontWeight: '700',
                letterSpacing: 1,
                textTransform: 'uppercase',
              }}
            >
              {badge}
            </Text>
            <Text
              style={{
                color: theme.text,
                fontSize: 20,
                fontWeight: '700',
              }}
            >
              {title}
            </Text>
          </View>
        </View>

        <Text
          style={{
            color: theme.textSecondary,
            fontSize: 14,
            lineHeight: 20,
          }}
        >
          {subtitle}
        </Text>

        {details && details.length > 0 && (
          <View
            style={{
              marginTop: spacing.xs,
              borderTopWidth: 1,
              borderTopColor: theme.border,
              paddingTop: spacing.md,
              gap: spacing.sm,
            }}
          >
            {details.map((item) => (
              <View
                key={item.label}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: spacing.md,
                }}
              >
                <Text style={{ color: theme.textSecondary, fontSize: 13 }}>
                  {item.label}
                </Text>
                <Text
                  selectable
                  style={{
                    color: theme.text,
                    fontSize: 13,
                    fontWeight: '600',
                    flexShrink: 1,
                    textAlign: 'right',
                  }}
                >
                  {item.value}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {children}
    </ScrollView>
  );
}
