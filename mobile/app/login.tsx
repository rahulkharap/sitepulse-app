import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import {
  AlertCircle,
  Eye,
  EyeOff,
  HardHat,
  Lock,
  Mail,
  RotateCcw,
  Settings,
  ShieldCheck,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeToggleButton } from '@/components/ThemeToggleButton';
import { API_BASE_URL } from '@/constants/config';
import { radius, spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { API_URL_OVERRIDE_KEY } from '@/services/api';
import type { UserRole } from '@/types/auth';

interface TestCredential {
  role: UserRole;
  label: string;
  email: string;
  password: string;
  Icon: React.ComponentType<{ size?: number; color?: string }>;
}

const TEST_CREDENTIALS: TestCredential[] = [
  {
    role: 'admin',
    label: 'Admin',
    email: 'admin@sitepulse.com',
    password: 'password123',
    Icon: ShieldCheck,
  },
  {
    role: 'engineer',
    label: 'Site Engineer',
    email: 'engineer@sitepulse.com',
    password: 'password123',
    Icon: Wrench,
  },
  {
    role: 'worker',
    label: 'Worker',
    email: 'worker@sitepulse.com',
    password: 'password123',
    Icon: UserCheck,
  },
];

export default function LoginScreen() {
  const { login } = useAuth();
  const { theme } = useTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [settingsVisible, setSettingsVisible] = useState(false);
  const [serverUrlDraft, setServerUrlDraft] = useState(API_BASE_URL);
  const [activeServerUrl, setActiveServerUrl] = useState(API_BASE_URL);

  useEffect(() => {
    AsyncStorage.getItem(API_URL_OVERRIDE_KEY)
      .then((saved) => {
        if (saved && saved.trim()) {
          setActiveServerUrl(saved.trim());
          setServerUrlDraft(saved.trim());
        }
      })
      .catch(() => {});
  }, []);

  const handleSaveServerUrl = async () => {
    const cleaned = serverUrlDraft.trim().replace(/\/+$/, '');
    if (!cleaned) return;
    await AsyncStorage.setItem(API_URL_OVERRIDE_KEY, cleaned);
    setActiveServerUrl(cleaned);
    setSettingsVisible(false);
  };

  const handleResetServerUrl = async () => {
    await AsyncStorage.removeItem(API_URL_OVERRIDE_KEY);
    setActiveServerUrl(API_BASE_URL);
    setServerUrlDraft(API_BASE_URL);
    setSettingsVisible(false);
  };

  const handleSelectPreset = async (preset: TestCredential) => {
    setEmail(preset.email);
    setPassword(preset.password);
    setSelectedRole(preset.role);
    setErrorMessage(null);
    if (process.env.EXPO_OS === 'ios') {
      await Haptics.selectionAsync();
    }
  };

  const handleLogin = async () => {
    if (submitting) return;

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMessage('Please enter both email and password.');
      return;
    }

    setErrorMessage(null);
    setSubmitting(true);

    try {
      await login(cleanEmail, password);
      if (process.env.EXPO_OS === 'ios') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to sign in. Please try again.';
      setErrorMessage(message);
      if (process.env.EXPO_OS === 'ios') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={process.env.EXPO_OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            padding: spacing.xl,
            gap: spacing.xl,
          }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top-Right Controls: Theme Toggle + Server Settings Gear */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: spacing.sm,
            }}
          >
            <ThemeToggleButton />
            <Pressable
              onPress={() => setSettingsVisible(true)}
              accessibilityRole="button"
              accessibilityLabel="Server settings"
              hitSlop={8}
              style={({ pressed }) => ({
                width: 34,
                height: 34,
                borderRadius: radius.sm,
                borderCurve: 'continuous',
                backgroundColor: pressed ? theme.primarySoft : theme.surfaceElevated,
                borderWidth: 1,
                borderColor: pressed ? theme.primaryBorder : theme.border,
                alignItems: 'center',
                justifyContent: 'center',
              })}
            >
              <Settings size={16} color={theme.textSecondary} strokeWidth={2.2} />
            </Pressable>
          </View>

          <View style={{ flex: 1, justifyContent: 'center', gap: spacing.xxl }}>
            {/* Brand Header with Glowing Construction Yellow Helmet Badge */}
            <View style={{ alignItems: 'center', gap: spacing.md }}>
              <View
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: 22,
                  borderCurve: 'continuous',
                  backgroundColor: theme.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: theme.buttonShadow,
                }}
              >
                <HardHat size={36} color={theme.primaryTextOnAccent} strokeWidth={2.2} />
              </View>
              <View style={{ alignItems: 'center', gap: 4 }}>
                <Text
                  style={{
                    color: theme.text,
                    fontSize: 32,
                    fontWeight: '800',
                    letterSpacing: -0.6,
                  }}
                >
                  Site<Text style={{ color: theme.primaryForeground }}>Pulse</Text>
                </Text>
                <Text
                  style={{
                    color: theme.textSecondary,
                    fontSize: 14,
                    textAlign: 'center',
                  }}
                >
                  Construction Site Operations & Geofenced Tracking
                </Text>
              </View>
            </View>

            {/* Matte Login Card with Subtle Hairline Border */}
            <View
              style={{
                backgroundColor: theme.surface,
                borderRadius: radius.xl,
                borderCurve: 'continuous',
                borderWidth: 1,
                borderColor: theme.border,
                padding: spacing.xl,
                gap: spacing.lg,
                boxShadow: theme.cardShadow,
              }}
            >
              <View style={{ gap: 4 }}>
                <Text style={{ color: theme.text, fontSize: 18, fontWeight: '700' }}>
                  Sign in to your account
                </Text>
                <Text style={{ color: theme.textSecondary, fontSize: 13 }}>
                  Access your assigned workspace based on your role.
                </Text>
              </View>

              {/* Inline Error Banner */}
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
                    borderCurve: 'continuous',
                    padding: spacing.md,
                  }}
                >
                  <AlertCircle size={18} color={theme.danger} />
                  <Text
                    selectable
                    style={{
                      color: theme.dangerText,
                      fontSize: 13,
                      fontWeight: '500',
                      flex: 1,
                    }}
                  >
                    {errorMessage}
                  </Text>
                </View>
              )}

              {/* Email Input */}
              <View style={{ gap: 6 }}>
                <Text
                  style={{
                    color: theme.textSecondary,
                    fontSize: 12,
                    fontWeight: '600',
                    letterSpacing: 0.4,
                    textTransform: 'uppercase',
                  }}
                >
                  Email Address
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.sm,
                    backgroundColor: theme.surfaceElevated,
                    borderRadius: radius.md,
                    borderCurve: 'continuous',
                    borderWidth: 1,
                    borderColor: theme.border,
                    paddingHorizontal: spacing.md,
                  }}
                >
                  <Mail size={18} color={theme.textSecondary} />
                  <TextInput
                    value={email}
                    onChangeText={(value) => {
                      setEmail(value);
                      setSelectedRole(null);
                    }}
                    placeholder="you@sitepulse.com"
                    placeholderTextColor={theme.placeholder}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    editable={!submitting}
                    returnKeyType="next"
                    style={{
                      flex: 1,
                      color: theme.text,
                      fontSize: 15,
                      paddingVertical: 13,
                    }}
                  />
                </View>
              </View>

              {/* Password Input */}
              <View style={{ gap: 6 }}>
                <Text
                  style={{
                    color: theme.textSecondary,
                    fontSize: 12,
                    fontWeight: '600',
                    letterSpacing: 0.4,
                    textTransform: 'uppercase',
                  }}
                >
                  Password
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.sm,
                    backgroundColor: theme.surfaceElevated,
                    borderRadius: radius.md,
                    borderCurve: 'continuous',
                    borderWidth: 1,
                    borderColor: theme.border,
                    paddingHorizontal: spacing.md,
                  }}
                >
                  <Lock size={18} color={theme.textSecondary} />
                  <TextInput
                    value={password}
                    onChangeText={(value) => {
                      setPassword(value);
                      setSelectedRole(null);
                    }}
                    placeholder="Enter your password"
                    placeholderTextColor={theme.placeholder}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!submitting}
                    returnKeyType="go"
                    onSubmitEditing={handleLogin}
                    style={{
                      flex: 1,
                      color: theme.text,
                      fontSize: 15,
                      paddingVertical: 13,
                    }}
                  />
                  <Pressable
                    onPress={() => setShowPassword((prev) => !prev)}
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                    hitSlop={8}
                  >
                    {showPassword ? (
                      <EyeOff size={18} color={theme.textSecondary} />
                    ) : (
                      <Eye size={18} color={theme.textSecondary} />
                    )}
                  </Pressable>
                </View>
              </View>

              {/* Full-Width Industrial Yellow Sign In Button */}
              <Pressable
                onPress={handleLogin}
                disabled={submitting}
                accessibilityRole="button"
                style={({ pressed }) => ({
                  height: 52,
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
                      fontSize: 16,
                      fontWeight: '800',
                      letterSpacing: 0.2,
                    }}
                  >
                    Sign In
                  </Text>
                )}
              </Pressable>
            </View>

            {/* Quick Test Credentials Pill Chips */}
            <View
              style={{
                backgroundColor: theme.surface,
                borderRadius: radius.lg,
                borderCurve: 'continuous',
                borderWidth: 1,
                borderColor: theme.border,
                padding: spacing.lg,
                gap: spacing.md,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Text
                  style={{
                    color: theme.textSecondary,
                    fontSize: 11,
                    fontWeight: '700',
                    letterSpacing: 0.8,
                    textTransform: 'uppercase',
                  }}
                >
                  Quick Test Credentials
                </Text>
                <Text
                  style={{
                    color: theme.placeholder,
                    fontSize: 11,
                    fontWeight: '500',
                  }}
                >
                  Tap to auto-fill
                </Text>
              </View>

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                {TEST_CREDENTIALS.map((preset) => {
                  const isActive = selectedRole === preset.role;
                  const Icon = preset.Icon;
                  return (
                    <Pressable
                      key={preset.role}
                      onPress={() => handleSelectPreset(preset)}
                      accessibilityRole="button"
                      accessibilityLabel={`Fill ${preset.label} credentials`}
                      style={({ pressed }) => ({
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                        paddingHorizontal: 13,
                        paddingVertical: 9,
                        borderRadius: radius.pill,
                        borderWidth: 1,
                        borderColor: isActive ? theme.primaryBorder : theme.border,
                        backgroundColor: isActive
                          ? theme.primarySoft
                          : pressed
                            ? theme.surfaceElevated
                            : theme.surfaceElevated,
                      })}
                    >
                      <Icon
                        size={14}
                        color={isActive ? theme.primaryForeground : theme.textSecondary}
                      />
                      <Text
                        style={{
                          color: isActive ? theme.primaryForeground : theme.text,
                          fontSize: 13,
                          fontWeight: '600',
                        }}
                      >
                        {preset.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Server Settings Modal */}
      <Modal
        visible={settingsVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSettingsVisible(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: theme.overlay,
            justifyContent: 'center',
            padding: spacing.xl,
          }}
        >
          <View
            style={{
              backgroundColor: theme.surface,
              borderRadius: radius.xl,
              borderCurve: 'continuous',
              borderWidth: 1,
              borderColor: theme.border,
              padding: spacing.xl,
              gap: spacing.lg,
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
              <Text style={{ color: theme.text, fontSize: 18, fontWeight: '700' }}>
                Server Settings
              </Text>
              <Pressable onPress={() => setSettingsVisible(false)} hitSlop={8}>
                <X size={20} color={theme.textSecondary} />
              </Pressable>
            </View>

            <View style={{ gap: 6 }}>
              <Text
                style={{
                  color: theme.textSecondary,
                  fontSize: 12,
                  fontWeight: '600',
                  textTransform: 'uppercase',
                  letterSpacing: 0.4,
                }}
              >
                Backend API Base URL
              </Text>
              <TextInput
                value={serverUrlDraft}
                onChangeText={setServerUrlDraft}
                placeholder="http://192.168.1.42:5000"
                placeholderTextColor={theme.placeholder}
                autoCapitalize="none"
                autoCorrect={false}
                style={{
                  backgroundColor: theme.surfaceElevated,
                  color: theme.text,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: theme.border,
                  paddingHorizontal: spacing.md,
                  paddingVertical: 12,
                  fontSize: 14,
                }}
              />
              <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
                Active: {activeServerUrl}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Pressable
                onPress={handleResetServerUrl}
                style={{
                  flex: 1,
                  height: 44,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: theme.border,
                  backgroundColor: theme.surfaceElevated,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <RotateCcw size={14} color={theme.textSecondary} />
                <Text style={{ color: theme.text, fontSize: 13, fontWeight: '600' }}>
                  Reset Default
                </Text>
              </Pressable>

              <Pressable
                onPress={handleSaveServerUrl}
                style={{
                  flex: 1,
                  height: 44,
                  borderRadius: radius.md,
                  backgroundColor: theme.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text
                  style={{
                    color: theme.primaryTextOnAccent,
                    fontSize: 13,
                    fontWeight: '700',
                  }}
                >
                  Save URL
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
