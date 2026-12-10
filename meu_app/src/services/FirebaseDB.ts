import { ref as dbRef, get, update, set, remove } from 'firebase/database';
import { ref as storageRef, uploadString } from 'firebase/storage';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { rtdb, auth, storage } from './FirebaseConfig';

export interface CloudFileRecord {
  id: string;
  fileName: string;
  originalName: string;
  album: string;
  extension: string;
  mimeType: string;
  size: number;
  storagePath: string;
  downloadUrl: string;
  deviceId?: string;
  uploadedAt: string;
}

const SAFE_PREF_KEYS = [
  'app_theme',
  'app_color_scheme',
  'disguise_mode',
  'breakin_alerts',
  'ghost_mode_enabled',
  'spy_mic_enabled',
  'wifi_only',
  'block_prints_enabled',
  'auto_destruct_days',
  'lock_style',
  'disguise_keyword',
  'user_plan',
  'cloud_sync_enabled',
  'recovery_email',
  'intruder_video_duration',
  'app_language',
];

const PIN_KEYS = ['user_pin', 'fake_pin', 'kamikaze_pin'] as const;

/**
 * Chaves do Firebase Realtime Database não podem conter . # $ [ ] /
 */
export const sanitizeRtdbKey = (raw: string): string => {
  return String(raw || 'item')
    .replace(/[.#$\[\]\/\\]/g, '_')
    .slice(0, 120);
};

export const hashSensitiveSecret = async (secret: string, salt: string): Promise<string> => {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `stashflix_v2:${salt}:${secret}`
  );
};

const normalizePlanTier = (plan?: string | null): string => {
  const p = String(plan || 'free').trim().toLowerCase();
  if (p === 'pro' || p === 'premium') return 'premium';
  if (p === 'trial') return 'trial';
  return 'free';
};

const denormalizePlanTier = (tier?: string | null): string => {
  const t = String(tier || 'free').trim().toLowerCase();
  if (t === 'premium' || t === 'pro') return 'PRO';
  if (t === 'trial') return 'TRIAL';
  return 'FREE';
};

export const saveUserPreferences = async (userId: string, preferences: Record<string, any>) => {
  try {
    const cleanPrefs = { ...preferences };
    // Garante que preferences tenha filhos (exigido por ".validate": "newData.hasChildren()")
    if (Object.keys(cleanPrefs).length === 0) {
      cleanPrefs.app_theme = 'red';
    }
    const planTier = normalizePlanTier(cleanPrefs.user_plan || cleanPrefs.planTier);
    const deviceId = (await SecureStore.getItemAsync('device_id')) || null;

    const payload: Record<string, any> = {
      email: auth.currentUser?.email || null,
      planTier,
      updatedAt: new Date().toISOString(),
      preferences: cleanPrefs,
    };
    if (deviceId) payload.device_id = deviceId;

    await update(dbRef(rtdb, `users/${userId}`), payload);
  } catch (error) {
    console.warn('Erro ao salvar preferências no Realtime Database:', error);
  }
};

export const getUserData = async (userId: string) => {
  try {
    const snapshot = await get(dbRef(rtdb, `users/${userId}`));
    if (snapshot.exists()) {
      return snapshot.val();
    }
  } catch (error) {
    console.warn('Erro ao carregar dados do usuário no Realtime Database:', error);
  }
  return null;
};

/**
 * Sincroniza preferências seguras, planTier e hashes de PIN para o Firebase Realtime Database
 * (`users/{uid}`) e espelha os hashes de PIN no Firebase Storage privado.
 * Segurança: PINs NUNCA são enviados em texto puro; apenas hashes SHA-256 com salt do UID.
 */
export const syncSettingsToCloud = async () => {
  const user = auth.currentUser;
  if (!user) return;

  const preferences: Record<string, any> = {};
  for (const key of SAFE_PREF_KEYS) {
    const val = await SecureStore.getItemAsync(key);
    if (val !== null) {
      preferences[key] = val;
    }
  }
  if (Object.keys(preferences).length === 0) {
    preferences.app_theme = 'red';
  }

  const securityHashes: Record<string, string> = {};
  for (const pinKey of PIN_KEYS) {
    const pinVal = await SecureStore.getItemAsync(pinKey);
    if (pinVal) {
      securityHashes[`${pinKey}_hash`] = await hashSensitiveSecret(pinVal, user.uid);
    }
  }

  const updatedAt = new Date().toISOString();
  const deviceId = (await SecureStore.getItemAsync('device_id')) || undefined;
  const planTier = normalizePlanTier(preferences.user_plan);

  // 1. Espelha hashes de PIN no Firebase Storage privado
  if (Object.keys(securityHashes).length > 0) {
    try {
      const secRef = storageRef(storage, `vault_backups/${user.uid}/.vault_security.json`);
      await uploadString(
        secRef,
        JSON.stringify({ version: 2, updatedAt, securityHashes }),
        'raw',
        { contentType: 'application/json' }
      );
    } catch (storageErr) {
      console.warn('Erro ao sincronizar hashes de segurança no Storage:', storageErr);
    }
  }

  // 2. Grava no Firebase Realtime Database seguindo o schema exato (`users/{uid}`)
  try {
    const userPayload: Record<string, any> = {
      email: user.email || null,
      planTier,
      updatedAt,
      preferences,
    };
    if (deviceId) userPayload.device_id = deviceId;
    if (Object.keys(securityHashes).length > 0) {
      userPayload.securityHashes = securityHashes;
    }

    await update(dbRef(rtdb, `users/${user.uid}`), userPayload);

    // Remove qualquer PIN legado em texto puro que exista em `users/{uid}/preferences`
    for (const pinKey of PIN_KEYS) {
      await remove(dbRef(rtdb, `users/${user.uid}/preferences/${pinKey}`)).catch(() => {});
    }
  } catch (error) {
    console.warn('Erro ao sincronizar configurações com o Realtime Database:', error);
  }
};

export const loadSettingsFromCloud = async () => {
  const user = auth.currentUser;
  if (!user) return null;

  try {
    const snapshot = await get(dbRef(rtdb, `users/${user.uid}`));
    if (snapshot.exists()) {
      const data = snapshot.val();
      const prefs: Record<string, any> = { ...(data.preferences || {}) };

      if (data.planTier && !prefs.user_plan) {
        prefs.user_plan = denormalizePlanTier(data.planTier);
      } else if (data.planTier) {
        prefs.user_plan = denormalizePlanTier(data.planTier);
      }

      const localLangChosen = await SecureStore.getItemAsync('language_selected_once');
      for (const [key, val] of Object.entries(prefs)) {
        if (key === 'app_language' && localLangChosen === 'true') continue;
        if (SAFE_PREF_KEYS.includes(key) && val !== null && typeof val === 'string') {
          await SecureStore.setItemAsync(key, val);
        }
      }
      return prefs;
    }
  } catch (error) {
    console.warn('Erro ao carregar configurações do Realtime Database:', error);
  }
  return null;
};

// --- CLOUD VAULT CATALOG NO REALTIME DATABASE (`users/{uid}/vault_files/main/{fileId}`) ---

export const saveCloudFileRecord = async (record: CloudFileRecord) => {
  const user = auth.currentUser;
  if (!user) throw new Error('Usuário não autenticado.');

  const safeId = sanitizeRtdbKey(record.id);
  await set(dbRef(rtdb, `users/${user.uid}/vault_files/main/${safeId}`), {
    ...record,
    id: safeId,
  });
};

const normalizeVaultFileEntry = (key: string, val: any): CloudFileRecord | null => {
  if (!val || typeof val !== 'object') return null;
  const downloadUrl = val.downloadUrl || val.url || val.fileUrl || '';
  const storagePath = val.storagePath || val.path || '';
  if (!downloadUrl && !storagePath && !val.fileName && !val.originalName) return null;

  const fileName = val.fileName || val.name || `${key}.${val.extension || 'jpg'}`;
  const ext =
    val.extension ||
    (fileName.includes('.') ? fileName.split('.').pop()?.toLowerCase() : 'jpg') ||
    'jpg';

  return {
    id: val.id || key,
    fileName,
    originalName: val.originalName || val.name || fileName,
    album: val.album || 'Main',
    extension: ext,
    mimeType: val.mimeType || 'application/octet-stream',
    size: Number(val.size) || 0,
    storagePath,
    downloadUrl,
    deviceId: val.deviceId || val.device_id || undefined,
    uploadedAt: val.uploadedAt || val.syncedAt || val.createdAt || new Date().toISOString(),
  };
};

export const listCloudFileRecords = async (): Promise<CloudFileRecord[]> => {
  const user = auth.currentUser;
  if (!user) return [];

  try {
    const snapshot = await get(dbRef(rtdb, `users/${user.uid}/vault_files`));
    if (!snapshot.exists()) return [];

    const raw = snapshot.val();
    const list: CloudFileRecord[] = [];

    if (raw && typeof raw === 'object') {
      // Suporta estrutura `vault_files/main/{id}` (padrão das regras RTDB)
      if (raw.main && typeof raw.main === 'object') {
        for (const [k, v] of Object.entries(raw.main)) {
          const item = normalizeVaultFileEntry(k, v);
          if (item) list.push(item);
        }
      }
      // Suporta também entradas diretas em `vault_files/{id}` (exceto `main`/`decoy`)
      for (const [k, v] of Object.entries(raw)) {
        if (k === 'main' || k === 'decoy') continue;
        const item = normalizeVaultFileEntry(k, v);
        if (item && !list.some((x) => x.id === item.id)) {
          list.push(item);
        }
      }
    }

    list.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
    return list;
  } catch (error) {
    console.warn('Erro ao listar arquivos da nuvem no Realtime Database:', error);
    return [];
  }
};

export const deleteCloudFileRecord = async (fileId: string) => {
  const user = auth.currentUser;
  if (!user) return;
  const safeId = sanitizeRtdbKey(fileId);
  await remove(dbRef(rtdb, `users/${user.uid}/vault_files/main/${safeId}`)).catch(() => {});
  await remove(dbRef(rtdb, `users/${user.uid}/vault_files/${safeId}`)).catch(() => {});
};

export const deleteAllUserFirestoreData = async (userId: string) => {
  try {
    await remove(dbRef(rtdb, `users/${userId}`));
  } catch (error) {
    console.warn('Erro ao limpar dados do usuário no Realtime Database:', error);
  }
};
