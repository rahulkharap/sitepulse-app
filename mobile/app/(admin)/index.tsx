import { Image } from 'expo-image';
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CalendarDays,
  MapPin,
  RefreshCw,
  TrendingUp,
  Users,
  X,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';

import { SiteStatusBadge } from '@/components/status-badge';
import { API_BASE_URL } from '@/constants/config';
import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import { api } from '@/services/api';
import type { AdminDashboardResponse, DashboardSiteSnapshot } from '@/types/admin';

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

export default function AdminDashboardScreen() {
  const { theme } = useTheme();
  const [data, setData] = useState<AdminDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<{ uri: string; title: string } | null>(null);

  const fetchDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMessage(null);

    try {
      const response = await api.get<AdminDashboardResponse>('/admin/dashboard');
      setData(response.data);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to load executive dashboard.';
      setErrorMessage(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard(false);
  }, [fetchDashboard]);

  if (loading && !data) {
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
          Loading site metrics...
        </Text>
      </View>
    );
  }

  const summary = data?.summary;
  const hasLowStock = (summary?.lowStockAlertCount ?? 0) > 0;

  return (
    <>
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
            onRefresh={() => fetchDashboard(true)}
            tintColor={theme.primaryForeground}
            colors={[theme.primary]}
          />
        }
      >
        {/* Date Header Strip */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <CalendarDays size={15} color={theme.primaryForeground} />
            <Text style={{ color: theme.textSecondary, fontSize: 13, fontWeight: '600' }}>
              {formatReadableDate(data?.date)}
            </Text>
          </View>
          <Text style={{ color: theme.placeholder, fontSize: 11, fontWeight: '500' }}>
            Pull to refresh
          </Text>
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
              onPress={() => fetchDashboard(Boolean(data))}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: radius.sm,
                backgroundColor: theme.surface,
                borderWidth: 1,
                borderColor: theme.dangerBorder,
              }}
            >
              <RefreshCw size={12} color={theme.danger} />
              <Text style={{ color: theme.danger, fontSize: 12, fontWeight: '700' }}>Retry</Text>
            </Pressable>
          </View>
        )}

        {/* 2x2 KPI Grid */}
        {summary && (
          <View style={{ gap: spacing.md }}>
            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <KpiCard
                label="Active Sites"
                value={String(summary.totalSites)}
                icon={<Building2 size={18} color={theme.primaryForeground} />}
                iconBg={theme.primarySoft}
              />
              <KpiCard
                label="Present Today"
                value={`${summary.presentToday} / ${summary.totalWorkers}`}
                icon={<Users size={18} color={theme.success} />}
                iconBg={theme.successSoft}
              />
            </View>
            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <KpiCard
                label="Low Stock Alerts"
                value={String(summary.lowStockAlertCount)}
                icon={
                  <AlertTriangle
                    size={18}
                    color={hasLowStock ? theme.danger : theme.success}
                  />
                }
                iconBg={hasLowStock ? theme.dangerSoft : theme.successSoft}
                highlightDanger={hasLowStock}
              />
              <KpiCard
                label="Avg. Progress"
                value={`${summary.averageProgress}%`}
                icon={<TrendingUp size={18} color={theme.info} />}
                iconBg={theme.infoSoft}
              />
            </View>
          </View>
        )}

        {/* Live Site Cards */}
        <View style={{ gap: spacing.md }}>
          <Text
            style={{
              color: theme.textSecondary,
              fontSize: 12,
              fontWeight: '700',
              letterSpacing: 0.8,
              textTransform: 'uppercase',
            }}
          >
            Live Site Snapshots ({data?.sites.length ?? 0})
          </Text>

          {data && data.sites.length > 0 ? (
            data.sites.map((snapshot) => (
              <SiteSnapshotCard
                key={snapshot.site._id}
                snapshot={snapshot}
                onOpenPhoto={(uri, title) => setPreviewPhoto({ uri, title })}
              />
            ))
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
              <Building2 size={28} color={theme.textSecondary} />
              <Text style={{ color: theme.text, fontSize: 15, fontWeight: '700' }}>
                No sites yet
              </Text>
              <Text style={{ color: theme.textSecondary, fontSize: 13, textAlign: 'center' }}>
                Go to the Sites tab to add your first construction site.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Full-Screen Photo Preview Modal */}
      <Modal
        visible={previewPhoto !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewPhoto(null)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(9, 9, 11, 0.94)',
            justifyContent: 'center',
            padding: spacing.lg,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: spacing.md,
              paddingHorizontal: spacing.xs,
            }}
          >
            <Text
              numberOfLines={1}
              style={{ color: '#FAFAFA', fontSize: 15, fontWeight: '700', flex: 1 }}
            >
              {previewPhoto?.title}
            </Text>
            <Pressable
              onPress={() => setPreviewPhoto(null)}
              hitSlop={10}
              accessibilityLabel="Close photo preview"
              style={{
                padding: 8,
                borderRadius: radius.pill,
                backgroundColor: '#1C1C21',
                borderWidth: 1,
                borderColor: '#27272A',
              }}
            >
              <X size={20} color="#FAFAFA" />
            </Pressable>
          </View>

          {previewPhoto && (
            <Image
              source={{ uri: previewPhoto.uri }}
              contentFit="contain"
              style={{ width: '100%', height: '72%', borderRadius: radius.lg }}
            />
          )}
        </View>
      </Modal>
    </>
  );
}

function KpiCard({
  label,
  value,
  icon,
  iconBg,
  highlightDanger = false,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  iconBg: string;
  highlightDanger?: boolean;
}) {
  const { theme } = useTheme();

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: highlightDanger ? theme.dangerSoft : theme.surface,
        borderRadius: radius.lg,
        borderCurve: 'continuous',
        borderWidth: 1,
        borderColor: highlightDanger ? theme.dangerBorder : theme.border,
        padding: spacing.lg,
        gap: spacing.md,
        boxShadow: theme.cardShadow,
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: radius.sm,
          backgroundColor: iconBg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {icon}
      </View>
      <View style={{ gap: 2 }}>
        <Text
          style={{
            color: highlightDanger ? theme.danger : theme.text,
            fontSize: 22,
            fontWeight: '800',
            fontVariant: ['tabular-nums'],
          }}
        >
          {value}
        </Text>
        <Text
          style={{
            color: highlightDanger ? theme.dangerText : theme.textSecondary,
            fontSize: 12,
            fontWeight: '600',
          }}
        >
          {label}
        </Text>
      </View>
    </View>
  );
}

function SiteSnapshotCard({
  snapshot,
  onOpenPhoto,
}: {
  snapshot: DashboardSiteSnapshot;
  onOpenPhoto: (uri: string, title: string) => void;
}) {
  const { theme } = useTheme();
  const { site, attendanceToday, latestProgressUpdate, materials } = snapshot;
  const clampedProgress = Math.min(Math.max(site.overallProgress, 0), 100);
  const fullPhotoUrl = latestProgressUpdate?.photoUrl
    ? `${API_BASE_URL}${latestProgressUpdate.photoUrl}`
    : null;

  return (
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
          <Text style={{ color: theme.text, fontSize: 17, fontWeight: '700' }}>
            {site.name}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <MapPin size={13} color={theme.textSecondary} />
            <Text style={{ color: theme.textSecondary, fontSize: 13 }}>{site.location}</Text>
          </View>
        </View>
        <SiteStatusBadge status={site.status} />
      </View>

      {/* Progress Bar */}
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: '600' }}>
            Overall Progress
          </Text>
          <Text
            style={{
              color: theme.primaryForeground,
              fontSize: 12,
              fontWeight: '700',
              fontVariant: ['tabular-nums'],
            }}
          >
            {clampedProgress}%
          </Text>
        </View>
        <View
          style={{
            height: 8,
            borderRadius: radius.pill,
            backgroundColor: theme.surfaceElevated,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              width: `${clampedProgress}%`,
              height: '100%',
              borderRadius: radius.pill,
              backgroundColor: site.status === 'delayed' ? theme.warning : theme.primary,
            }}
          />
        </View>
      </View>

      {/* Today's Attendance Pill */}
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: spacing.sm,
          backgroundColor: theme.surfaceElevated,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: theme.border,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
        }}
      >
        <Users size={14} color={theme.textSecondary} />
        <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: '600' }}>
          Today:
        </Text>
        <Text
          style={{
            color: theme.success,
            fontSize: 12,
            fontWeight: '700',
            fontVariant: ['tabular-nums'],
          }}
        >
          {attendanceToday.present + attendanceToday.halfDay} Present
        </Text>
        <Text style={{ color: theme.border }}>•</Text>
        <Text
          style={{
            color: attendanceToday.absent > 0 ? theme.danger : theme.textSecondary,
            fontSize: 12,
            fontWeight: '700',
            fontVariant: ['tabular-nums'],
          }}
        >
          {attendanceToday.absent} Absent
        </Text>
        <Text style={{ color: theme.border }}>•</Text>
        <Text
          style={{
            color: theme.text,
            fontSize: 12,
            fontWeight: '600',
            fontVariant: ['tabular-nums'],
          }}
        >
          {attendanceToday.total} Total
        </Text>
      </View>

      {/* Material Stock Pills */}
      {materials.length > 0 && (
        <View style={{ gap: 6 }}>
          <Text
            style={{
              color: theme.textSecondary,
              fontSize: 11,
              fontWeight: '700',
              letterSpacing: 0.6,
              textTransform: 'uppercase',
            }}
          >
            Material Stock
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {materials.map((mat) => {
              const isLow = mat.stock <= mat.minThreshold;
              return (
                <View
                  key={mat._id || mat.name}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                    paddingHorizontal: 9,
                    paddingVertical: 5,
                    borderRadius: radius.pill,
                    backgroundColor: isLow ? theme.dangerSoft : theme.surfaceElevated,
                    borderWidth: 1,
                    borderColor: isLow ? theme.dangerBorder : theme.border,
                  }}
                >
                  <Text
                    style={{
                      color: isLow ? theme.dangerText : theme.text,
                      fontSize: 12,
                      fontWeight: '600',
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {mat.name}: {mat.stock} {mat.unit}
                  </Text>
                  {isLow && (
                    <View
                      style={{
                        backgroundColor: theme.danger,
                        borderRadius: 4,
                        paddingHorizontal: 5,
                        paddingVertical: 1,
                      }}
                    >
                      <Text
                        style={{
                          color: '#FFFFFF',
                          fontSize: 9,
                          fontWeight: '800',
                          textTransform: 'uppercase',
                        }}
                      >
                        Low
                      </Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* Latest Progress Update Snippet */}
      {latestProgressUpdate ? (
        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: theme.border,
            paddingTop: spacing.md,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
          }}
        >
          <View style={{ flex: 1, gap: 3 }}>
            <Text
              style={{
                color: theme.textSecondary,
                fontSize: 10,
                fontWeight: '700',
                letterSpacing: 0.6,
                textTransform: 'uppercase',
              }}
            >
              Latest Update • {latestProgressUpdate.date}
            </Text>
            <Text
              numberOfLines={2}
              style={{ color: theme.text, fontSize: 14, fontWeight: '600' }}
            >
              {latestProgressUpdate.title}
            </Text>
            {latestProgressUpdate.description ? (
              <Text
                numberOfLines={2}
                style={{ color: theme.textSecondary, fontSize: 12 }}
              >
                {latestProgressUpdate.description}
              </Text>
            ) : null}
          </View>

          {fullPhotoUrl && (
            <Pressable
              onPress={() => onOpenPhoto(fullPhotoUrl, latestProgressUpdate.title)}
              accessibilityRole="button"
              accessibilityLabel="Preview progress photo"
            >
              <Image
                source={{ uri: fullPhotoUrl }}
                contentFit="cover"
                style={{
                  width: 60,
                  height: 60,
                  borderRadius: radius.sm,
                  borderWidth: 1,
                  borderColor: theme.border,
                }}
              />
            </Pressable>
          )}
        </View>
      ) : (
        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: theme.border,
            paddingTop: spacing.sm,
          }}
        >
          <Text style={{ color: theme.placeholder, fontSize: 12 }}>
            No progress updates posted yet.
          </Text>
        </View>
      )}
    </View>
  );
}
