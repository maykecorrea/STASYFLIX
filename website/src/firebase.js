import { initializeApp, getApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyC_eubyoduh1lr8nep8-cbrqEaSwM6FZ_g',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'stashflixapp.firebaseapp.com',
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || 'https://stashflixapp-default-rtdb.firebaseio.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'stashflixapp',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'stashflixapp.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '1064065932739',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:1064065932739:web:31122892778c447ff93176',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-NMQ2R9RJ0X',
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const rtdb = getDatabase(app);
export const storage = getStorage(app);

/**
 * Gera o mesmo hash SHA-256 com salt usado no app mobile (FirebaseDB.ts -> hashSensitiveSecret).
 * Garante compatibilidade bit-a-bit entre Celular e Web sem jamais salvar PIN em texto puro.
 */
export async function hashPinSecret(pin, uid) {
  const payload = `stashflix_v2:${uid}:${pin}`;
  const encoded = new TextEncoder().encode(payload);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function getFriendlyAuthError(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/invalid-email':
      return 'O e-mail informado é inválido.';
    case 'auth/user-not-found':
      return 'Nenhuma conta encontrada com este e-mail.';
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
      return 'E-mail ou senha incorretos. Verifique e tente novamente.';
    case 'auth/email-already-in-use':
      return 'Este e-mail já está cadastrado. Faça login ou recupere sua senha.';
    case 'auth/weak-password':
      return 'A senha é muito fraca. Utilize pelo menos 6 caracteres.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas seguidas. Aguarde alguns minutos antes de tentar novamente.';
    case 'auth/network-request-failed':
      return 'Sem conexão com a internet. Verifique sua rede.';
    default:
      return error?.message || 'Erro inesperado ao autenticar. Tente novamente.';
  }
}
