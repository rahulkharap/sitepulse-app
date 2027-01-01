import * as Haptics from 'expo-haptics';
import { AlertCircle, CheckCircle2, Info, UserMinus, UserPlus, X } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';

import { RoleBadge } from '@/components/status-badge';
import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import { api } from '@/services/api';
import type { AdminSite } from '@/types/admin';
import type { User } from '@/types/auth';

interface AssignStaffModalProps {
  visible: boolean;
  site: AdminSite | null;
  users: User[];
  onClose: () => void;
  onAssigned: (message: string) => void;
}

export function AssignStaffModal({
  visible,
  site,
  users,
  onClose,
  onAssigned,
}: AssignStaffModalProps) {
  const { theme } = useTheme();
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!site) return null;

  const engineers = users.filter((u) => u.role === 'engineer');
  const workers = users.filter((u) => u.role === 'worker');

  const assignedEngineerIds = new Set(site.engineers.map((e) => e._id));
  const assignedWorkerIds = new Set(site.workers.map((w) => w._id));

  const handleAssign = async (user: User) => {
    if (busyUserId) return;
    setBusyUserId(user._id);
    setFeedback(null);

    try {
      const response = await api.patch<{
        success: boolean;
        message: string;
      }>(`/admin/sites/${site._id}/assign`, {
        userId: user._id,
      });

      if (process.env.EXPO_OS === 'ios') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      setFeedback({ type: 'success', text: response.data.message });
      onAssigned(response.data.message);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to assign staff member.';
      setFeedback({ type: 'error', text: message });
    } finally {
      setBusyUserId(null);
    }
  };

  const handleRevoke = async (user: User) => {
    if (busyUserId) return;
    setBusyUserId(user._id);
    setFeedback(null);

    try {
      const response = await api.patch<{
        success: boolean;
        message: string;
      }>(`/admin/sites/${site._id}/unassign`, {
        userId: user._id,
      });

      if (process.env.EXPO_OS === 'ios') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }

      setFeedback({ type: 'success', text: response.data.message });
      onAssigned(response.data.message);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to revoke staff member.';
      setFeedback({ type: 'error', text: message });
    } finally {
      setBusyUserId(null);
    }
  };

  const handleClose = () => {
    if (busyUserId) return;
    setFeedback(null);
    onClose();
  };

  const renderUserRow = (user: User) => {
    const isAlreadyHere =
      user.role === 'engineer'
        ? assignedEngineerIds.has(user._id)
        : assignedWorkerIds.has(user._id);

    const otherWorkerSite =
      user.role === 'worker' && user.assignedSite && user.assignedSite._id !== site._id
        ? user.assignedSite.name
        : null;

    const isBusy = busyUserId === user._id;

    return (
      <View
        key={user._id}
        style={{
          backgroundColor: theme.surfaceElevated,
          borderRadius: radius.md,
          borderCurve: 'continuous',
          borderWidth: 1,
          borderColor: isAlreadyHere ? theme.successBorder : theme.border,
          padding: spacing.md,
          gap: spacing.sm,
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
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ color: theme.text, fontSize: 15, fontWeight: '700' }}>
              {user.name}
            </Text>
            <Text style={{ color: theme.textSecondary, fontSize: 12 }}>{user.email}</Text>
          </View>
          <RoleBadge role={user.role} />
        </View>

        {otherWorkerSite && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              backgroundColor: theme.warningSoft,
              paddingHorizontal: 8,
              paddingVertical: 6,
              borderRadius: radius.sm,
            }}
          >
            <Info size={13} color={theme.warning} />
            <Text style={{ color: theme.warningText, fontSize: 11, flex: 1 }}>
              Currently at {otherWorkerSite}. Assigning moves them to {site.name}.
            </Text>
          </View>
        )}

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            minWidth: 0,
          }}
        >
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={{
              color: theme.textSecondary,
              fontSize: 11,
              flex: 1,
              marginRight: 8,
            }}
          >
            {user.role === 'engineer'
              ? `Assigned to ${user.assignedSites.length} site${user.assignedSites.length === 1 ? '' : 's'}`
              : user.assignedSite
                ? `Active site: ${user.assignedSite.name}`
                : 'Unassigned'}
          </Text>

          {isAlreadyHere ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                flexShrink: 0,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <CheckCircle2 size={14} color={theme.success} />
                <Text style={{ color: theme.success, fontSize: 12, fontWeight: '700' }}>
                  Assigned
                </Text>
              </View>
              <Pressable
                onPress={() => handleRevoke(user)}
                disabled={busyUserId !== null}
                accessibilityRole="button"
                accessibilityLabel={`Revoke ${user.name} from ${site.name}`}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: radius.sm,
                  backgroundColor: theme.dangerSoft,
                  opacity: pressed ? 0.72 : 1,
                  borderWidth: 1,
                  borderColor: theme.dangerBorder,
                })}
              >
                {isBusy ? (
                  <ActivityIndicator size="small" color={theme.danger} />
                ) : (
                  <>
                    <UserMinus size={13} color={theme.danger} />
                    <Text
                      style={{
                        color: theme.dangerText,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      Revoke
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={() => handleAssign(user)}
              disabled={busyUserId !== null}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                flexShrink: 0,
                paddingHorizontal: 12,
                paddingVertical: 7,
                borderRadius: radius.sm,
                backgroundColor: pressed ? theme.primaryPressed : theme.primary,
              })}
            >
              {isBusy ? (
                <ActivityIndicator size="small" color={theme.primaryTextOnAccent} />
              ) : (
                <>
                  <UserPlus size={13} color={theme.primaryTextOnAccent} />
                  <Text
                    style={{
                      color: theme.primaryTextOnAccent,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {otherWorkerSite ? 'Reassign' : 'Assign'}
                  </Text>
                </>
              )}
            </Pressable>
          )}
        </View>
      </View>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: theme.overlay,
          justifyContent: 'flex-end',
        }}
      >
        <View
          style={{
            backgroundColor: theme.surface,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            borderCurve: 'continuous',
            borderTopWidth: 1,
            borderColor: theme.border,
            maxHeight: '88%',
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: spacing.xl,
              paddingVertical: spacing.lg,
              borderBottomWidth: 1,
              borderBottomColor: theme.border,
            }}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: theme.text, fontSize: 18, fontWeight: '700' }}>
                Assign Staff
              </Text>
              <Text style={{ color: theme.primaryForeground, fontSize: 13, fontWeight: '600' }}>
                {site.name}
              </Text>
            </View>
            <Pressable onPress={handleClose} hitSlop={8} accessibilityLabel="Close modal">
              <X size={22} color={theme.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={{
              padding: spacing.xl,
              gap: spacing.lg,
              paddingBottom: spacing.xxxl,
            }}
          >
            {feedback && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.sm,
                  backgroundColor:
                    feedback.type === 'success' ? theme.successSoft : theme.dangerSoft,
                  borderWidth: 1,
                  borderColor:
                    feedback.type === 'success' ? theme.successBorder : theme.dangerBorder,
                  borderRadius: radius.md,
                  padding: spacing.md,
                }}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 size={18} color={theme.success} />
                ) : (
                  <AlertCircle size={18} color={theme.danger} />
                )}
                <Text
                  selectable
                  style={{
                    color: feedback.type === 'success' ? theme.successText : theme.dangerText,
                    fontSize: 13,
                    flex: 1,
                  }}
                >
                  {feedback.text}
                </Text>
              </View>
            )}

            <View style={{ gap: spacing.sm }}>
              <Text
                style={{
                  color: theme.textSecondary,
                  fontSize: 12,
                  fontWeight: '700',
                  letterSpacing: 0.6,
                  textTransform: 'uppercase',
                }}
              >
                Site Engineers ({engineers.length}) — Multi-site allowed
              </Text>
              {engineers.length > 0 ? (
                engineers.map(renderUserRow)
              ) : (
                <Text style={{ color: theme.textSecondary, fontSize: 13 }}>
                  No engineers found. Create one in the People tab.
                </Text>
              )}
            </View>

            <View style={{ gap: spacing.sm }}>
              <Text
                style={{
                  color: theme.textSecondary,
                  fontSize: 12,
                  fontWeight: '700',
                  letterSpacing: 0.6,
                  textTransform: 'uppercase',
                }}
              >
                Workers ({workers.length}) — One active site at a time
              </Text>
              {workers.length > 0 ? (
                workers.map(renderUserRow)
              ) : (
                <Text style={{ color: theme.textSecondary, fontSize: 13 }}>
                  No workers found. Create one in the People tab.
                </Text>
              )}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
