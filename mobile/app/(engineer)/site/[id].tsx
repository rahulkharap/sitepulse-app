import { Stack, useLocalSearchParams } from 'expo-router';
import {
  AlertCircle,
  ClipboardCheck,
  Package,
  TrendingUp,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from 'react-native';

import { AttendanceTab } from '@/components/engineer/attendance-tab';
import { MaterialsTab } from '@/components/engineer/materials-tab';
import { ProgressTab } from '@/components/engineer/progress-tab';
import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import { api } from '@/services/api';
import type { MaterialItem, ProgressUpdateSummary } from '@/types/admin';
import type {
  EngineerSite,
  EngineerSitesResponse,
  MaterialLogItem,
  SiteLogsResponse,
} from '@/types/engineer';

type WorkspaceTab = 'attendance' | 'progress' | 'materials';

const TABS: Array<{
  key: WorkspaceTab;
  label: string;
  Icon: React.ComponentType<{ size?: number; color?: string }>;
}> = [
  { key: 'attendance', label: 'Attendance', Icon: ClipboardCheck },
  { key: 'progress', label: 'Progress', Icon: TrendingUp },
  { key: 'materials', label: 'Materials', Icon: Package },
];

export default function EngineerSiteDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme } = useTheme();
  const siteId = id ?? '';

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('attendance');
  const [site, setSite] = useState<EngineerSite | null>(null);
  const [progressUpdates, setProgressUpdates] = useState<ProgressUpdateSummary[]>([]);
  const [materialLogs, setMaterialLogs] = useState<MaterialLogItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadWorkspaceData = useCallback(
    async (isRefresh = false) => {
      if (!siteId) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setErrorMessage(null);

      try {
        const [sitesRes, logsRes] = await Promise.all([
          api.get<EngineerSitesResponse>('/engineer/sites'),
          api.get<SiteLogsResponse>(`/engineer/sites/${siteId}/logs`),
        ]);

        const matchedSite = sitesRes.data.sites.find((s) => s._id === siteId) ?? null;
        if (!matchedSite) {
          setErrorMessage('You are not assigned to this site.');
        }
        setSite(matchedSite);
        setProgressUpdates(logsRes.data.progressUpdates);
        setMaterialLogs(logsRes.data.materialLogs);
      } catch (error) {
        const msg =
          error instanceof Error ? error.message : 'Unable to load site operations data.';
        setErrorMessage(msg);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [siteId]
  );

  useEffect(() => {
    loadWorkspaceData(false);
  }, [loadWorkspaceData]);

  const handleProgressSubmitted = (newProgress: number) => {
    setSite((prev) => (prev ? { ...prev, overallProgress: newProgress } : prev));
    loadWorkspaceData(true);
  };

  const handleMaterialsUpdated = (nextMaterials: MaterialItem[]) => {
    setSite((prev) => (prev ? { ...prev, materials: nextMaterials } : prev));
    loadWorkspaceData(true);
  };

  if (loading && !site) {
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
        <Stack.Screen options={{ title: 'Site Operations' }} />
        <ActivityIndicator size="large" color={theme.primaryForeground} />
        <Text style={{ color: theme.textSecondary, fontSize: 14 }}>
          Loading site workspace...
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Stack.Screen options={{ title: site?.name || 'Site Operations' }} />

      <View
        style={{
          backgroundColor: theme.surface,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.sm,
          borderBottomWidth: 1,
          borderBottomColor: theme.border,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: theme.surfaceElevated,
            borderRadius: radius.md,
            padding: 4,
            gap: 4,
            borderWidth: 1,
            borderColor: theme.border,
          }}
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            const Icon = tab.Icon;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingVertical: 9,
                  borderRadius: radius.sm,
                  backgroundColor: active ? theme.primary : 'transparent',
                }}
              >
                <Icon
                  size={14}
                  color={active ? theme.primaryTextOnAccent : theme.textSecondary}
                />
                <Text
                  style={{
                    color: active ? theme.primaryTextOnAccent : theme.textSecondary,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {errorMessage && !site ? (
        <View style={{ padding: spacing.xl }}>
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
          </View>
        </View>
      ) : (
        <>
          {activeTab === 'attendance' && (
            <AttendanceTab
              siteId={siteId}
              onUpdated={() => loadWorkspaceData(true)}
            />
          )}

          {activeTab === 'progress' && (
            <ProgressTab
              siteId={siteId}
              currentProgress={site?.overallProgress ?? 0}
              updates={progressUpdates}
              refreshing={refreshing}
              onRefresh={() => loadWorkspaceData(true)}
              onSubmitted={handleProgressSubmitted}
            />
          )}

          {activeTab === 'materials' && (
            <MaterialsTab
              siteId={siteId}
              materials={site?.materials ?? []}
              logs={materialLogs}
              refreshing={refreshing}
              onRefresh={() => loadWorkspaceData(true)}
              onUpdated={handleMaterialsUpdated}
            />
          )}
        </>
      )}
    </View>
  );
}
