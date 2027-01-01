import { AlertCircle, Clock, MapPin, RefreshCw } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';

import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import { api } from '@/services/api';
import type { AttendanceStatus } from '@/types/engineer';
import type { WorkerHistoryItem, WorkerHistoryResponse } from '@/types/worker';

function formatTime(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function WorkerHistoryScreen() {
  const { theme } = useTheme();
  const [records, setRecords] = useState<WorkerHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const statusBadge: Record<
    AttendanceStatus,
    { label: string; color: string; bg: string; border: string }
  > = {
    present: {
      label: 'Present',
      color: theme.successText,
      bg: theme.successSoft,
      border: theme.successBorder,
    },
    half_day: {
      label: 'Half Day',
      color: theme.warningText,
      bg: theme.warningSoft,
      border: theme.warningBorder,
    },
    absent: {
      label: 'Absent',
      color: theme.dangerText,
      bg: theme.dangerSoft,
      border: theme.dangerBorder,
    },
  };

  const fetchHistory = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMessage(null);

    try {
      const res = await api.get<WorkerHistoryResponse>('/worker/attendance');
      setRecords(res.data.attendance);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Unable to load attendance history.';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory(false);
  }, [fetchHistory]);

  const presentCount = records.filter((r) => r.status === 'present').length;
  const halfDayCount = records.filter((r) => r.status === 'half_day').length;
  const absentCount = records.filter((r) => r.status === 'absent').length;

  if (loading && records.length === 0) {
    return (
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
        <Text style={{ color: theme.textSecondary, fontSize: 14 }}>
          Loading attendance history...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={{
        padding: spacing.lg,
        gap: spacing.lg,
        paddingBottom: spacing.xxxl,
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => fetchHistory(true)}
          tintColor={theme.primaryForeground}
          colors={[theme.primary]}
        />
      }
    >
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <SummaryTile label="Present" value={presentCount} color={theme.success} />
        <SummaryTile label="Half Day" value={halfDayCount} color={theme.warning} />
        <SummaryTile label="Absent" value={absentCount} color={theme.danger} />
      </View>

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
          <AlertCircle size={18} color={theme.danger} />
          <Text selectable style={{ color: theme.dangerText, fontSize: 13, flex: 1 }}>
            {errorMessage}
          </Text>
          <Pressable
            onPress={() => fetchHistory(true)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              paddingHorizontal: 8,
              paddingVertical: 5,
              borderRadius: radius.sm,
              backgroundColor: theme.surface,
              borderWidth: 1,
              borderColor: theme.dangerBorder,
            }}
          >
            <RefreshCw size={12} color={theme.danger} />
            <Text style={{ color: theme.danger, fontSize: 11, fontWeight: '700' }}>Retry</Text>
          </Pressable>
        </View>
      )}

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
          Attendance Records ({records.length})
        </Text>

        {records.length > 0 ? (
          records.map((item) => {
            const badge = statusBadge[item.status] ?? statusBadge.present;
            return (
              <View
                key={item._id}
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
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: spacing.sm,
                  }}
                >
                  <View style={{ gap: 2, flex: 1 }}>
                    <Text
                      style={{
                        color: theme.text,
                        fontSize: 16,
                        fontWeight: '700',
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {item.date}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <MapPin size={12} color={theme.textSecondary} />
                      <Text style={{ color: theme.textSecondary, fontSize: 13 }}>
                        {item.site?.name || 'Construction Site'}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: radius.pill,
                      backgroundColor: badge.bg,
                      borderWidth: 1,
                      borderColor: badge.border,
                    }}
                  >
                    <Text
                      style={{
                        color: badge.color,
                        fontSize: 11,
                        fontWeight: '700',
                        textTransform: 'uppercase',
                      }}
                    >
                      {badge.label}
                    </Text>
                  </View>
                </View>

                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    paddingTop: spacing.sm,
                    borderTopWidth: 1,
                    borderTopColor: theme.border,
                    gap: spacing.sm,
                  }}
                >
                  <View style={{ gap: 2 }}>
                    <Text style={{ color: theme.textSecondary, fontSize: 11 }}>Check-In</Text>
                    <Text
                      style={{
                        color: theme.text,
                        fontSize: 14,
                        fontWeight: '700',
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {formatTime(item.checkInTime)}
                    </Text>
                  </View>

                  <View style={{ gap: 2 }}>
                    <Text style={{ color: theme.textSecondary, fontSize: 11 }}>Check-Out</Text>
                    <Text
                      style={{
                        color: theme.text,
                        fontSize: 14,
                        fontWeight: '700',
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {formatTime(item.checkOutTime)}
                    </Text>
                  </View>

                  <View style={{ gap: 2, alignItems: 'flex-end' }}>
                    <Text style={{ color: theme.textSecondary, fontSize: 11 }}>
                      GPS Distance
                    </Text>
                    <Text
                      style={{
                        color: item.checkInLocation ? theme.success : theme.textSecondary,
                        fontSize: 14,
                        fontWeight: '700',
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {item.checkInLocation
                        ? `${item.checkInLocation.distanceMeters}m`
                        : 'Manual'}
                    </Text>
                  </View>
                </View>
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
              padding: spacing.xxl,
              alignItems: 'center',
              gap: spacing.sm,
            }}
          >
            <Clock size={28} color={theme.textSecondary} />
            <Text style={{ color: theme.text, fontSize: 15, fontWeight: '700' }}>
              No attendance records yet
            </Text>
            <Text style={{ color: theme.textSecondary, fontSize: 13, textAlign: 'center' }}>
              Check in from the My Site tab to start logging your shifts.
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function SummaryTile({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  const { theme } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: theme.surface,
        borderRadius: radius.md,
        borderCurve: 'continuous',
        borderWidth: 1,
        borderColor: theme.border,
        padding: spacing.md,
        alignItems: 'center',
        gap: 4,
      }}
    >
      <Text
        style={{
          color,
          fontSize: 22,
          fontWeight: '800',
          fontVariant: ['tabular-nums'],
        }}
      >
        {value}
      </Text>
      <Text style={{ color: theme.textSecondary, fontSize: 11, fontWeight: '600' }}>
        {label}
      </Text>
    </View>
  );
}
