import * as Haptics from 'expo-haptics';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Package,
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import { api } from '@/services/api';
import type { MaterialItem } from '@/types/admin';
import type { MaterialLogItem } from '@/types/engineer';

interface MaterialsTabProps {
  siteId: string;
  materials: MaterialItem[];
  logs: MaterialLogItem[];
  refreshing: boolean;
  onRefresh: () => void;
  onUpdated: (nextMaterials: MaterialItem[]) => void;
}

export function MaterialsTab({
  siteId,
  materials,
  logs,
  refreshing,
  onRefresh,
  onUpdated,
}: MaterialsTabProps) {
  const { theme } = useTheme();
  const [type, setType] = useState<'received' | 'used'>('received');
  const [materialName, setMaterialName] = useState('');
  const [unit, setUnit] = useState('');
  const [quantity, setQuantity] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSelectMaterial = (item: MaterialItem) => {
    setMaterialName(item.name);
    setUnit(item.unit);
    setErrorMessage(null);
  };

  const handleSubmit = async () => {
    if (submitting) return;

    const cleanName = materialName.trim();
    const cleanUnit = unit.trim();
    const qty = Number(quantity);

    if (!cleanName) {
      setErrorMessage('Material name is required.');
      return;
    }

    if (!Number.isFinite(qty) || qty <= 0) {
      setErrorMessage('Quantity must be a number greater than 0.');
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setSubmitting(true);

    try {
      const res = await api.post<{
        success: boolean;
        materials: MaterialItem[];
      }>(`/engineer/sites/${siteId}/materials`, {
        materialName: cleanName,
        unit: cleanUnit,
        type,
        quantity: qty,
        notes: notes.trim(),
      });

      if (process.env.EXPO_OS === 'ios') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      setQuantity('');
      setNotes('');
      setSuccessMessage(
        `${type === 'received' ? 'Received' : 'Used'} ${qty} ${cleanUnit || 'units'} of ${cleanName}.`
      );
      onUpdated(res.data.materials);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Unable to record material movement.';
      setErrorMessage(msg);
      if (process.env.EXPO_OS === 'ios') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1 }}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        padding: spacing.lg,
        gap: spacing.lg,
        paddingBottom: spacing.xxxl,
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={theme.primaryForeground}
          colors={[theme.primary]}
        />
      }
    >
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
          Current Stock ({materials.length})
        </Text>

        {materials.length > 0 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {materials.map((item) => {
              const isLow = item.stock <= item.minThreshold;
              return (
                <Pressable
                  key={item._id || item.name}
                  onPress={() => handleSelectMaterial(item)}
                  style={{
                    width: '48.5%',
                    backgroundColor: isLow ? theme.dangerSoft : theme.surface,
                    borderRadius: radius.md,
                    borderCurve: 'continuous',
                    borderWidth: 1,
                    borderColor: isLow ? theme.dangerBorder : theme.border,
                    padding: spacing.md,
                    gap: 6,
                  }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <Text
                      numberOfLines={1}
                      style={{
                        color: theme.text,
                        fontSize: 13,
                        fontWeight: '700',
                        flex: 1,
                      }}
                    >
                      {item.name}
                    </Text>
                    {isLow && (
                      <View
                        style={{
                          backgroundColor: theme.danger,
                          borderRadius: 4,
                          paddingHorizontal: 5,
                          paddingVertical: 2,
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
                          Low Stock
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text
                    style={{
                      color: isLow ? theme.danger : theme.primaryForeground,
                      fontSize: 19,
                      fontWeight: '800',
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {item.stock}{' '}
                    <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: '600' }}>
                      {item.unit}
                    </Text>
                  </Text>
                  <Text style={{ color: theme.placeholder, fontSize: 11 }}>
                    Min alert: {item.minThreshold} {item.unit}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View
            style={{
              backgroundColor: theme.surface,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: theme.border,
              padding: spacing.lg,
            }}
          >
            <Text style={{ color: theme.textSecondary, fontSize: 13 }}>
              No materials recorded yet. Receive stock below to add your first material.
            </Text>
          </View>
        )}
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
        <Text style={{ color: theme.text, fontSize: 16, fontWeight: '700' }}>
          Record Material Movement
        </Text>

        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Pressable
            onPress={() => {
              setType('received');
              setErrorMessage(null);
            }}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              paddingVertical: 11,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: type === 'received' ? theme.successBorder : theme.border,
              backgroundColor: type === 'received' ? theme.successSoft : theme.surfaceElevated,
            }}
          >
            <ArrowDownLeft
              size={16}
              color={type === 'received' ? theme.success : theme.textSecondary}
            />
            <Text
              style={{
                color: type === 'received' ? theme.successText : theme.textSecondary,
                fontSize: 13,
                fontWeight: '700',
              }}
            >
              Received (+)
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setType('used');
              setErrorMessage(null);
            }}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              paddingVertical: 11,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: type === 'used' ? theme.warningBorder : theme.border,
              backgroundColor: type === 'used' ? theme.warningSoft : theme.surfaceElevated,
            }}
          >
            <ArrowUpRight
              size={16}
              color={type === 'used' ? theme.warning : theme.textSecondary}
            />
            <Text
              style={{
                color: type === 'used' ? theme.warningText : theme.textSecondary,
                fontSize: 13,
                fontWeight: '700',
              }}
            >
              Used (-)
            </Text>
          </Pressable>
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
            <CheckCircle2 size={16} color={theme.success} />
            <Text style={{ color: theme.successText, fontSize: 13, flex: 1 }}>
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
            <AlertCircle size={16} color={theme.danger} />
            <Text selectable style={{ color: theme.dangerText, fontSize: 13, flex: 1 }}>
              {errorMessage}
            </Text>
          </View>
        )}

        {materials.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {materials.map((item) => {
              const selected = materialName.trim().toLowerCase() === item.name.toLowerCase();
              return (
                <Pressable
                  key={`chip-${item._id || item.name}`}
                  onPress={() => handleSelectMaterial(item)}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: radius.pill,
                    borderWidth: 1,
                    borderColor: selected ? theme.primaryBorder : theme.border,
                    backgroundColor: selected ? theme.primarySoft : theme.surfaceElevated,
                  }}
                >
                  <Text
                    style={{
                      color: selected ? theme.primaryForeground : theme.textSecondary,
                      fontSize: 12,
                      fontWeight: '600',
                    }}
                  >
                    {item.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <TextInput
            value={materialName}
            onChangeText={setMaterialName}
            placeholder="Material name *"
            placeholderTextColor={theme.placeholder}
            editable={!submitting}
            style={{
              flex: 2,
              backgroundColor: theme.surfaceElevated,
              color: theme.text,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: theme.border,
              paddingHorizontal: spacing.md,
              paddingVertical: 11,
              fontSize: 14,
            }}
          />
          <TextInput
            value={unit}
            onChangeText={setUnit}
            placeholder="Unit (bags)"
            placeholderTextColor={theme.placeholder}
            editable={!submitting}
            style={{
              flex: 1,
              backgroundColor: theme.surfaceElevated,
              color: theme.text,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: theme.border,
              paddingHorizontal: spacing.md,
              paddingVertical: 11,
              fontSize: 14,
            }}
          />
        </View>

        <TextInput
          value={quantity}
          onChangeText={setQuantity}
          placeholder="Quantity (> 0) *"
          placeholderTextColor={theme.placeholder}
          keyboardType="decimal-pad"
          editable={!submitting}
          style={{
            backgroundColor: theme.surfaceElevated,
            color: theme.text,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: theme.border,
            paddingHorizontal: spacing.md,
            paddingVertical: 11,
            fontSize: 14,
            fontVariant: ['tabular-nums'],
          }}
        />

        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="Notes (supplier batch, floor used on, etc.)"
          placeholderTextColor={theme.placeholder}
          editable={!submitting}
          style={{
            backgroundColor: theme.surfaceElevated,
            color: theme.text,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: theme.border,
            paddingHorizontal: spacing.md,
            paddingVertical: 11,
            fontSize: 14,
          }}
        />

        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={({ pressed }) => ({
            height: 48,
            borderRadius: radius.md,
            borderCurve: 'continuous',
            backgroundColor:
              type === 'received'
                ? theme.success
                : pressed
                  ? theme.primaryPressed
                  : theme.primary,
            opacity: submitting ? 0.8 : 1,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          })}
        >
          {submitting ? (
            <ActivityIndicator
              size="small"
              color={type === 'received' ? '#FFFFFF' : theme.primaryTextOnAccent}
            />
          ) : (
            <>
              <Package
                size={16}
                color={type === 'received' ? '#FFFFFF' : theme.primaryTextOnAccent}
              />
              <Text
                style={{
                  color: type === 'received' ? '#FFFFFF' : theme.primaryTextOnAccent,
                  fontSize: 14,
                  fontWeight: '800',
                }}
              >
                Log {type === 'received' ? 'Received' : 'Used'} Material
              </Text>
            </>
          )}
        </Pressable>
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
          Recent Material Logs ({logs.length})
        </Text>

        {logs.length > 0 ? (
          logs.map((log) => {
            const isReceived = log.type === 'received';
            return (
              <View
                key={log._id}
                style={{
                  backgroundColor: theme.surface,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: theme.border,
                  padding: spacing.md,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.md,
                }}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: radius.sm,
                    backgroundColor: isReceived ? theme.successSoft : theme.warningSoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {isReceived ? (
                    <ArrowDownLeft size={18} color={theme.success} />
                  ) : (
                    <ArrowUpRight size={18} color={theme.warning} />
                  )}
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ color: theme.text, fontSize: 14, fontWeight: '700' }}>
                    {log.materialName}
                  </Text>
                  <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
                    {log.notes || `${isReceived ? 'Received' : 'Used'} by ${log.engineer?.name || 'Engineer'}`}
                  </Text>
                </View>
                <Text
                  style={{
                    color: isReceived ? theme.success : theme.warning,
                    fontSize: 14,
                    fontWeight: '800',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {isReceived ? '+' : '-'}
                  {log.quantity} {log.unit}
                </Text>
              </View>
            );
          })
        ) : (
          <View
            style={{
              backgroundColor: theme.surface,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: theme.border,
              padding: spacing.lg,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: theme.textSecondary, fontSize: 13 }}>
              No material movements logged yet.
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}
