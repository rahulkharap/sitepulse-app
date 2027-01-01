import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

import { TOKEN_STORAGE_KEY } from '@/constants/config';
import { api } from '@/services/api';
import type { LoginResponse, MeResponse, User } from '@/types/auth';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const clearSession = useCallback(async () => {
    await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    const savedToken = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
    if (!savedToken) {
      setToken(null);
      setUser(null);
      return null;
    }

    try {
      const response = await api.get<MeResponse>('/auth/me');
      setToken(savedToken);
      setUser(response.data.user);
      return response.data.user;
    } catch {
      await clearSession();
      return null;
    }
  }, [clearSession]);

  // Hydrate auth state once on app launch before rendering route redirects
  useEffect(() => {
    let active = true;

    const bootstrapAuth = async () => {
      try {
        const savedToken = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
        if (!savedToken) return;

        const response = await api.get<MeResponse>('/auth/me');
        if (active) {
          setToken(savedToken);
          setUser(response.data.user);
        }
      } catch {
        // Token missing, expired, or invalid — wipe storage cleanly
        await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
        if (active) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    bootstrapAuth();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<User> => {
    const response = await api.post<LoginResponse>('/auth/login', {
      email: email.trim().toLowerCase(),
      password,
    });

    const { token: nextToken, user: nextUser } = response.data;
    await AsyncStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
    return nextUser;
  }, []);

  const logout = useCallback(async () => {
    await clearSession();
  }, [clearSession]);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
