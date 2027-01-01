import * as Haptics from 'expo-haptics';
import { AlertCircle, Eye, EyeOff, UserCheck, Wrench, X } from 'lucide-react-native';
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
import type { User } from '@/types/auth';

interface AddUserModalProps {
  visible: boolean;
  onClose: () => void;
  onCreated: (user: User) => void;
}

export function AddUserModal({ visible, onClose, onCreated }: AddUserModalProps) {
  const { theme } = useTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'engineer' | 'worker'>('worker');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const resetForm = () => {
    setName('');
    setEmail('');
    setPassword('');
    setPhone('');
    setRole('worker');
    setShowPassword(false);
    setErrorMessage(null);
  };

  const handleClose = () => {
    if (submitting) return;
    setErrorMessage(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (submitting) return;

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || !cleanEmail || !password) {
      setErrorMessage('Name, email, and password are required.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    setErrorMessage(null);
    setSubmitting(true);

    try {
      const response = await api.post<{ success: boolean; user: User }>('/admin/users', {
        name: cleanName,
        email: cleanEmail,
        password,
        phone: phone.trim(),
        role,
      });

      if (process.env.EXPO_OS === 'ios') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      onCreated(response.data.user);
      resetForm();
      onClose();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to create user. Please try again.';
      setErrorMessage(message);
    } finally {
      setSubmitting(false);
    }
  };

  const labelStyle = {
    color: theme.textSecondary,
    fontSize: 12,
    fontWeight: '600' as const,
    letterSpacing: 0.4,
    textTransform: 'uppercase' as const,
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
              <Text style={{ color: theme.text, fontSize: 18, fontWeight: '700' }}>
                Add Team Member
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
                </View>
              )}

              {/* Role Selector */}
              <View style={{ gap: 6 }}>
                <Text style={labelStyle}>Role *</Text>
                <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                  {(
                    [
                      { value: 'engineer', label: 'Site Engineer', Icon: Wrench },
                      { value: 'worker', label: 'Worker', Icon: UserCheck },
                    ] as const
                  ).map((option) => {
                    const active = role === option.value;
                    const Icon = option.Icon;
                    return (
                      <Pressable
                        key={option.value}
                        onPress={() => setRole(option.value)}
                        style={{
                          flex: 1,
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                          paddingVertical: 12,
                          borderRadius: radius.md,
                          borderCurve: 'continuous',
                          borderWidth: 1,
                          borderColor: active ? theme.primaryBorder : theme.border,
                          backgroundColor: active ? theme.primarySoft : theme.surfaceElevated,
                        }}
                      >
                        <Icon
                          size={15}
                          color={active ? theme.primaryForeground : theme.textSecondary}
                        />
                        <Text
                          style={{
                            color: active ? theme.primaryForeground : theme.text,
                            fontSize: 14,
                            fontWeight: '700',
                          }}
                        >
                          {option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={{ gap: 6 }}>
                <Text style={labelStyle}>Full Name *</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. Rohan Deshmukh"
                  placeholderTextColor={theme.placeholder}
                  editable={!submitting}
                  style={inputStyle}
                />
              </View>

              <View style={{ gap: 6 }}>
                <Text style={labelStyle}>Email Address *</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="rohan@sitepulse.com"
                  placeholderTextColor={theme.placeholder}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!submitting}
                  style={inputStyle}
                />
              </View>

              <View style={{ gap: 6 }}>
                <Text style={labelStyle}>Password * (min 6 chars)</Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: theme.surfaceElevated,
                    borderRadius: radius.md,
                    borderCurve: 'continuous',
                    borderWidth: 1,
                    borderColor: theme.border,
                    paddingHorizontal: spacing.md,
                  }}
                >
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Minimum 6 characters"
                    placeholderTextColor={theme.placeholder}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    editable={!submitting}
                    style={{
                      flex: 1,
                      color: theme.text,
                      paddingVertical: 12,
                      fontSize: 14,
                    }}
                  />
                  <Pressable onPress={() => setShowPassword((prev) => !prev)} hitSlop={8}>
                    {showPassword ? (
                      <EyeOff size={18} color={theme.textSecondary} />
                    ) : (
                      <Eye size={18} color={theme.textSecondary} />
                    )}
                  </Pressable>
                </View>
              </View>

              <View style={{ gap: 6 }}>
                <Text style={labelStyle}>Phone Number</Text>
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="+91 98201 00000"
                  placeholderTextColor={theme.placeholder}
                  keyboardType="phone-pad"
                  editable={!submitting}
                  style={inputStyle}
                />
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
                    Create {role === 'engineer' ? 'Engineer' : 'Worker'}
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
