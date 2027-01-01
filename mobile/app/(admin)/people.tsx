import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import {
  AlertCircle,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  Plus,
  Trash2,
  Users,
} from 'lucide-react-native';
import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';

import { AddUserModal } from '@/components/AddUserModal';
import { RoleBadge } from '@/components/status-badge';
import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import { api } from '@/services/api';
import type { AdminUsersResponse } from '@/types/admin';
import type { User } from '@/types/auth';

type RoleFilter = 'all' | 'engineer' | 'worker';

const FILTERS: Array<{ value: RoleFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'engineer', label: 'Engineers' },
  { value: 'worker', label: 'Workers' },
];

export default function AdminPeopleScreen() {
  const { theme } = useTheme();
  const [users, setUsers] = useState<User[]>([]);
  const [filter, setFilter] = useState<RoleFilter>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [addUserVisible, setAddUserVisible] = useState(false);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const hasLoadedRef = useRef(false);

  const fetchUsers = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMessage(null);

    try {
      const response = await api.get<AdminUsersResponse>('/admin/users');
      setUsers(response.data.users);
      hasLoadedRef.current = true;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to load team members.';
      setErrorMessage(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchUsers(hasLoadedRef.current);
    }, [fetchUsers])
  );

  const confirmDeleteUser = (user: User) => {
    if (deletingUserId) return;
    Alert.alert(
      'Delete Team Member',
      `Are you sure you want to delete ${user.name}? They will be removed from all assigned sites.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingUserId(user._id);
            setErrorMessage(null);
            try {
              await api.delete(`/admin/users/${user._id}`);
              if (process.env.EXPO_OS === 'ios') {
                await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              }
              setUsers((prev) => prev.filter((item) => item._id !== user._id));
              showToast(`Deleted "${user.name}"`);
            } catch (error) {
              const message =
                error instanceof Error ? error.message : 'Unable to delete team member.';
              setErrorMessage(message);
            } finally {
              setDeletingUserId(null);
            }
          },
        },
      ]
    );
  };

  const filteredUsers =
    filter === 'all' ? users : users.filter((u) => u.role === filter);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast((current) => (current === message ? null : current)), 3500);
  };

  if (loading && users.length === 0) {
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
        <Text style={{ color: theme.textSecondary, fontSize: 14 }}>Loading team...</Text>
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
            onRefresh={() => fetchUsers(true)}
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
            <Text style={{ color: theme.text, fontSize: 22, fontWeight: '800' }}>People</Text>
            <Text
              style={{
                color: theme.textSecondary,
                fontSize: 13,
                fontVariant: ['tabular-nums'],
              }}
            >
              {users.length} team member{users.length === 1 ? '' : 's'}
            </Text>
          </View>

          <Pressable
            onPress={() => setAddUserVisible(true)}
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
              Add User
            </Text>
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          {FILTERS.map((item) => {
            const active = filter === item.value;
            return (
              <Pressable
                key={item.value}
                onPress={() => setFilter(item.value)}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: radius.pill,
                  borderWidth: 1,
                  borderColor: active ? theme.primaryBorder : theme.border,
                  backgroundColor: active ? theme.primarySoft : theme.surface,
                }}
              >
                <Text
                  style={{
                    color: active ? theme.primaryForeground : theme.textSecondary,
                    fontSize: 13,
                    fontWeight: '700',
                  }}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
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

        {filteredUsers.length > 0 ? (
          filteredUsers.map((user) => {
            const assignedLabel =
              user.role === 'engineer'
                ? user.assignedSites.length > 0
                  ? user.assignedSites.map((s) => s.name).join(', ')
                  : 'No sites assigned'
                : user.assignedSite
                  ? user.assignedSite.name
                  : 'Unassigned';

            return (
              <View
                key={user._id}
                style={{
                  backgroundColor: theme.surface,
                  borderRadius: radius.lg,
                  borderCurve: 'continuous',
                  borderWidth: 1,
                  borderColor: theme.border,
                  padding: spacing.lg,
                  gap: spacing.sm,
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
                  <Text
                    style={{
                      color: theme.text,
                      fontSize: 16,
                      fontWeight: '700',
                      flex: 1,
                    }}
                  >
                    {user.name}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <RoleBadge role={user.role} />
                    <Pressable
                      onPress={() => confirmDeleteUser(user)}
                      disabled={deletingUserId !== null}
                      accessibilityRole="button"
                      accessibilityLabel={`Delete ${user.name}`}
                      hitSlop={8}
                      style={({ pressed }) => ({
                        width: 32,
                        height: 32,
                        borderRadius: radius.sm,
                        backgroundColor: pressed ? theme.dangerSoft : theme.surfaceElevated,
                        borderWidth: 1,
                        borderColor: pressed ? theme.dangerBorder : theme.border,
                        alignItems: 'center',
                        justifyContent: 'center',
                      })}
                    >
                      {deletingUserId === user._id ? (
                        <ActivityIndicator size="small" color={theme.danger} />
                      ) : (
                        <Trash2 size={15} color={theme.danger} />
                      )}
                    </Pressable>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Mail size={13} color={theme.textSecondary} />
                  <Text selectable style={{ color: theme.textSecondary, fontSize: 13 }}>
                    {user.email}
                  </Text>
                </View>

                {user.phone ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Phone size={13} color={theme.textSecondary} />
                    <Text selectable style={{ color: theme.textSecondary, fontSize: 13 }}>
                      {user.phone}
                    </Text>
                  </View>
                ) : null}

                <View
                  style={{
                    marginTop: 4,
                    paddingTop: spacing.sm,
                    borderTopWidth: 1,
                    borderTopColor: theme.border,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <MapPin size={13} color={theme.primaryForeground} />
                  <Text
                    style={{
                      color: theme.text,
                      fontSize: 12,
                      fontWeight: '600',
                      flex: 1,
                    }}
                  >
                    {assignedLabel}
                  </Text>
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
              No matching users
            </Text>
            <Text style={{ color: theme.textSecondary, fontSize: 13, textAlign: 'center' }}>
              {filter === 'all'
                ? 'Tap "+ Add User" to onboard an engineer or worker.'
                : 'Switch filter chips or add a new team member.'}
            </Text>
          </View>
        )}
      </ScrollView>

      <AddUserModal
        visible={addUserVisible}
        onClose={() => setAddUserVisible(false)}
        onCreated={async (newUser) => {
          showToast(`Created ${newUser.role} "${newUser.name}"`);
          await fetchUsers(true);
        }}
      />
    </>
  );
}
