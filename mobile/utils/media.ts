import { API_BASE_URL } from '@/constants/config';

/**
 * Resolves a stored progress photo URL for <Image source={{ uri }} />.
 * - Base64 Data URIs (`data:...`) and absolute HTTP(S) URLs are used directly.
 * - Legacy relative upload paths (e.g. `/uploads/...`) are prefixed with API_BASE_URL.
 */
export function resolvePhotoUri(photoUrl?: string | null): string | null {
  if (!photoUrl || !photoUrl.trim()) return null;
  const trimmed = photoUrl.trim();
  if (trimmed.startsWith('data:') || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${API_BASE_URL}${normalizedPath}`;
}
