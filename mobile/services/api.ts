import AsyncStorage from '@react-native-async-storage/async-storage';
import axios, { AxiosError } from 'axios';

import { API_URL, TOKEN_STORAGE_KEY } from '@/constants/config';

export const API_URL_OVERRIDE_KEY = 'sitepulse_api_url_override';

export interface ApiErrorPayload {
  success?: boolean;
  message?: string;
}

/**
 * Shared Axios instance configured for the SitePulse REST API.
 * - Automatically attaches the Bearer JWT token from AsyncStorage.
 * - Allows runtime server URL override from the Login screen gear modal.
 * - Normalizes backend error responses into clean Error messages.
 */
export const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  async (config) => {
    const [token, overrideBaseUrl] = await Promise.all([
      AsyncStorage.getItem(TOKEN_STORAGE_KEY),
      AsyncStorage.getItem(API_URL_OVERRIDE_KEY),
    ]);

    if (overrideBaseUrl && overrideBaseUrl.trim()) {
      config.baseURL = `${overrideBaseUrl.trim().replace(/\/+$/, '')}/api`;
    }

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorPayload>) => {
    const backendMessage = error.response?.data?.message;
    const isNetworkError = !error.response && error.message === 'Network Error';

    const cleanMessage =
      backendMessage ||
      (isNetworkError
        ? 'Unable to reach SitePulse server. Check your network and Server Settings.'
        : error.message || 'Something went wrong. Please try again.');

    const normalizedError = new Error(cleanMessage) as Error & { status?: number };
    normalizedError.status = error.response?.status;
    return Promise.reject(normalizedError);
  }
);
