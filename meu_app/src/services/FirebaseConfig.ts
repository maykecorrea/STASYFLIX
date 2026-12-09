import { initializeApp, getApp, getApps } from 'firebase/app';
// @ts-ignore - getReactNativePersistence é exportado pelo bundle RN do firebase/auth em tempo de execução
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: 'AIzaSyC_eubyoduh1lr8nep8-cbrqEaSwM6FZ_g',
  authDomain: 'stashflixapp.firebaseapp.com',
  databaseURL: 'https://stashflixapp-default-rtdb.firebaseio.com',
  projectId: 'stashflixapp',
  storageBucket: 'stashflixapp.firebasestorage.app',
  messagingSenderId: '1064065932739',
  appId: '1:1064065932739:web:31122892778c447ff93176',
  measurementId: 'G-NMQ2R9RJ0X',
};

let app;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage),
});

// Firebase Realtime Database (banco principal ativo em stashflixapp-default-rtdb.firebaseio.com)
const rtdb = getDatabase(app);

// Mantido para compatibilidade caso algum módulo legado importe `db`
const db = getFirestore(app);

// Firebase Storage
const storage = getStorage(app);

export { app, auth, rtdb, db, storage };
