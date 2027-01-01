import { useFocusEffect } from 'expo-router';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  MapPin,
  Plus,
  Radio,
  UserPlus,
  Users,
  Wrench,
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

import { AddSiteModal } from '@/components/AddSiteModal';
import { AssignStaffModal } from '@/components/AssignStaffModal';
import { SiteStatusBadge } from '@/components/status-badge';
import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import { api } from '@/services/api';
import type { AdminSite, AdminSitesResponse, AdminUsersResponse } from '@/types/admin';
import type { User } from '@/types/auth';

export default function AdminSitesScreen() {
  const { theme } = useTheme();
  const [sites, setSites] = useState<AdminSite[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [addSiteVisible, setAddSiteVisible] = useState(false);
  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(null);
  const hasLoadedRef = useRef(false);

  const selectedSite = sites.find((s) => s._id === selectedSiteId) ?? null;

  const fetchData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMessage(null);

    try {
      const [sitesRes, usersRes] = await Promise.all([
        api.get<AdminSitesResponse>('/admin/sites'),
        api.get<AdminUsersResponse>('/admin/users'),
      ]);
      setSites(sitesRes.data.sites);
      setUsers(usersRes.data.users);
      hasLoadedRef.current = true;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to load sites and team members.';
      setErrorMessage(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchData(hasLoadedRef.current);
    }, [fetchData])
  );

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast((current) => (current === message ? null : current)), 3500);
  };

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
        <Text style={{ color: theme.textSecondary, fontSize: 14 }}>Loading sites...</Text>
      </View>
    );
  }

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
            onRefresh={() => fetchData(true)}
            tintColor={theme.primaryForeground}
            colors={[theme.primary]}
          />
        }
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.md,
          }}
        >
          <View style={{ gap: 2 }}>
            <Text style={{ color: theme.text, fontSize: 22, fontWeight: '800' }}>Sites</Text>
            <Text
              style={{
                color: theme.textSecondary,
                fontSize: 13,
                fontVariant: ['tabular-nums'],
              }}
            >
              {sites.length} total construction site{sites.length === 1 ? '' : 's'}
            </Text>
          </View>

          <Pressable
            onPress={() => setAddSiteVisible(true)}
            accessibilityRole="button"
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 14,
              paddingVertical: 10,
              borderRadius: radius.md,
              borderCurve: 'continuous',
              backgroundColor: pressed ? theme.primaryPressed : theme.primary,
              boxShadow: theme.buttonShadow,
            })}
          >
            <Plus size={16} color={theme.primaryTextOnAccent} strokeWidth={2.5} />
            <Text
              style={{
                color: theme.primaryTextOnAccent,
                fontSize: 13,
                fontWeight: '700',
              }}
            >
              Add Site
            </Text>
          </Pressable>
        </View>

        {toast && (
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
            <Text style={{ color: theme.successText, fontSize: 13, flex: 1 }}>{toast}</Text>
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
            <AlertCircle size={18} color={theme.danger} />
            <Text selectable style={{ color: theme.dangerText, fontSize: 13, flex: 1 }}>
              {errorMessage}
            </Text>
          </View>
        )}

        {sites.length > 0 ? (
          sites.map((site) => (
            <View
              key={site._id}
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
                    <Text style={{ color: theme.textSecondary, fontSize: 13 }}>
                      {site.location}
                    </Text>
                  </View>
                </View>
                <SiteStatusBadge status={site.status} />
              </View>

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                <InfoChip
                  icon={<Radio size={13} color={theme.primaryForeground} />}
                  text={`${site.geofenceRadiusMeters}m Geofence`}
                />
                <InfoChip
                  icon={<Users size={13} color={theme.info} />}
                  text={`${site.workers.length} Worker${site.workers.length === 1 ? '' : 's'}`}
                />
                <InfoChip
                  icon={<Wrench size={13} color={theme.success} />}
                  text={`${site.engineers.length} Engineer${site.engineers.length === 1 ? '' : 's'}`}
                />
              </View>

              <View
                style={{
                  backgroundColor: theme.surfaceElevated,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: theme.border,
                  padding: spacing.md,
                  gap: 4,
                }}
              >
                <Text
                  style={{
                    color: theme.textSecondary,
                    fontSize: 11,
                    fontWeight: '700',
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                  }}
                >
                  Assigned Engineers
                </Text>
                <Text style={{ color: theme.text, fontSize: 13, fontWeight: '500' }}>
                  {site.engineers.length > 0
                    ? site.engineers.map((e) => e.name).join(', ')
                    : 'No engineer assigned yet'}
                </Text>
              </View>

              <Pressable
                onPress={() => setSelectedSiteId(site._id)}
                accessibilityRole="button"
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  paddingVertical: 11,
                  borderRadius: radius.md,
                  borderCurve: 'continuous',
                  backgroundColor: pressed ? theme.surfaceElevated : theme.primarySoft,
                  borderWidth: 1,
                  borderColor: theme.primaryBorder,
                })}
              >
                <UserPlus size={16} color={theme.primaryForeground} />
                <Text
                  style={{
                    color: theme.primaryForeground,
                    fontSize: 14,
                    fontWeight: '700',
                  }}
                >
                  Assign Staff
                </Text>
              </Pressable>
            </View>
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
              No construction sites yet
            </Text>
            <Text style={{ color: theme.textSecondary, fontSize: 13, textAlign: 'center' }}>
              Tap &quot;+ Add Site&quot; to create your first site with GPS geofencing.
            </Text>
          </View>
        )}
      </ScrollView>

      <AddSiteModal
        visible={addSiteVisible}
        onClose={() => setAddSiteVisible(false)}
        onCreated={async (newSite) => {
          showToast(`Created "${newSite.name}"`);
          await fetchData(true);
        }}
      />

      <AssignStaffModal
        visible={selectedSite !== null}
        site={selectedSite}
        users={users}
        onClose={() => setSelectedSiteId(null)}
        onAssigned={async (message) => {
          showToast(message);
          await fetchData(true);
        }}
      />
    </>
  );
}

function InfoChip({ icon, text }: { icon: React.ReactNode; text: string }) {
  const { theme } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 9,
        paddingVertical: 5,
        borderRadius: radius.pill,
        backgroundColor: theme.surfaceElevated,
        borderWidth: 1,
        borderColor: theme.border,
      }}
    >
      {icon}
      <Text
        style={{
          color: theme.text,
          fontSize: 12,
          fontWeight: '600',
          fontVariant: ['tabular-nums'],
        }}
      >
        {text}
      </Text>
    </View>
  );
}
