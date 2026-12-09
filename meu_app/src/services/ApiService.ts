import * as SecureStore from 'expo-secure-store';
import { auth } from './FirebaseConfig';

const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8080/api'
).replace(/\/+$/, '');

const DEFAULT_TIMEOUT_MS = 8000;

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function getAuthHeaders(extra: Record<string, string> = {}): Promise<Record<string, string>> {
  const deviceId = await getOrCreateDeviceID();
  const headers: Record<string, string> = {
    'X-Device-ID': deviceId,
    ...extra,
  };

  const currentUser = auth.currentUser;
  if (currentUser) {
    headers['X-User-ID'] = currentUser.uid;
    try {
      const token = await currentUser.getIdToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    } catch {
      // Ignora erro de token offline
    }
  }
  return headers;
}

export const getApiBaseUrl = () => API_BASE_URL;

export const getOrCreateDeviceID = async () => {
  let deviceId = await SecureStore.getItemAsync('device_id');
  if (!deviceId) {
    deviceId = 'device_' + Date.now().toString() + '_' + Math.random().toString(36).substring(2, 10);
    await SecureStore.setItemAsync('device_id', deviceId);
  }
  return deviceId;
};

export const registerDevice = async () => {
  const deviceId = await getOrCreateDeviceID();
  const userId = auth.currentUser?.uid || '';
  const email = auth.currentUser?.email || '';

  try {
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const response = await fetchWithTimeout(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        device_id: deviceId,
        user_id: userId,
        email,
      }),
    });

    if (response.ok) {
      const data = await response.json();
      if (data.user && data.user.plan) {
        await SecureStore.setItemAsync('user_plan', data.user.plan);
      }
      return {
        ...data.user,
        id: deviceId,
        device_id: deviceId,
        user_id: userId,
        status: 'registered',
        plan: data.user?.plan || 'FREE',
      };
    }
  } catch {
    // Backend local/opcional pode estar offline — usa fallback seguro do SecureStore
  }

  const plan = (await SecureStore.getItemAsync('user_plan')) || 'FREE';
  return {
    id: deviceId,
    device_id: deviceId,
    user_id: userId,
    status: 'offline_fallback',
    plan,
  };
};

export const startTrial = async () => {
  try {
    const deviceId = await getOrCreateDeviceID();
    const userId = auth.currentUser?.uid || '';
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const response = await fetchWithTimeout(`${API_BASE_URL}/subscriptions/trial`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ device_id: deviceId, user_id: userId }),
    });
    if (response.ok) {
      return await response.json();
    }
  } catch (error) {
    console.warn('API Error (Trial):', error);
  }
  return null;
};

export const upgradeToPro = async () => {
  try {
    const deviceId = await getOrCreateDeviceID();
    const userId = auth.currentUser?.uid || '';
    const headers = await getAuthHeaders({ 'Content-Type': 'application/json' });
    const response = await fetchWithTimeout(`${API_BASE_URL}/subscriptions/upgrade`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ device_id: deviceId, user_id: userId }),
    });
    if (response.ok) {
      const data = await response.json();
      if (data.user && data.user.plan) {
        await SecureStore.setItemAsync('user_plan', data.user.plan);
      }
      return data.user;
    }
  } catch (error) {
    console.warn('Erro ao fazer upgrade:', error);
  }
  return null;
};

export const getPresignedUrl = async (filename: string, album = 'Main', originalName = '') => {
  try {
    const deviceId = await getOrCreateDeviceID();
    const userId = auth.currentUser?.uid || '';
    const headers = await getAuthHeaders();
    const params = new URLSearchParams({
      device_id: deviceId,
      user_id: userId,
      filename,
      album,
      original_name: originalName || filename,
    });
    const response = await fetchWithTimeout(
      `${API_BASE_URL}/storage/presigned-url?${params.toString()}`,
      { headers }
    );
    if (response.ok) {
      return await response.json();
    }
  } catch {
    // Fallback silencioso caso backend opcional esteja offline
  }
  return null;
};

export const uploadDirectToCloud = async (uploadUrl: string, fileUri: string) => {
  try {
    const response = await fetch(fileUri);
    const blob = await response.blob();

    const uploadRes = await fetchWithTimeout(
      uploadUrl,
      {
        method: 'PUT',
        body: blob,
      },
      30000
    );

    return uploadRes.ok;
  } catch (error) {
    console.warn('Erro ao subir arquivo para o servidor:', error);
    return false;
  }
};

export const listServerCloudFiles = async () => {
  const userId = auth.currentUser?.uid;
  if (!userId) return [];
  try {
    const headers = await getAuthHeaders();
    const response = await fetchWithTimeout(`${API_BASE_URL}/backup/user/${encodeURIComponent(userId)}`, {
      headers,
    });
    if (response.ok) {
      const data = await response.json();
      return data.files || [];
    }
  } catch {
    // Offline
  }
  return [];
};
