import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { AlertCircle, Crosshair, PackagePlus, Trash2, X } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import { api } from '@/services/api';
import type { AdminSite, MaterialItem } from '@/types/admin';

interface MaterialDraft {
  id: string;
  name: string;
  unit: string;
  stock: string;
  minThreshold: string;
}

interface AddSiteModalProps {
  visible: boolean;
  onClose: () => void;
  onCreated: (site: AdminSite) => void;
}

const DEFAULT_MATERIALS: MaterialDraft[] = [
  { id: 'mat-cement', name: 'Cement', unit: 'bags', stock: '100', minThreshold: '30' },
  { id: 'mat-steel', name: 'Steel Rods', unit: 'tons', stock: '10', minThreshold: '3' },
  { id: 'mat-sand', name: 'Sand', unit: 'cubic_m', stock: '40', minThreshold: '15' },
];

export function AddSiteModal({ visible, onClose, onCreated }: AddSiteModalProps) {
  const { theme } = useTheme();
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [lat, setLat] = useState('18.5590');
  const [lng, setLng] = useState('73.7868');
  const [radiusVal, setRadiusVal] = useState('500');
  const [materials, setMaterials] = useState<MaterialDraft[]>(DEFAULT_MATERIALS);

  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const resetForm = () => {
    setName('');
    setLocation('');
    setLat('18.5590');
    setLng('73.7868');
    setRadiusVal('500');
    setMaterials(DEFAULT_MATERIALS);
    setErrorMessage(null);
  };

  const handleClose = () => {
    if (submitting) return;
    setErrorMessage(null);
    onClose();
  };

  const handleUseCurrentGps = async () => {
    if (locating) return;
    setLocating(true);
    setErrorMessage(null);

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMessage('Location permission denied. Enter coordinates manually or enable GPS.');
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setLat(position.coords.latitude.toFixed(6));
      setLng(position.coords.longitude.toFixed(6));

      if (process.env.EXPO_OS === 'ios') {
        await Haptics.selectionAsync();
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to fetch current GPS location.';
      setErrorMessage(message);
    } finally {
      setLocating(false);
    }
  };

  const updateMaterial = (id: string, field: keyof MaterialDraft, value: string) => {
    setMaterials((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const addMaterialRow = () => {
    setMaterials((prev) => [
      ...prev,
      { id: `mat-${Date.now()}`, name: '', unit: 'units', stock: '0', minThreshold: '0' },
    ]);
  };

  const removeMaterialRow = (id: string) => {
    setMaterials((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = async () => {
    if (submitting) return;

    const cleanName = name.trim();
    const cleanLocation = location.trim();
    const parsedLat = Number(lat);
    const parsedLng = Number(lng);
    const parsedRadius = Number(radiusVal);

    if (!cleanName || !cleanLocation) {
      setErrorMessage('Site name and location are required.');
      return;
    }

    if (
      !Number.isFinite(parsedLat) ||
      !Number.isFinite(parsedLng) ||
      parsedLat < -90 ||
      parsedLat > 90 ||
      parsedLng < -180 ||
      parsedLng > 180
    ) {
      setErrorMessage('Enter valid latitude (-90 to 90) and longitude (-180 to 180).');
      return;
    }

    if (!Number.isFinite(parsedRadius) || parsedRadius < 1) {
      setErrorMessage('Geofence radius must be at least 1 meter.');
      return;
    }

    const parsedMaterials: MaterialItem[] = [];
    for (const draft of materials) {
      if (!draft.name.trim()) continue;
      const stock = Number(draft.stock);
      const minThreshold = Number(draft.minThreshold);
      if (!Number.isFinite(stock) || stock < 0 || !Number.isFinite(minThreshold) || minThreshold < 0) {
        setErrorMessage(`Material "${draft.name}" stock and threshold must be non-negative numbers.`);
        return;
      }
      parsedMaterials.push({
        name: draft.name.trim(),
        unit: draft.unit.trim() || 'units',
        stock,
        minThreshold,
      });
    }

    setErrorMessage(null);
    setSubmitting(true);

    try {
      const response = await api.post<{ success: boolean; site: AdminSite }>('/admin/sites', {
        name: cleanName,
        location: cleanLocation,
        coordinates: { lat: parsedLat, lng: parsedLng },
        geofenceRadiusMeters: parsedRadius,
        materials: parsedMaterials,
      });

      if (process.env.EXPO_OS === 'ios') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      onCreated(response.data.site);
      resetForm();
      onClose();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to create site. Please try again.';
      setErrorMessage(message);
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = {
    backgroundColor: theme.surfaceElevated,
    color: theme.text,
    borderRadius: radius.md,
    borderCurve: 'continuous' as const,
    borderWidth: 1,
    borderColor: theme.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 14,
  };

  const labelStyle = {
    color: theme.textSecondary,
    fontSize: 12,
    fontWeight: '600' as const,
    letterSpacing: 0.4,
    textTransform: 'uppercase' as const,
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
        <KeyboardAvoidingView behavior={process.env.EXPO_OS === 'ios' ? 'padding' : 'height'}>
          <View
            style={{
              backgroundColor: theme.surface,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              borderCurve: 'continuous',
              borderTopWidth: 1,
              borderColor: theme.border,
              maxHeight: '90%',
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
              <Text style={{ color: theme.text, fontSize: 18, fontWeight: '700' }}>
                Add Construction Site
              </Text>
              <Pressable onPress={handleClose} hitSlop={8} accessibilityLabel="Close modal">
                <X size={22} color={theme.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                padding: spacing.xl,
                gap: spacing.lg,
                paddingBottom: spacing.xxxl,
              }}
            >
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

              <View style={{ gap: 6 }}>
                <Text style={labelStyle}>Site Name *</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. Emerald Heights Block B"
                  placeholderTextColor={theme.placeholder}
                  editable={!submitting}
                  style={inputStyle}
                />
              </View>

              <View style={{ gap: 6 }}>
                <Text style={labelStyle}>Location *</Text>
                <TextInput
                  value={location}
                  onChangeText={setLocation}
                  placeholder="e.g. Wakad, Pune"
                  placeholderTextColor={theme.placeholder}
                  editable={!submitting}
                  style={inputStyle}
                />
              </View>

              {/* GPS Coordinates */}
              <View style={{ gap: spacing.sm }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <Text style={labelStyle}>GPS Coordinates *</Text>
                  <Pressable
                    onPress={handleUseCurrentGps}
                    disabled={locating || submitting}
                    style={({ pressed }) => ({
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: radius.pill,
                      backgroundColor: pressed ? theme.surfaceElevated : theme.primarySoft,
                      borderWidth: 1,
                      borderColor: theme.primaryBorder,
                    })}
                  >
                    {locating ? (
                      <ActivityIndicator size="small" color={theme.primaryForeground} />
                    ) : (
                      <Crosshair size={13} color={theme.primaryForeground} />
                    )}
                    <Text style={{ color: theme.primaryForeground, fontSize: 12, fontWeight: '700' }}>
                      Use Current GPS
                    </Text>
                  </Pressable>
                </View>

                <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={{ color: theme.textSecondary, fontSize: 11 }}>Latitude</Text>
                    <TextInput
                      value={lat}
                      onChangeText={setLat}
                      placeholder="18.5590"
                      placeholderTextColor={theme.placeholder}
                      keyboardType="decimal-pad"
                      editable={!submitting}
                      style={inputStyle}
                    />
                  </View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={{ color: theme.textSecondary, fontSize: 11 }}>Longitude</Text>
                    <TextInput
                      value={lng}
                      onChangeText={setLng}
                      placeholder="73.7868"
                      placeholderTextColor={theme.placeholder}
                      keyboardType="decimal-pad"
                      editable={!submitting}
                      style={inputStyle}
                    />
                  </View>
                </View>
              </View>

              <View style={{ gap: 6 }}>
                <Text style={labelStyle}>Geofence Radius (meters)</Text>
                <TextInput
                  value={radiusVal}
                  onChangeText={setRadiusVal}
                  placeholder="500"
                  placeholderTextColor={theme.placeholder}
                  keyboardType="number-pad"
                  editable={!submitting}
                  style={inputStyle}
                />
              </View>

              {/* Initial Materials */}
              <View style={{ gap: spacing.sm }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <Text style={labelStyle}>Initial Materials (optional)</Text>
                  <Pressable
                    onPress={addMaterialRow}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                    }}
                  >
                    <PackagePlus size={14} color={theme.primaryForeground} />
                    <Text style={{ color: theme.primaryForeground, fontSize: 12, fontWeight: '700' }}>
                      Add Row
                    </Text>
                  </Pressable>
                </View>

                {materials.map((item) => (
                  <View
                    key={item.id}
                    style={{
                      backgroundColor: theme.surfaceElevated,
                      borderRadius: radius.md,
                      borderWidth: 1,
                      borderColor: theme.border,
                      padding: spacing.md,
                      gap: spacing.sm,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                      <TextInput
                        value={item.name}
                        onChangeText={(v) => updateMaterial(item.id, 'name', v)}
                        placeholder="Material name"
                        placeholderTextColor={theme.placeholder}
                        style={{
                          flex: 2,
                          color: theme.text,
                          fontSize: 14,
                          fontWeight: '600',
                          borderBottomWidth: 1,
                          borderBottomColor: theme.border,
                          paddingVertical: 4,
                        }}
                      />
                      <TextInput
                        value={item.unit}
                        onChangeText={(v) => updateMaterial(item.id, 'unit', v)}
                        placeholder="Unit"
                        placeholderTextColor={theme.placeholder}
                        style={{
                          flex: 1,
                          color: theme.textSecondary,
                          fontSize: 13,
                          borderBottomWidth: 1,
                          borderBottomColor: theme.border,
                          paddingVertical: 4,
                        }}
                      />
                      <Pressable onPress={() => removeMaterialRow(item.id)} hitSlop={8}>
                        <Trash2 size={16} color={theme.danger} />
                      </Pressable>
                    </View>
                    <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: theme.textSecondary, fontSize: 11 }}>Stock</Text>
                        <TextInput
                          value={item.stock}
                          onChangeText={(v) => updateMaterial(item.id, 'stock', v)}
                          keyboardType="decimal-pad"
                          style={{
                            color: theme.text,
                            fontSize: 14,
                            fontVariant: ['tabular-nums'],
                            paddingVertical: 4,
                          }}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: theme.textSecondary, fontSize: 11 }}>
                          Low Alert Threshold
                        </Text>
                        <TextInput
                          value={item.minThreshold}
                          onChangeText={(v) => updateMaterial(item.id, 'minThreshold', v)}
                          keyboardType="decimal-pad"
                          style={{
                            color: theme.text,
                            fontSize: 14,
                            fontVariant: ['tabular-nums'],
                            paddingVertical: 4,
                          }}
                        />
                      </View>
                    </View>
                  </View>
                ))}
              </View>

              <Pressable
                onPress={handleSubmit}
                disabled={submitting}
                style={({ pressed }) => ({
                  height: 50,
                  borderRadius: radius.md,
                  borderCurve: 'continuous',
                  backgroundColor: pressed ? theme.primaryPressed : theme.primary,
                  opacity: submitting ? 0.8 : 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: theme.buttonShadow,
                })}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={theme.primaryTextOnAccent} />
                ) : (
                  <Text
                    style={{
                      color: theme.primaryTextOnAccent,
                      fontSize: 15,
                      fontWeight: '800',
                    }}
                  >
                    Create Site
                  </Text>
                )}
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
