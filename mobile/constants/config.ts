/**
 * API configuration for SitePulse mobile client.
 *
 * How to connect from different environments:
 * - Android Emulator: default `http://10.0.2.2:5000` maps to your host machine's localhost.
 * - iOS Simulator: set `EXPO_PUBLIC_API_URL=http://127.0.0.1:5000` in `mobile/.env`.
 * - Physical Device (Expo Go on same Wi-Fi): set `EXPO_PUBLIC_API_URL=http://<YOUR_LAN_IP>:5000`
 *   in `mobile/.env` (find your IP with `ipconfig` on Windows or `ipconfig getifaddr en0` on macOS).
 *   Example: `EXPO_PUBLIC_API_URL=http://192.168.1.42:5000`
 */
const rawBaseUrl = process.env.EXPO_PUBLIC_API_URL?.trim() || 'https://sitepulse-backend-frw2.onrender.com';

// Strip trailing slashes so endpoint paths always join cleanly
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');
export const API_URL = `${API_BASE_URL}/api`;

export const TOKEN_STORAGE_KEY = 'sitepulse_auth_token';
