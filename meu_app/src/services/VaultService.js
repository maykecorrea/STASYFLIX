/* eslint-disable import/namespace */
import * as FileSystem from 'expo-file-system/legacy';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import * as MediaLibrary from 'expo-media-library';
import * as ImageManipulator from 'expo-image-manipulator';
import { ref, uploadBytes, getDownloadURL, deleteObject, listAll, getMetadata } from 'firebase/storage';
import { auth, storage } from './FirebaseConfig';
import {
  saveCloudFileRecord,
  listCloudFileRecords,
  deleteCloudFileRecord,
} from './FirebaseDB';
import { getOrCreateDeviceID, getPresignedUrl, uploadDirectToCloud } from './ApiService';

const VAULT_DIR = FileSystem.documentDirectory + 'SecureVault/';
const DECOY_DIR = FileSystem.documentDirectory + 'DecoyVault/';

const MAX_ENCRYPTABLE_BYTES = 10 * 1024 * 1024; // 10MB limite de segurança de memória no RN

const getBaseDir = (isDecoy = false) => (isDecoy ? DECOY_DIR : VAULT_DIR);

export const sanitizeAlbumName = (name = 'Main') => {
  const cleaned = String(name)
    .trim()
    .replace(/\.\./g, '')
    .replace(/[\/\\:*?"<>|]/g, '-')
    .replace(/^\.+/, '');
  return cleaned || 'Main';
};

export const extractExtension = (uri = '') => {
  const cleanUri = String(uri).split('?')[0].split('#')[0];
  const lastSegment = cleanUri.split('/').pop() || '';
  if (!lastSegment.includes('.')) return 'jpg';
  const ext = lastSegment.split('.').pop()?.toLowerCase() || 'jpg';
  if (ext === 'svault' || ext.length > 6 || !/^[a-z0-9]+$/.test(ext)) {
    return 'jpg';
  }
  return ext;
};

export const getMimeType = (ext = 'jpg') => {
  const map = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
    heic: 'image/heic',
    mp4: 'video/mp4',
    mov: 'video/quicktime',
    m4v: 'video/x-m4v',
    avi: 'video/x-msvideo',
    mkv: 'video/x-matroska',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    m4a: 'audio/mp4',
    aac: 'audio/aac',
    caf: 'audio/x-caf',
    '3gp': 'audio/3gpp',
    pdf: 'application/pdf',
  };
  return map[String(ext).toLowerCase()] || 'application/octet-stream';
};

const safeSecureKey = (prefix, rawName) => {
  // SecureStore permite apenas [a-zA-Z0-9._-]
  const safe = String(rawName).replace(/[^a-zA-Z0-9._-]/g, '_');
  return `${prefix}${safe}`.slice(0, 120);
};

export const initVault = async (isDecoy = false) => {
  const dir = getBaseDir(isDecoy);
  const dirInfo = await FileSystem.getInfoAsync(dir);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  }

  const mainInfo = await FileSystem.getInfoAsync(dir + 'Main/');
  if (!mainInfo.exists) {
    await FileSystem.makeDirectoryAsync(dir + 'Main/', { intermediates: true });
  }

  const trashInfo = await FileSystem.getInfoAsync(dir + 'Trash/');
  if (!trashInfo.exists) {
    await FileSystem.makeDirectoryAsync(dir + 'Trash/', { intermediates: true });
  }
};

export const getAlbums = async (isDecoy = false) => {
  await initVault(isDecoy);
  const dir = getBaseDir(isDecoy);
  const items = await FileSystem.readDirectoryAsync(dir);

  const albums = [];
  for (const item of items) {
    if (item === 'Trash' || item === 'cloud_catalog.json') continue;
    const info = await FileSystem.getInfoAsync(dir + item);
    if (info.isDirectory) {
      let previewUri = null;
      let fileCount = 0;
      try {
        const files = await FileSystem.readDirectoryAsync(dir + item);
        const mainFiles = files.filter((f) => !f.endsWith('_thumb'));
        fileCount = mainFiles.length;
        const thumbFile = files.find((f) => f.endsWith('_thumb'));

        if (thumbFile) {
          const fileContent = await FileSystem.readAsStringAsync(dir + item + '/' + thumbFile, {
            encoding: FileSystem.EncodingType.UTF8,
          });
          const decryptedBase64 = fileContent.split('').reverse().join('');
          previewUri = `data:image/jpeg;base64,${decryptedBase64}`;
        }
      } catch {
        // Ignora erro de preview corrompido
      }

      albums.push({ id: item, name: item, previewUri, fileCount });
    }
  }
  return albums;
};

export const createAlbum = async (albumName, isDecoy = false) => {
  await initVault(isDecoy);
  const safeName = sanitizeAlbumName(albumName);
  const dir = getBaseDir(isDecoy);
  const albumPath = dir + safeName + '/';
  const info = await FileSystem.getInfoAsync(albumPath);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(albumPath, { intermediates: true });
  }
  return safeName;
};

// --- SENHA DE ÁLBUM (COM HASH SHA-256 + COMPATIBILIDADE RETROATIVA) ---

export const setAlbumPassword = async (albumName, password) => {
  const safeName = sanitizeAlbumName(albumName);
  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `album_pwd:${safeName}:${password}`
  );
  await SecureStore.setItemAsync(safeSecureKey('pwd_false_', safeName), `sha256:${hash}`);
};

export const verifyAlbumPassword = async (albumName, inputPassword) => {
  const safeName = sanitizeAlbumName(albumName);
  const stored = await SecureStore.getItemAsync(safeSecureKey('pwd_false_', safeName));
  if (!stored) return true;

  if (stored.startsWith('sha256:')) {
    const expectedHash = stored.slice('sha256:'.length);
    const inputHash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      `album_pwd:${safeName}:${inputPassword}`
    );
    return inputHash === expectedHash;
  }

  // Compatibilidade com senhas legadas (migra automaticamente para hash ao validar)
  if (inputPassword === stored) {
    await setAlbumPassword(safeName, inputPassword);
    return true;
  }
  return false;
};

export const isAlbumPasswordProtected = async (albumName) => {
  const safeName = sanitizeAlbumName(albumName);
  const stored = await SecureStore.getItemAsync(safeSecureKey('pwd_false_', safeName));
  return !!stored;
};

export const removeAlbumPassword = async (albumName) => {
  const safeName = sanitizeAlbumName(albumName);
  await SecureStore.deleteItemAsync(safeSecureKey('pwd_false_', safeName));
};

const generateSecureFilename = async (originalUri) => {
  const randomSeed = `${originalUri}_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    randomSeed
  );
  return `${hash}.svault`;
};

export const importToAlbum = async (sourceUri, albumName = 'Main', isDecoy = false, explicitMeta = null) => {
  await initVault(isDecoy);
  const safeAlbum = sanitizeAlbumName(albumName);
  const dir = getBaseDir(isDecoy);

  const albumDir = dir + safeAlbum + '/';
  try {
    const albumDirInfo = await FileSystem.getInfoAsync(albumDir);
    if (!albumDirInfo.exists) {
      await FileSystem.makeDirectoryAsync(albumDir, { intermediates: true });
    }
  } catch {
    await FileSystem.makeDirectoryAsync(albumDir, { intermediates: true });
  }

  const secureFilename = await generateSecureFilename(sourceUri);
  const destUri = albumDir + secureFilename;

  const fileInfo = await FileSystem.getInfoAsync(sourceUri);
  const fileSize = fileInfo.exists && typeof fileInfo.size === 'number' ? fileInfo.size : 0;
  const isHeavy = fileSize > MAX_ENCRYPTABLE_BYTES;

  // Geração da miniatura leve (_thumb)
  let thumbBase64 = '';
  try {
    const manipResult = await ImageManipulator.manipulateAsync(
      sourceUri,
      [{ resize: { width: 180 } }],
      { compress: 0.4, format: ImageManipulator.SaveFormat.JPEG }
    );
    thumbBase64 = await FileSystem.readAsStringAsync(manipResult.uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    await FileSystem.deleteAsync(manipResult.uri, { idempotent: true });
  } catch {
    thumbBase64 =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
  }

  const obfuscatedThumb = thumbBase64.split('').reverse().join('');
  await FileSystem.writeAsStringAsync(destUri + '_thumb', obfuscatedThumb, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  if (isHeavy) {
    throw new Error(
      'Arquivos maiores que 10MB não são suportados com criptografia on-device na versão atual para evitar estouro de memória.'
    );
  } else {
    try {
      const QuickCrypto = await import('react-native-quick-crypto');
      const userPin = (await SecureStore.getItemAsync('user_pin')) || 'default';

      const fileBase64 = await FileSystem.readAsStringAsync(sourceUri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const key = QuickCrypto.createHash('sha256').update(String(userPin)).digest();
      const iv = QuickCrypto.randomBytes(16);

      const cipher = QuickCrypto.createCipheriv('aes-256-cbc', key, iv);
      let encrypted = cipher.update(fileBase64, 'utf8', 'base64');
      encrypted += cipher.final('base64');

      const finalPayload = iv.toString('hex') + ':' + encrypted;
      await FileSystem.writeAsStringAsync(destUri, finalPayload, {
        encoding: FileSystem.EncodingType.UTF8,
      });
    } catch {
      await FileSystem.deleteAsync(destUri + '_thumb', { idempotent: true });
      throw new Error('Módulo de criptografia indisponível. Salvamento abortado por segurança.');
    }
  }

  const extension = explicitMeta?.extension || extractExtension(sourceUri);
  const rawBaseName =
    explicitMeta?.originalName ||
    String(sourceUri).split('?')[0].split('/').pop() ||
    `midia_${Date.now()}.${extension}`;

  await SecureStore.setItemAsync(safeSecureKey('meta_', secureFilename), extension);
  await SecureStore.setItemAsync(safeSecureKey('orig_', secureFilename), rawBaseName);
  await SecureStore.setItemAsync(safeSecureKey('size_', secureFilename), String(fileSize));

  return destUri;
};

export const getAlbumFiles = async (albumName = 'Main', isDecoy = false) => {
  const safeAlbum = sanitizeAlbumName(albumName);
  const dir = getBaseDir(isDecoy);
  const albumPath = dir + safeAlbum + '/';
  const info = await FileSystem.getInfoAsync(albumPath);
  if (!info.exists) return [];

  const files = await FileSystem.readDirectoryAsync(albumPath);
  const mainFiles = files.filter((f) => !f.endsWith('_thumb'));

  return mainFiles.map((file) => ({
    id: file,
    uri: albumPath + file,
    thumbUri: files.includes(file + '_thumb') ? albumPath + file + '_thumb' : null,
    name: file,
  }));
};

export const exportFromVault = async (vaultUri, customPassword = null) => {
  let tempUri = null;
  try {
    const fileName = vaultUri.split('/').pop();
    const isHeavy = await SecureStore.getItemAsync(safeSecureKey('is_heavy_', fileName));
    const extension = (await SecureStore.getItemAsync(safeSecureKey('meta_', fileName))) || 'jpg';
    tempUri = FileSystem.cacheDirectory + `export_${Date.now()}.${extension}`;

    if (isHeavy === 'true') {
      await FileSystem.copyAsync({ from: vaultUri, to: tempUri });
    } else {
      const decryptedUri = await decryptFile(vaultUri, customPassword);
      if (!decryptedUri) return false;
      await FileSystem.copyAsync({ from: decryptedUri, to: tempUri });
      await FileSystem.deleteAsync(decryptedUri, { idempotent: true });
    }

    const { status } = await MediaLibrary.requestPermissionsAsync();
    if (status !== 'granted') {
      return false;
    }

    await MediaLibrary.saveToLibraryAsync(tempUri);
    await FileSystem.deleteAsync(vaultUri, { idempotent: true });
    await FileSystem.deleteAsync(vaultUri + '_thumb', { idempotent: true });
    return true;
  } catch {
    return false;
  } finally {
    if (tempUri) {
      await FileSystem.deleteAsync(tempUri, { idempotent: true }).catch(() => {});
    }
  }
};

export const renameAlbum = async (oldName, newName, isDecoy = false) => {
  const safeOld = sanitizeAlbumName(oldName);
  const safeNew = sanitizeAlbumName(newName);
  if (safeOld === safeNew) return;

  const dir = getBaseDir(isDecoy);
  const oldPath = dir + safeOld + '/';
  const newPath = dir + safeNew + '/';
  await FileSystem.moveAsync({ from: oldPath, to: newPath });

  const oldPwdKey = safeSecureKey('pwd_false_', safeOld);
  const newPwdKey = safeSecureKey('pwd_false_', safeNew);
  const pwd = await SecureStore.getItemAsync(oldPwdKey);
  if (pwd) {
    await SecureStore.setItemAsync(newPwdKey, pwd);
    await SecureStore.deleteItemAsync(oldPwdKey);
  }
};

export const deleteAlbum = async (albumName, isDecoy = false) => {
  const safeName = sanitizeAlbumName(albumName);
  const dir = getBaseDir(isDecoy);
  const albumPath = dir + safeName + '/';
  await FileSystem.deleteAsync(albumPath, { idempotent: true });
  await SecureStore.deleteItemAsync(safeSecureKey('pwd_false_', safeName));
};

export const moveFileBetweenAlbums = async (fileUri, destAlbum, isDecoy = false) => {
  await initVault(isDecoy);
  const safeDest = sanitizeAlbumName(destAlbum);
  const dir = getBaseDir(isDecoy);
  const destDir = dir + safeDest + '/';

  const dirInfo = await FileSystem.getInfoAsync(destDir);
  if (!dirInfo.exists) {
    await FileSystem.makeDirectoryAsync(destDir, { intermediates: true });
  }

  const fileName = fileUri.split('/').pop();
  const destUri = destDir + fileName;
  await FileSystem.moveAsync({ from: fileUri, to: destUri });

  // Move também a miniatura (_thumb) se existir
  const thumbInfo = await FileSystem.getInfoAsync(fileUri + '_thumb');
  if (thumbInfo.exists) {
    await FileSystem.moveAsync({ from: fileUri + '_thumb', to: destUri + '_thumb' });
  }
  return destUri;
};

// --- LIXEIRA INTELIGENTE (COM SUPORTE A MINIATURAS) ---

export const moveToTrash = async (vaultUri, isDecoy = false) => {
  await initVault(isDecoy);
  const dir = getBaseDir(isDecoy);
  const fileName = vaultUri.split('/').pop();
  const trashUri = dir + 'Trash/' + fileName;

  await SecureStore.setItemAsync(safeSecureKey('trash_origin_', fileName), vaultUri);
  await FileSystem.moveAsync({ from: vaultUri, to: trashUri });

  const thumbInfo = await FileSystem.getInfoAsync(vaultUri + '_thumb');
  if (thumbInfo.exists) {
    await FileSystem.moveAsync({ from: vaultUri + '_thumb', to: trashUri + '_thumb' });
  }
  return true;
};

export const getTrashFiles = async (isDecoy = false) => {
  const dir = getBaseDir(isDecoy);
  const trashPath = dir + 'Trash/';
  const info = await FileSystem.getInfoAsync(trashPath);
  if (!info.exists) return [];

  const files = await FileSystem.readDirectoryAsync(trashPath);
  const mainFiles = files.filter((f) => !f.endsWith('_thumb'));

  const result = [];
  for (const file of mainFiles) {
    const originalName = (await SecureStore.getItemAsync(safeSecureKey('orig_', file))) || file;
    const ext = (await SecureStore.getItemAsync(safeSecureKey('meta_', file))) || 'jpg';
    result.push({
      id: file,
      uri: trashPath + file,
      name: file,
      displayName: originalName,
      extension: ext,
    });
  }
  return result;
};

export const restoreFromTrash = async (trashUri, isDecoy = false) => {
  const fileName = trashUri.split('/').pop();
  const originKey = safeSecureKey('trash_origin_', fileName);
  let originUri = await SecureStore.getItemAsync(originKey);

  if (!originUri) {
    await initVault(isDecoy);
    originUri = getBaseDir(isDecoy) + 'Main/' + fileName;
  }

  // Garante que o álbum de origem ainda existe
  const parentDir = originUri.substring(0, originUri.lastIndexOf('/') + 1);
  const parentInfo = await FileSystem.getInfoAsync(parentDir);
  if (!parentInfo.exists) {
    await FileSystem.makeDirectoryAsync(parentDir, { intermediates: true });
  }

  await FileSystem.moveAsync({ from: trashUri, to: originUri });

  const thumbInfo = await FileSystem.getInfoAsync(trashUri + '_thumb');
  if (thumbInfo.exists) {
    await FileSystem.moveAsync({ from: trashUri + '_thumb', to: originUri + '_thumb' });
  }

  await SecureStore.deleteItemAsync(originKey);
  return true;
};

export const emptyTrash = async (isDecoy = false) => {
  const dir = getBaseDir(isDecoy);
  const trashPath = dir + 'Trash/';
  await FileSystem.deleteAsync(trashPath, { idempotent: true });
  await initVault(isDecoy);
  return true;
};

// --- BACKUP EM NUVEM MULTI-DISPOSITIVO & RESTAURAÇÃO COMPLETA (FIREBASE STORAGE + FIRESTORE + GO BACKEND) ---

const saveLocalCloudCatalogCache = async (catalog, isDecoy = false) => {
  try {
    await initVault(isDecoy);
    const catalogPath = getBaseDir(isDecoy) + 'cloud_catalog.json';
    await FileSystem.writeAsStringAsync(catalogPath, JSON.stringify(catalog), {
      encoding: FileSystem.EncodingType.UTF8,
    });
  } catch {
    // Cache offline opcional
  }
};

const readLocalCloudCatalogCache = async (isDecoy = false) => {
  try {
    const catalogPath = getBaseDir(isDecoy) + 'cloud_catalog.json';
    const info = await FileSystem.getInfoAsync(catalogPath);
    if (info.exists) {
      const content = await FileSystem.readAsStringAsync(catalogPath);
      return JSON.parse(content);
    }
  } catch {
    // Sem cache
  }
  return [];
};

const listCloudFilesFromStorage = async (uid) => {
  const results = [];
  const rootRef = ref(storage, `vault_backups/${uid}`);
  const rootList = await listAll(rootRef);

  const collectFolder = async (folderRef, albumName) => {
    const folderList = await listAll(folderRef);
    for (const itemRef of folderList.items) {
      try {
        const [meta, downloadUrl] = await Promise.all([getMetadata(itemRef), getDownloadURL(itemRef)]);
        const fileName = itemRef.name;
        const ext = extractExtension(fileName);
        const fileId = fileName.replace(new RegExp(`\\.${ext}$`, 'i'), '');
        results.push({
          id: fileId,
          fileName,
          originalName: meta.customMetadata?.originalName || fileName,
          album: meta.customMetadata?.album || albumName,
          extension: ext,
          mimeType: meta.contentType || getMimeType(ext),
          size: Number(meta.size) || 0,
          storagePath: itemRef.fullPath,
          downloadUrl,
          uploadedAt: meta.timeCreated || new Date().toISOString(),
        });
      } catch {}
    }
  };

  for (const prefixRef of rootList.prefixes) {
    await collectFolder(prefixRef, prefixRef.name);
  }
  for (const itemRef of rootList.items) {
    if (itemRef.name.startsWith('.')) continue;
    try {
      const [meta, downloadUrl] = await Promise.all([getMetadata(itemRef), getDownloadURL(itemRef)]);
      const fileName = itemRef.name;
      const ext = extractExtension(fileName);
      const fileId = fileName.replace(new RegExp(`\\.${ext}$`, 'i'), '');
      results.push({
        id: fileId,
        fileName,
        originalName: meta.customMetadata?.originalName || fileName,
        album: meta.customMetadata?.album || 'Main',
        extension: ext,
        mimeType: meta.contentType || getMimeType(ext),
        size: Number(meta.size) || 0,
        storagePath: itemRef.fullPath,
        downloadUrl,
        uploadedAt: meta.timeCreated || new Date().toISOString(),
      });
    } catch {}
  }

  results.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
  return results;
};

export const getCloudCatalog = async (isDecoy = false) => {
  // Cofre falso não sincroniza com a nuvem real da conta
  if (isDecoy) {
    return readLocalCloudCatalogCache(true);
  }

  const user = auth.currentUser;
  if (user) {
    try {
      let remoteRecords = await listCloudFileRecords();
      if (!remoteRecords || remoteRecords.length === 0) {
        // Fallback direto para Firebase Storage (funciona mesmo sem Firestore inicializado)
        remoteRecords = await listCloudFilesFromStorage(user.uid);
      }
      if (remoteRecords) {
        const mapped = await Promise.all(
          remoteRecords.map(async (rec) => {
            const localRef = await SecureStore.getItemAsync(safeSecureKey('cloud_local_', rec.id));
            return {
              ...rec,
              name: rec.originalName || rec.fileName || rec.id,
              isDownloadedLocally: !!localRef,
            };
          })
        );
        await saveLocalCloudCatalogCache(mapped, false);
        return mapped;
      }
    } catch {
      // Offline — usa cache local
    }
  }

  return readLocalCloudCatalogCache(isDecoy);
};

export const markFileAsSynced = async (fileName, albumName, extension, isDecoy = false) => {
  const catalog = await readLocalCloudCatalogCache(isDecoy);
  if (!catalog.some((item) => item.id === fileName || item.fileName === fileName)) {
    catalog.unshift({
      id: fileName,
      fileName,
      originalName: fileName,
      name: fileName,
      album: albumName,
      extension,
      syncedAt: new Date().toISOString(),
      uploadedAt: new Date().toISOString(),
      isDownloadedLocally: true,
    });
    await saveLocalCloudCatalogCache(catalog, isDecoy);
  }
};

/**
 * Faz upload de um arquivo do cofre local para o Firebase Storage da conta do usuário
 * (e registra os metadados no Firestore para acesso em outros celulares e no Desktop/Homepage).
 */
export const uploadFileToCloud = async (vaultUri, fileName, albumName = 'Main', isDecoy = false) => {
  if (isDecoy) return false;
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Faça login na sua conta para sincronizar com a nuvem.');
  }

  const safeAlbum = sanitizeAlbumName(albumName);
  const fileId = String(fileName).replace(/\.svault$/i, '');
  const ext = (await SecureStore.getItemAsync(safeSecureKey('meta_', fileName))) || extractExtension(vaultUri);
  const originalName =
    (await SecureStore.getItemAsync(safeSecureKey('orig_', fileName))) || `${fileId.slice(0, 12)}.${ext}`;
  const mimeType = getMimeType(ext);

  let tempDecryptedUri = null;
  try {
    // 1. Descriptografa localmente para subir o arquivo pronto para restauração multi-dispositivo e download Desktop
    //    (protegido por TLS em trânsito e Firebase Storage Auth/UID em repouso)
    if (String(vaultUri).endsWith('.svault')) {
      tempDecryptedUri = await decryptFile(vaultUri, null);
      if (!tempDecryptedUri) {
        throw new Error('Não foi possível preparar o arquivo para backup.');
      }
    } else {
      tempDecryptedUri = vaultUri;
    }

    const fileInfo = await FileSystem.getInfoAsync(tempDecryptedUri);
    const fileSize = fileInfo.exists && typeof fileInfo.size === 'number' ? fileInfo.size : 0;

    // 2. Converte o arquivo local para Blob e envia para Firebase Storage
    const response = await fetch(tempDecryptedUri);
    const blob = await response.blob();

    const storagePath = `vault_backups/${user.uid}/${safeAlbum}/${fileId}.${ext}`;
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, blob, {
      contentType: mimeType,
      customMetadata: {
        uid: user.uid,
        album: safeAlbum,
        originalName,
      },
    });

    const downloadUrl = await getDownloadURL(storageRef);
    const deviceId = await getOrCreateDeviceID();

    // 3. Registra no Firestore (non-blocking: o arquivo já está seguro no Firebase Storage)
    try {
      await saveCloudFileRecord({
        id: fileId,
        fileName: `${fileId}.${ext}`,
        originalName,
        album: safeAlbum,
        extension: ext,
        mimeType,
        size: fileSize,
        storagePath,
        downloadUrl,
        deviceId,
        uploadedAt: new Date().toISOString(),
      });
    } catch {
      // Caso o banco Firestore ainda não tenha sido criado, o fallback via Storage listAll garante visibilidade total
    }

    // Marca que este arquivo já existe localmente neste dispositivo
    await SecureStore.setItemAsync(safeSecureKey('cloud_local_', fileId), vaultUri);
    await markFileAsSynced(fileId, safeAlbum, ext, false);

    // 4. Sincronização espelhada opcional com o Go Backend (se configurado e online)
    try {
      const authData = await getPresignedUrl(`${fileId}.${ext}`, safeAlbum, originalName);
      if (authData && authData.presigned_url) {
        await uploadDirectToCloud(authData.presigned_url, tempDecryptedUri);
      }
    } catch {
      // Go backend é opcional quando Firebase Storage já concluiu com sucesso
    }

    return true;
  } catch (error) {
    console.warn('Erro no upload para a nuvem:', error);
    return false;
  } finally {
    if (tempDecryptedUri && tempDecryptedUri !== vaultUri) {
      await FileSystem.deleteAsync(tempDecryptedUri, { idempotent: true }).catch(() => {});
    }
  }
};

/**
 * @param {boolean} [isDecoy=false]
 * @param {((done: number, total: number, label: string) => void) | null} [onProgress=null]
 */
export const syncVaultToCloud = async (isDecoy = false, onProgress = null) => {
  if (isDecoy) return { uploaded: 0, skipped: 0, failed: 0, total: 0 };

  const existingCloud = await getCloudCatalog(false);
  const existingIds = new Set(existingCloud.map((f) => f.id));

  const albums = await getAlbums(false);
  const allTasks = [];

  for (const album of albums) {
    const files = await getAlbumFiles(album.name, false);
    for (const file of files) {
      allTasks.push({ file, albumName: album.name });
    }
  }

  let uploaded = 0;
  let skipped = 0;
  let failed = 0;
  const total = allTasks.length;

  for (let i = 0; i < total; i++) {
    const { file, albumName } = allTasks[i];
    const fileId = file.name.replace(/\.svault$/i, '');

    if (onProgress) {
      onProgress(i + 1, total, albumName);
    }

    if (existingIds.has(fileId)) {
      skipped++;
      continue;
    }

    try {
      const success = await uploadFileToCloud(file.uri, file.name, albumName, false);
      if (success) {
        uploaded++;
      } else {
        failed++;
      }
    } catch {
      failed++;
    }
  }

  return { uploaded, skipped, failed, total };
};

/**
 * Baixa um arquivo da nuvem (Firebase Storage) e importa criptografado para o cofre local.
 * Permite restaurar arquivos ao logar na mesma conta em outro celular.
 */
export const downloadCloudFileToVault = async (cloudFile, isDecoy = false) => {
  if (!cloudFile) return false;
  let tempDownloadUri = null;

  try {
    let downloadUrl = cloudFile.downloadUrl;
    if (!downloadUrl && cloudFile.storagePath) {
      downloadUrl = await getDownloadURL(ref(storage, cloudFile.storagePath));
    }
    if (!downloadUrl) {
      throw new Error('URL de download indisponível para este arquivo.');
    }

    const ext = cloudFile.extension || extractExtension(cloudFile.originalName || cloudFile.fileName || '');
    const safeAlbum = sanitizeAlbumName(cloudFile.album || 'Main');
    tempDownloadUri = FileSystem.cacheDirectory + `cloud_restore_${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;

    const downloadResult = await FileSystem.downloadAsync(downloadUrl, tempDownloadUri);
    if (downloadResult.status !== 200) {
      throw new Error(`Falha ao baixar arquivo (HTTP ${downloadResult.status}).`);
    }

    const importedUri = await importToAlbum(tempDownloadUri, safeAlbum, isDecoy, {
      extension: ext,
      originalName: cloudFile.originalName || cloudFile.name || `${cloudFile.id}.${ext}`,
    });

    await SecureStore.setItemAsync(safeSecureKey('cloud_local_', cloudFile.id), importedUri);
    return true;
  } catch (error) {
    console.warn('Erro ao baixar arquivo da nuvem:', error);
    return false;
  } finally {
    if (tempDownloadUri) {
      await FileSystem.deleteAsync(tempDownloadUri, { idempotent: true }).catch(() => {});
    }
  }
};

/**
 * Restaura TODOS os arquivos da nuvem da conta logada para este dispositivo,
 * recriando todos os álbuns automaticamente e pulando itens já restaurados.
 * @param {boolean} [isDecoy=false]
 * @param {((done: number, total: number, label: string) => void) | null} [onProgress=null]
 */
export const restoreAllFromCloud = async (isDecoy = false, onProgress = null) => {
  const cloudFiles = await getCloudCatalog(isDecoy);
  const total = cloudFiles.length;
  let downloaded = 0;
  let skipped = 0;
  let failed = 0;

  for (let i = 0; i < total; i++) {
    const item = cloudFiles[i];
    if (onProgress) {
      onProgress(i + 1, total, item.originalName || item.name || item.id);
    }

    const existingLocalUri = await SecureStore.getItemAsync(safeSecureKey('cloud_local_', item.id));
    if (existingLocalUri) {
      const info = await FileSystem.getInfoAsync(existingLocalUri);
      if (info.exists) {
        skipped++;
        continue;
      }
    }

    const ok = await downloadCloudFileToVault(item, isDecoy);
    if (ok) {
      downloaded++;
    } else {
      failed++;
    }
  }

  return { downloaded, skipped, failed, total };
};

export const deleteCloudFile = async (cloudFile) => {
  try {
    if (cloudFile.storagePath) {
      const fileRef = ref(storage, cloudFile.storagePath);
      await deleteObject(fileRef).catch(() => {});
    }
    await deleteCloudFileRecord(cloudFile.id);
    await SecureStore.deleteItemAsync(safeSecureKey('cloud_local_', cloudFile.id)).catch(() => {});
    return true;
  } catch (error) {
    console.warn('Erro ao excluir arquivo da nuvem:', error);
    return false;
  }
};

export const deleteAllCloudBackupFiles = async () => {
  try {
    const cloudFiles = await listCloudFileRecords();
    for (const file of cloudFiles) {
      if (file.storagePath) {
        await deleteObject(ref(storage, file.storagePath)).catch(() => {});
      }
    }
  } catch (error) {
    console.warn('Erro ao apagar arquivos do Firebase Storage:', error);
  }
};

// --- PERFORMANCE E SEGURANÇA ---

export const cleanCache = async () => {
  try {
    const cacheDir = FileSystem.cacheDirectory;
    const files = await FileSystem.readDirectoryAsync(cacheDir);
    for (const file of files) {
      const filePath = cacheDir + file;
      const info = await FileSystem.getInfoAsync(filePath);
      if (!info.isDirectory) {
        await FileSystem.deleteAsync(filePath, { idempotent: true });
      }
    }
  } catch {
    // Ignora erros de limpeza de cache
  }
};

export const nukeRealVault = async () => {
  try {
    await FileSystem.deleteAsync(VAULT_DIR, { idempotent: true });
    await cleanCache();
  } catch {}
};

export const nukeVault = async () => {
  try {
    await FileSystem.deleteAsync(VAULT_DIR, { idempotent: true });
    await FileSystem.deleteAsync(DECOY_DIR, { idempotent: true });
    await cleanCache();
  } catch {}
};

// --- ARQUIVOS PROTEGIDOS POR SENHA INDIVIDUAL ---

export const isFilePasswordProtected = async (fileName) => {
  try {
    const val = await SecureStore.getItemAsync(safeSecureKey('file_pwd_enabled_', fileName));
    return val === 'true';
  } catch {
    return false;
  }
};

export const verifyFilePassword = async (fileName, password) => {
  try {
    const isProtected = await SecureStore.getItemAsync(safeSecureKey('file_pwd_enabled_', fileName));
    if (isProtected !== 'true') return true;

    let passwordHash;
    try {
      const QuickCrypto = await import('react-native-quick-crypto');
      passwordHash = QuickCrypto.createHash('sha256').update(String(password)).digest('hex');
    } catch {
      passwordHash = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        String(password)
      );
    }

    const savedHash = await SecureStore.getItemAsync(safeSecureKey('file_pwd_hash_', fileName));
    return passwordHash === savedHash;
  } catch {
    return false;
  }
};

/**
 * @param {string} vaultUri
 * @param {string | null} [customPassword=null]
 */
export const decryptFile = async (vaultUri, customPassword = null) => {
  try {
    const fileName = vaultUri.split('/').pop();
    const isHeavy = await SecureStore.getItemAsync(safeSecureKey('is_heavy_', fileName));
    const extension = (await SecureStore.getItemAsync(safeSecureKey('meta_', fileName))) || 'jpg';
    const tempFileUri = FileSystem.cacheDirectory + `view_temp_${fileName}.${extension}`;

    if (isHeavy === 'true') {
      await FileSystem.copyAsync({ from: vaultUri, to: tempFileUri });
      return tempFileUri;
    }

    const fileContent = await FileSystem.readAsStringAsync(vaultUri, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    let decryptedBase64 = '';

    if (fileContent.startsWith('fallback_pwd_enc:')) {
      const payload = fileContent.substring('fallback_pwd_enc:'.length);
      decryptedBase64 = payload.split('').reverse().join('');
    } else if (fileContent.includes(':')) {
      const parts = fileContent.split(':');
      const ivHex = parts[0];
      const encrypted = parts[1];

      const QuickCrypto = await import('react-native-quick-crypto');
      let decryptionKey = customPassword;
      if (!decryptionKey) {
        decryptionKey = (await SecureStore.getItemAsync('user_pin')) || 'default';
      }

      const key = QuickCrypto.createHash('sha256').update(String(decryptionKey)).digest();
      const iv = QuickCrypto.Buffer.from(ivHex, 'hex');
      const decipher = QuickCrypto.createDecipheriv('aes-256-cbc', key, iv);
      decryptedBase64 = decipher.update(encrypted, 'base64', 'utf8');
      decryptedBase64 += decipher.final('utf8');
    } else {
      decryptedBase64 = fileContent.split('').reverse().join('');
    }

    await FileSystem.writeAsStringAsync(tempFileUri, decryptedBase64, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return tempFileUri;
  } catch {
    return null;
  }
};

export const encryptFileWithPassword = async (vaultUri, newPassword) => {
  try {
    const fileName = vaultUri.split('/').pop();
    const fileContent = await FileSystem.readAsStringAsync(vaultUri, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    let rawBase64 = '';

    if (fileContent.startsWith('fallback_pwd_enc:')) {
      const payload = fileContent.substring('fallback_pwd_enc:'.length);
      rawBase64 = payload.split('').reverse().join('');
    } else if (fileContent.includes(':')) {
      const parts = fileContent.split(':');
      const ivHex = parts[0];
      const encrypted = parts[1];

      const QuickCrypto = await import('react-native-quick-crypto');
      const userPin = (await SecureStore.getItemAsync('user_pin')) || 'default';
      const key = QuickCrypto.createHash('sha256').update(String(userPin)).digest();
      const iv = QuickCrypto.Buffer.from(ivHex, 'hex');
      const decipher = QuickCrypto.createDecipheriv('aes-256-cbc', key, iv);
      rawBase64 = decipher.update(encrypted, 'base64', 'utf8');
      rawBase64 += decipher.final('utf8');
    } else {
      rawBase64 = fileContent.split('').reverse().join('');
    }

    let finalPayload = '';
    let passwordHash = '';

    try {
      const QuickCrypto = await import('react-native-quick-crypto');
      const key = QuickCrypto.createHash('sha256').update(String(newPassword)).digest();
      const iv = QuickCrypto.randomBytes(16);
      const cipher = QuickCrypto.createCipheriv('aes-256-cbc', key, iv);
      let encrypted = cipher.update(rawBase64, 'utf8', 'base64');
      encrypted += cipher.final('base64');

      finalPayload = iv.toString('hex') + ':' + encrypted;
      passwordHash = QuickCrypto.createHash('sha256').update(String(newPassword)).digest('hex');
    } catch {
      throw new Error('Módulo nativo indisponível para alterar senha. Ação abortada.');
    }

    await FileSystem.writeAsStringAsync(vaultUri, finalPayload, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    await SecureStore.setItemAsync(safeSecureKey('file_pwd_enabled_', fileName), 'true');
    await SecureStore.setItemAsync(safeSecureKey('file_pwd_hash_', fileName), passwordHash);
    return true;
  } catch {
    return false;
  }
};
