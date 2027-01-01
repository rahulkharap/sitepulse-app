import * as Haptics from 'expo-haptics';
import { AlertCircle, CheckCircle2, MapPin, RefreshCw, Users } from 'lucide-react-native';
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
import type {
  AttendanceRecord,
  AttendanceStatus,
  SiteWorkersResponse,
  WorkerWithAttendance,
} from '@/types/engineer';

interface AttendanceTabProps {
  siteId: string;
  onUpdated?: () => void;
}

function formatTime(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function AttendanceTab({ siteId, onUpdated }: AttendanceTabProps) {
  const { theme } = useTheme();
  const [workers, setWorkers] = useState<WorkerWithAttendance[]>([]);
  const [date, setDate] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingWorkerId, setSavingWorkerId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const statusOptions: Array<{
    value: AttendanceStatus;
    label: string;
    color: string;
    softBg: string;
    borderColor: string;
    textColor: string;
    onSolidText: string;
  }> = [
    {
      value: 'present',
      label: 'Present',
      color: theme.success,
      softBg: theme.successSoft,
      borderColor: theme.successBorder,
      textColor: theme.successText,
      onSolidText: '#FFFFFF',
    },
    {
      value: 'half_day',
      label: 'Half Day',
      color: theme.warning,
      softBg: theme.warningSoft,
      borderColor: theme.warningBorder,
      textColor: theme.warningText,
      onSolidText: '#09090B',
    },
    {
      value: 'absent',
      label: 'Absent',
      color: theme.danger,
      softBg: theme.dangerSoft,
      borderColor: theme.dangerBorder,
      textColor: theme.dangerText,
      onSolidText: '#FFFFFF',
    },
  ];

  const fetchWorkers = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setErrorMessage(null);

      try {
        const res = await api.get<SiteWorkersResponse>(`/engineer/sites/${siteId}/workers`);
        setWorkers(res.data.workers);
        setDate(res.data.date);
      } catch (error) {
        const msg =
          error instanceof Error ? error.message : 'Unable to load assigned workers.';
        setErrorMessage(msg);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [siteId]
  );

  useEffect(() => {
    fetchWorkers(false);
  }, [fetchWorkers]);

  const handleMarkStatus = async (worker: WorkerWithAttendance, nextStatus: AttendanceStatus) => {
    if (savingWorkerId) return;

    const previousWorkers = workers;
    setSavingWorkerId(worker._id);
    setErrorMessage(null);
    setFeedback(null);

    setWorkers((prev) =>
      prev.map((w) => (w._id === worker._id ? { ...w, todayStatus: nextStatus } : w))
    );

    try {
      const res = await api.post<{ success: boolean; attendance: AttendanceRecord }>(
        `/engineer/sites/${siteId}/attendance`,
        { workerId: worker._id, status: nextStatus }
      );

      setWorkers((prev) =>
        prev.map((w) =>
          w._id === worker._id
            ? {
                ...w,
                todayStatus: res.data.attendance.status,
                todayAttendance: res.data.attendance,
              }
            : w
        )
      );

      if (process.env.EXPO_OS === 'ios') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }

      const label = statusOptions.find((s) => s.value === nextStatus)?.label || nextStatus;
      const msg = `${worker.name} marked ${label}.`;
      setFeedback(msg);
      setTimeout(() => setFeedback((cur) => (cur === msg ? null : cur)), 2500);
      onUpdated?.();
    } catch (error) {
      setWorkers(previousWorkers);
      const msg = error instanceof Error ? error.message : 'Unable to save attendance.';
      setErrorMessage(msg);
    } finally {
      setSavingWorkerId(null);
    }
  };

  if (loading && workers.length === 0) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.md,
          padding: spacing.xl,
        }}
      >
        <ActivityIndicator size="large" color={theme.primaryForeground} />
        <Text style={{ color: theme.textSecondary, fontSize: 14 }}>
          Loading daily roll-call...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{
        padding: spacing.lg,
        gap: spacing.md,
        paddingBottom: spacing.xxxl,
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => fetchWorkers(true)}
          tintColor={theme.primaryForeground}
          colors={[theme.primary]}
        />
      }
    >
      <Text
        style={{
          color: theme.textSecondary,
          fontSize: 12,
          fontWeight: '700',
          letterSpacing: 0.6,
          textTransform: 'uppercase',
        }}
      >
        Roll-Call • {date || 'Today'} ({workers.length})
      </Text>

      {feedback && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            backgroundColor: theme.successSoft,
            borderWidth: 1,
            borderColor: theme.successBorder,
            borderRadius: radius.md,
            padding: spacing.md,
          }}
        >
          <CheckCircle2 size={16} color={theme.success} />
          <Text style={{ color: theme.successText, fontSize: 13, flex: 1 }}>{feedback}</Text>
        </View>
      )}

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
          <AlertCircle size={16} color={theme.danger} />
          <Text selectable style={{ color: theme.dangerText, fontSize: 13, flex: 1 }}>
            {errorMessage}
          </Text>
          <Pressable
            onPress={() => fetchWorkers(true)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              paddingHorizontal: 8,
              paddingVertical: 4,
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

      {workers.length > 0 ? (
        workers.map((worker) => {
          const checkIn = worker.todayAttendance?.checkInLocation;
          const checkInTime = formatTime(worker.todayAttendance?.checkInTime);
          const isBusy = savingWorkerId === worker._id;

          const activeBadge = statusOptions.find((o) => o.value === worker.todayStatus);

          return (
            <View
              key={worker._id}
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
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: spacing.sm,
                }}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ color: theme.text, fontSize: 16, fontWeight: '700' }}>
                    {worker.name}
                  </Text>
                  <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
                    {worker.phone || worker.email}
                  </Text>
                </View>

                <View
                  style={{
                    paddingHorizontal: 9,
                    paddingVertical: 4,
                    borderRadius: radius.pill,
                    backgroundColor: activeBadge ? activeBadge.softBg : theme.surfaceElevated,
                    borderWidth: 1,
                    borderColor: activeBadge ? activeBadge.borderColor : theme.border,
                  }}
                >
                  <Text
                    style={{
                      color: activeBadge ? activeBadge.textColor : theme.textSecondary,
                      fontSize: 11,
                      fontWeight: '700',
                      textTransform: 'uppercase',
                    }}
                  >
                    {activeBadge ? activeBadge.label : 'Unmarked'}
                  </Text>
                </View>
              </View>

              {checkIn && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    backgroundColor: theme.successSoft,
                    borderRadius: radius.sm,
                    paddingHorizontal: 9,
                    paddingVertical: 6,
                  }}
                >
                  <MapPin size={13} color={theme.success} />
                  <Text style={{ color: theme.successText, fontSize: 12, fontWeight: '500' }}>
                    GPS check-in{checkInTime ? ` at ${checkInTime}` : ''} • {checkIn.distanceMeters}m from site
                  </Text>
                </View>
              )}

              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                {statusOptions.map((option) => {
                  const selected = worker.todayStatus === option.value;
                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => handleMarkStatus(worker, option.value)}
                      disabled={savingWorkerId !== null}
                      accessibilityRole="button"
                      style={({ pressed }) => ({
                        flex: 1,
                        paddingVertical: 10,
                        borderRadius: radius.md,
                        borderCurve: 'continuous',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: selected
                          ? option.color
                          : pressed
                            ? option.softBg
                            : theme.surfaceElevated,
                        borderWidth: 1,
                        borderColor: selected ? option.color : theme.border,
                      })}
                    >
                      {isBusy && selected ? (
                        <ActivityIndicator size="small" color={option.onSolidText} />
                      ) : (
                        <Text
                          style={{
                            color: selected ? option.onSolidText : option.textColor,
                            fontSize: 12,
                            fontWeight: '700',
                          }}
                        >
                          {option.label}
                        </Text>
                      )}
                    </Pressable>
                  );
                })}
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
          <Users size={28} color={theme.textSecondary} />
          <Text style={{ color: theme.text, fontSize: 15, fontWeight: '700' }}>
            No workers assigned
          </Text>
          <Text style={{ color: theme.textSecondary, fontSize: 13, textAlign: 'center' }}>
            Ask the Admin to assign workers to this site.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}
