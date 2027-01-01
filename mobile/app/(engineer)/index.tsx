import { useFocusEffect, useRouter } from 'expo-router';
import {
  AlertCircle,
  AlertTriangle,
  ChevronRight,
  HardHat,
  MapPin,
  RefreshCw,
  Users,
} from 'lucide-react-native';
import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';

import { SiteStatusBadge } from '@/components/status-badge';
import { radius, spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { api } from '@/services/api';
import type { EngineerSite, EngineerSitesResponse } from '@/types/engineer';

export default function EngineerSitesScreen() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const router = useRouter();
  const [sites, setSites] = useState<EngineerSite[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const hasLoadedRef = useRef(false);

  const fetchSites = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMessage(null);

    try {
      const res = await api.get<EngineerSitesResponse>('/engineer/sites');
      setSites(res.data.sites);
      hasLoadedRef.current = true;
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Unable to load assigned sites.';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchSites(hasLoadedRef.current);
    }, [fetchSites])
  );

  if (loading && sites.length === 0) {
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
          Loading your assigned sites...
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
          onRefresh={() => fetchSites(true)}
          tintColor={theme.primaryForeground}
          colors={[theme.primary]}
        />
      }
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          backgroundColor: theme.surface,
          borderRadius: radius.lg,
          borderCurve: 'continuous',
          borderWidth: 1,
          borderColor: theme.border,
          padding: spacing.lg,
          boxShadow: theme.cardShadow,
        }}
      >
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: radius.md,
            backgroundColor: theme.primarySoft,
            borderWidth: 1,
            borderColor: theme.primaryBorder,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <HardHat size={22} color={theme.primaryForeground} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: '600' }}>
            Site Engineer
          </Text>
          <Text style={{ color: theme.text, fontSize: 17, fontWeight: '700' }}>
            {user?.name || 'Engineer'}
          </Text>
        </View>
        <Text
          style={{
            color: theme.primaryForeground,
            fontSize: 12,
            fontWeight: '700',
            fontVariant: ['tabular-nums'],
          }}
        >
          {sites.length} Site{sites.length === 1 ? '' : 's'}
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
            onPress={() => fetchSites(Boolean(sites.length))}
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

      {sites.length > 0 ? (
        <View>
          {sites.map((site) => {
            const clamped = Math.min(Math.max(site.overallProgress, 0), 100);
            const presentCount = site.attendanceToday.present + site.attendanceToday.halfDay;

            return (
              <Pressable
                key={site._id}
                onPress={() => router.push(`/(engineer)/site/${site._id}`)}
                accessibilityRole="button"
                accessibilityLabel={`Open ${site.name}`}
                style={({ pressed }) => ({
                  backgroundColor: pressed ? theme.surfaceElevated : theme.surface,
                  borderRadius: 16,
                  borderCurve: 'continuous',
                  borderWidth: 1,
                  borderColor: theme.border,
                  padding: 16,
                  marginBottom: 14,
                  gap: spacing.md,
                  boxShadow: theme.cardShadow,
                })}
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
                        <Text style={{ color: theme.textSecondary, fontSize: 13 }}>
                          {site.location}
                        </Text>
                      </View>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <SiteStatusBadge status={site.status} />
                      <ChevronRight size={18} color={theme.textSecondary} />
                    </View>
                  </View>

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
                        {clamped}%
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
                          width: `${clamped}%`,
                          height: '100%',
                          borderRadius: radius.pill,
                          backgroundColor: site.status === 'delayed' ? theme.warning : theme.primary,
                        }}
                      />
                    </View>
                  </View>

                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 5,
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: radius.pill,
                        backgroundColor: theme.surfaceElevated,
                        borderWidth: 1,
                        borderColor: theme.border,
                      }}
                    >
                      <Users size={13} color={theme.success} />
                      <Text
                        style={{
                          color: theme.text,
                          fontSize: 12,
                          fontWeight: '600',
                          fontVariant: ['tabular-nums'],
                        }}
                      >
                        {presentCount}/{site.attendanceToday.total} Present Today
                      </Text>
                    </View>

                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 5,
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: radius.pill,
                        backgroundColor:
                          site.lowStockCount > 0 ? theme.dangerSoft : theme.surfaceElevated,
                        borderWidth: 1,
                        borderColor:
                          site.lowStockCount > 0 ? theme.dangerBorder : theme.border,
                      }}
                    >
                      <AlertTriangle
                        size={13}
                        color={site.lowStockCount > 0 ? theme.danger : theme.textSecondary}
                      />
                      <Text
                        style={{
                          color:
                            site.lowStockCount > 0 ? theme.dangerText : theme.textSecondary,
                          fontSize: 12,
                          fontWeight: '600',
                          fontVariant: ['tabular-nums'],
                        }}
                      >
                        {site.lowStockCount} Low Stock
                      </Text>
                    </View>
                  </View>
                </Pressable>
            );
          })}
        </View>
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
          <HardHat size={30} color={theme.textSecondary} />
          <Text style={{ color: theme.text, fontSize: 16, fontWeight: '700' }}>
            No sites assigned
          </Text>
          <Text style={{ color: theme.textSecondary, fontSize: 13, textAlign: 'center' }}>
            No sites assigned. Contact Admin.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}
