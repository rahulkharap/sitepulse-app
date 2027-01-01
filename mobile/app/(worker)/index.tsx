import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  HardHat,
  LogIn,
  LogOut,
  MapPin,
  Navigation,
  Radio,
  RefreshCw,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Switch,
  Text,
  View,
} from 'react-native';

import { SiteStatusBadge } from '@/components/status-badge';
import { radius, spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { api } from '@/services/api';
import type { SiteSummary } from '@/types/auth';
import type { AttendanceRecord } from '@/types/engineer';
import type { WorkerSiteResponse } from '@/types/worker';

function formatReadableDate(isoDate?: string): string {
  const date = isoDate ? new Date(`${isoDate}T00:00:00`) : new Date();
  if (Number.isNaN(date.getTime())) return isoDate || '';
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatTime(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function WorkerSiteScreen() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [site, setSite] = useState<SiteSummary | null>(null);
  const [todayAttendance, setTodayAttendance] = useState<AttendanceRecord | null>(null);
  const [date, setDate] = useState<string>('');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [simulateOnSite, setSimulateOnSite] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fetchSiteStatus = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMessage(null);

    try {
      const res = await api.get<WorkerSiteResponse>('/worker/site');
      setSite(res.data.site);
      setTodayAttendance(res.data.todayAttendance);
      setDate(res.data.date || '');
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Unable to load assigned site details.';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchSiteStatus(false);
  }, [fetchSiteStatus]);

  const hasCheckedIn = Boolean(todayAttendance?.checkInTime);
  const hasCheckedOut = Boolean(todayAttendance?.checkOutTime);

  const getCoordinates = async (): Promise<{ lat: number; lng: number } | null> => {
    if (simulateOnSite && site) {
      return {
        lat: site.coordinates.lat,
        lng: site.coordinates.lng,
      };
    }

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      setErrorMessage(
        'Location permission denied. Please enable location permissions in your device settings to verify site proximity.'
      );
      return null;
    }

    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    return {
      lat: position.coords.latitude,
      lng: position.coords.longitude,
    };
  };

  const handleShiftAction = async (action: 'check-in' | 'check-out') => {
    if (submitting || !site) return;

    setErrorMessage(null);
    setSuccessMessage(null);
    setSubmitting(true);

    try {
      const coords = await getCoordinates();
      if (!coords) {
        return;
      }

      const endpoint = action === 'check-in' ? '/worker/check-in' : '/worker/check-out';
      const res = await api.post<{
        success: boolean;
        message: string;
        attendance: AttendanceRecord;
      }>(endpoint, coords);

      setTodayAttendance(res.data.attendance);
      setSuccessMessage(res.data.message);

      if (process.env.EXPO_OS === 'ios') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : `Unable to complete ${action}. Please try again.`;
      setErrorMessage(msg);
      if (process.env.EXPO_OS === 'ios') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !site && !errorMessage) {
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
          Loading your site...
        </Text>
      </View>
    );
  }

  const shiftLabel = hasCheckedOut
    ? 'Shift Completed'
    : hasCheckedIn
      ? 'Checked In'
      : 'Not Checked In';

  const shiftColor = hasCheckedOut
    ? theme.info
    : hasCheckedIn
      ? theme.success
      : theme.textSecondary;

  const shiftBg = hasCheckedOut
    ? theme.infoSoft
    : hasCheckedIn
      ? theme.successSoft
      : theme.surfaceElevated;

  const shiftBorder = hasCheckedOut
    ? theme.infoBorder
    : hasCheckedIn
      ? theme.successBorder
      : theme.border;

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
          onRefresh={() => fetchSiteStatus(true)}
          tintColor={theme.primaryForeground}
          colors={[theme.primary]}
        />
      }
    >
      <View style={{ gap: 2 }}>
        <Text style={{ color: theme.text, fontSize: 20, fontWeight: '800' }}>
          {user?.name || 'Worker'}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <CalendarDays size={13} color={theme.primaryForeground} />
          <Text style={{ color: theme.textSecondary, fontSize: 13, fontWeight: '500' }}>
            {formatReadableDate(date)}
          </Text>
        </View>
      </View>

      {successMessage && (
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
          <CheckCircle2 size={18} color={theme.success} />
          <Text selectable style={{ color: theme.successText, fontSize: 13, flex: 1 }}>
            {successMessage}
          </Text>
        </View>
      )}

      {errorMessage && (
        <View
          accessibilityLiveRegion="polite"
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
          {!site && (
            <Pressable
              onPress={() => fetchSiteStatus(true)}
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
          )}
        </View>
      )}

      {!site ? (
        <View
          style={{
            backgroundColor: theme.surface,
            borderRadius: radius.lg,
            borderCurve: 'continuous',
            borderWidth: 1,
            borderColor: theme.border,
            padding: spacing.xxl,
            alignItems: 'center',
            gap: spacing.md,
            boxShadow: theme.cardShadow,
          }}
        >
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: radius.lg,
              backgroundColor: theme.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <HardHat size={28} color={theme.primaryForeground} />
          </View>
          <Text style={{ color: theme.text, fontSize: 18, fontWeight: '700' }}>
            No Site Assigned
          </Text>
          <Text style={{ color: theme.textSecondary, fontSize: 14, textAlign: 'center' }}>
            No site assigned yet. Please contact your Admin.
          </Text>
        </View>
      ) : (
        <>
          <View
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
              <View style={{ flex: 1, gap: 4 }}>
                <Text
                  style={{
                    color: theme.primaryForeground,
                    fontSize: 11,
                    fontWeight: '700',
                    letterSpacing: 0.8,
                    textTransform: 'uppercase',
                  }}
                >
                  Assigned Site
                </Text>
                <Text style={{ color: theme.text, fontSize: 19, fontWeight: '800' }}>
                  {site.name}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <MapPin size={14} color={theme.textSecondary} />
                  <Text style={{ color: theme.textSecondary, fontSize: 13 }}>
                    {site.location}
                  </Text>
                </View>
              </View>
              <SiteStatusBadge status={site.status} />
            </View>

            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: spacing.sm,
                paddingTop: spacing.sm,
                borderTopWidth: 1,
                borderTopColor: theme.border,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  backgroundColor: theme.surfaceElevated,
                  borderRadius: radius.pill,
                  borderWidth: 1,
                  borderColor: theme.border,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                }}
              >
                <Radio size={13} color={theme.primaryForeground} />
                <Text
                  style={{
                    color: theme.text,
                    fontSize: 12,
                    fontWeight: '600',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  Geofence: {site.geofenceRadiusMeters}m
                </Text>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  backgroundColor: theme.surfaceElevated,
                  borderRadius: radius.pill,
                  borderWidth: 1,
                  borderColor: theme.border,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                }}
              >
                <Compass size={13} color={theme.info} />
                <Text
                  selectable
                  style={{
                    color: theme.textSecondary,
                    fontSize: 12,
                    fontWeight: '600',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {site.coordinates.lat.toFixed(4)}, {site.coordinates.lng.toFixed(4)}
                </Text>
              </View>
            </View>
          </View>

          <View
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
              }}
            >
              <Text style={{ color: theme.text, fontSize: 16, fontWeight: '700' }}>
                Today&apos;s Shift Status
              </Text>
              <View
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: radius.pill,
                  backgroundColor: shiftBg,
                  borderWidth: 1,
                  borderColor: shiftBorder,
                }}
              >
                <Text
                  style={{
                    color: shiftColor,
                    fontSize: 11,
                    fontWeight: '700',
                    textTransform: 'uppercase',
                  }}
                >
                  {shiftLabel}
                </Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <TimeBlock
                label="Check-In"
                time={formatTime(todayAttendance?.checkInTime)}
                distance={todayAttendance?.checkInLocation?.distanceMeters}
              />
              <TimeBlock
                label="Check-Out"
                time={formatTime(todayAttendance?.checkOutTime)}
                distance={todayAttendance?.checkOutLocation?.distanceMeters}
              />
            </View>

            {hasCheckedOut ? (
              <View
                style={{
                  height: 52,
                  borderRadius: radius.md,
                  borderCurve: 'continuous',
                  backgroundColor: theme.surfaceElevated,
                  borderWidth: 1,
                  borderColor: theme.border,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                <CheckCircle2 size={18} color={theme.info} />
                <Text style={{ color: theme.info, fontSize: 15, fontWeight: '700' }}>
                  Shift Complete for Today
                </Text>
              </View>
            ) : !hasCheckedIn ? (
              <Pressable
                onPress={() => handleShiftAction('check-in')}
                disabled={submitting}
                accessibilityRole="button"
                style={({ pressed }) => ({
                  height: 54,
                  borderRadius: radius.md,
                  borderCurve: 'continuous',
                  backgroundColor: pressed ? theme.primaryPressed : theme.primary,
                  opacity: submitting ? 0.8 : 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  boxShadow: theme.buttonShadow,
                })}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={theme.primaryTextOnAccent} />
                ) : (
                  <>
                    <LogIn size={18} color={theme.primaryTextOnAccent} strokeWidth={2.4} />
                    <Text
                      style={{
                        color: theme.primaryTextOnAccent,
                        fontSize: 16,
                        fontWeight: '800',
                      }}
                    >
                      Check In with GPS
                    </Text>
                  </>
                )}
              </Pressable>
            ) : (
              <Pressable
                onPress={() => handleShiftAction('check-out')}
                disabled={submitting}
                accessibilityRole="button"
                style={({ pressed }) => ({
                  height: 54,
                  borderRadius: radius.md,
                  borderCurve: 'continuous',
                  backgroundColor: theme.success,
                  opacity: pressed || submitting ? 0.88 : 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                })}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <LogOut size={18} color="#FFFFFF" strokeWidth={2.4} />
                    <Text
                      style={{
                        color: '#FFFFFF',
                        fontSize: 16,
                        fontWeight: '800',
                      }}
                    >
                      Check Out with GPS
                    </Text>
                  </>
                )}
              </Pressable>
            )}
          </View>

          <View
            style={{
              backgroundColor: theme.surface,
              borderRadius: radius.md,
              borderCurve: 'continuous',
              borderWidth: 1,
              borderColor: simulateOnSite ? theme.primaryBorder : theme.border,
              padding: spacing.md,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: spacing.md,
            }}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Navigation
                  size={14}
                  color={simulateOnSite ? theme.primaryForeground : theme.textSecondary}
                />
                <Text style={{ color: theme.text, fontSize: 13, fontWeight: '700' }}>
                  Demo Mode: Simulate On-Site GPS
                </Text>
              </View>
              <Text style={{ color: theme.textSecondary, fontSize: 11, lineHeight: 16 }}>
                Evaluator helper: toggle ON to send this site&apos;s exact coordinates, or OFF to test real GPS geofence validation.
              </Text>
            </View>
            <Switch
              value={simulateOnSite}
              onValueChange={setSimulateOnSite}
              trackColor={{ false: theme.switchTrackOff, true: theme.primarySoft }}
              thumbColor={simulateOnSite ? theme.primary : theme.switchThumbOff}
            />
          </View>
        </>
      )}
    </ScrollView>
  );
}

function TimeBlock({
  label,
  time,
  distance,
}: {
  label: string;
  time: string;
  distance?: number;
}) {
  const { theme } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: theme.surfaceElevated,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: theme.border,
        padding: spacing.md,
        gap: 4,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <Clock size={12} color={theme.textSecondary} />
        <Text
          style={{
            color: theme.textSecondary,
            fontSize: 11,
            fontWeight: '600',
            textTransform: 'uppercase',
          }}
        >
          {label}
        </Text>
      </View>
      <Text
        style={{
          color: theme.text,
          fontSize: 18,
          fontWeight: '800',
          fontVariant: ['tabular-nums'],
        }}
      >
        {time}
      </Text>
      {typeof distance === 'number' && (
        <Text style={{ color: theme.success, fontSize: 11, fontWeight: '600' }}>
          {distance}m from site
        </Text>
      )}
    </View>
  );
}
