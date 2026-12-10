import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState, useEffect, useRef } from 'react';
import { AppState, AppStateStatus, BackHandler, Alert } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { useFonts, SpaceGrotesk_700Bold, SpaceGrotesk_400Regular } from '@expo-google-fonts/space-grotesk';
import { Inter_400Regular, Inter_600SemiBold } from '@expo-google-fonts/inter';
import * as SplashScreen from 'expo-splash-screen';
import * as ScreenCapture from 'expo-screen-capture';
import 'react-native-reanimated';
import { onAuthStateChanged } from 'firebase/auth';

import { triggerCustomAlert } from '@/src/services/CustomAlertService';
import { CustomAlertModal } from '@/components/CustomAlertModal';
import { useColorScheme } from '@/hooks/use-color-scheme';
import LockScreen from '@/components/LockScreen';
import { FirstLaunchLanguageModal } from '@/components/FirstLaunchLanguageModal';
import { AppProvider } from '@/src/contexts/AppContext';
import { auth } from '@/src/services/FirebaseConfig';

// Patch global Alert.alert para utilizar o modal estilizado do app
Alert.alert = (title, message, buttons) => {
  triggerCustomAlert(title || '', message || '', buttons);
};

SplashScreen.preventAutoHideAsync();

// Proteção Anti-Print inicial
(async () => {
  try {
    const blockPrints = await SecureStore.getItemAsync('block_prints_enabled');
    if (blockPrints === 'true') {
      await ScreenCapture.preventScreenCaptureAsync();
    } else {
      await ScreenCapture.allowScreenCaptureAsync();
    }
  } catch {
    // Ignorado em plataformas sem suporte
  }
})();

export const unstable_settings = {
  anchor: '(drawer)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const appState = useRef(AppState.currentState);
  const [isLocked, setIsLocked] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [authInitialized, setAuthInitialized] = useState(false);
  const [languageGateChecked, setLanguageGateChecked] = useState(false);
  const [showFirstLaunchLanguage, setShowFirstLaunchLanguage] = useState(false);
  const segments = useSegments();
  const router = useRouter();

  const [fontsLoaded] = useFonts({
    SpaceGrotesk_400Regular,
    SpaceGrotesk_700Bold,
    Inter_400Regular,
    Inter_600SemiBold,
  });

  // Verifica se o idioma já foi escolhido na primeira abertura neste dispositivo
  useEffect(() => {
    SecureStore.getItemAsync('language_selected_once')
      .then((val) => {
        if (val !== 'true') {
          setShowFirstLaunchLanguage(true);
        }
      })
      .catch(() => {
        setShowFirstLaunchLanguage(true);
      })
      .finally(() => {
        setLanguageGateChecked(true);
      });
  }, []);

  useEffect(() => {
    const subscriber = onAuthStateChanged(auth, (authUser) => {
      setUser(authUser);
      if (!authUser) {
        // Garante que a tela de login nunca fique bloqueada atrás do LockScreen após logout
        setIsLocked(false);
      }
      setAuthInitialized(true);
    });
    return subscriber;
  }, []);

  useEffect(() => {
    if (!authInitialized) return;

    const inAuthGroup = segments[0] === 'auth';

    if (!user && !inAuthGroup) {
      router.replace('/auth/login');
    } else if (user && inAuthGroup) {
      router.replace('/');
    }
  }, [user, authInitialized, segments]);

  useEffect(() => {
    if (fontsLoaded && authInitialized && languageGateChecked) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, authInitialized, languageGateChecked]);

  const shouldLockNow = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) return false;
    const hasOnboarded = await SecureStore.getItemAsync('has_onboarded');
    const savedPin = await SecureStore.getItemAsync('user_pin');
    return hasOnboarded === 'true' && !!savedPin;
  };

  useEffect(() => {
    const initApp = async () => {
      import('@/src/services/ApiService').then(({ registerDevice }) => {
        registerDevice();
      });

      // Inicialização oficial do RevenueCat (Android / iOS)
      try {
        const { initRevenueCat } = await import('@/src/services/RevenueCatService');
        initRevenueCat(auth.currentUser?.uid);
      } catch (e) {
        console.warn('RevenueCat init error', e);
      }

      const blockPrints = await SecureStore.getItemAsync('block_prints_enabled');
      try {
        if (blockPrints === 'true') {
          await ScreenCapture.preventScreenCaptureAsync();
        } else {
          await ScreenCapture.allowScreenCaptureAsync();
        }
      } catch {}

      if (await shouldLockNow()) {
        setIsLocked(true);
      }

      // Protocolo Dead Man's Switch (Autodestruição por inatividade)
      const destructDays = await SecureStore.getItemAsync('auto_destruct_days');
      if (destructDays) {
        const lastLoginStr = await SecureStore.getItemAsync('last_login_timestamp');
        if (lastLoginStr) {
          const lastLogin = new Date(lastLoginStr).getTime();
          const daysPassed = (Date.now() - lastLogin) / (1000 * 60 * 60 * 24);
          if (daysPassed > parseInt(destructDays, 10)) {
            const { nukeVault } = await import('@/src/services/VaultService');
            await nukeVault();
            await SecureStore.deleteItemAsync('user_pin');
            await SecureStore.deleteItemAsync('has_onboarded');
            setIsLocked(false);
          }
        }
      }
    };
    initApp();

    const subscription = AppState.addEventListener('change', async (nextAppState: AppStateStatus) => {
      if (
        appState.current.match(/active/) &&
        (nextAppState === 'inactive' || nextAppState === 'background')
      ) {
        if (await shouldLockNow()) {
          setIsLocked(true);
        }

        const ghostMode = await SecureStore.getItemAsync('ghost_mode_enabled');
        if (ghostMode === 'true') {
          try {
            BackHandler.exitApp();
          } catch {}
        }
      }
      appState.current = nextAppState;
    });

    // Shake-to-Lock (Sensor de Pânico)
    let accelSubscription: any;
    import('expo-sensors')
      .then(({ Accelerometer }) => {
        Accelerometer.setUpdateInterval(400);
        accelSubscription = Accelerometer.addListener(async (accelerometerData) => {
          const { x, y, z } = accelerometerData;
          const acceleration = Math.sqrt(x * x + y * y + z * z);
          if (acceleration > 2.5 && (await shouldLockNow())) {
            setIsLocked(true);
          }
        });
      })
      .catch(() => {});

    return () => {
      subscription.remove();
      if (accelSubscription) {
        accelSubscription.remove();
      }
    };
  }, []);

  if (!fontsLoaded || !languageGateChecked) {
    return null;
  }

  const showLockScreen = !showFirstLaunchLanguage && isLocked && !!user && segments[0] !== 'auth';

  return (
    <AppProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="auth/login" options={{ headerShown: false }} />
          <Stack.Screen name="auth/register" options={{ headerShown: false }} />
          <Stack.Screen name="(drawer)" options={{ headerShown: false }} />
          <Stack.Screen name="album/[id]" options={{ presentation: 'card' }} />
          <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="permissions" />
          <Stack.Screen name="setup-pin" />
          <Stack.Screen name="confirm-pin" />
          <Stack.Screen name="recovery-email" />
          <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
          <Stack.Screen name="disguise" options={{ presentation: 'card' }} />
          <Stack.Screen name="decoy" options={{ presentation: 'modal' }} />
          <Stack.Screen name="backup-cloud" options={{ presentation: 'modal' }} />
          <Stack.Screen name="emergency" options={{ presentation: 'card' }} />
          <Stack.Screen name="subscription" options={{ presentation: 'card' }} />
        </Stack>
        <StatusBar style="auto" />
        <LockScreen visible={showLockScreen} onUnlocked={() => setIsLocked(false)} />
        <FirstLaunchLanguageModal
          visible={showFirstLaunchLanguage}
          onComplete={() => setShowFirstLaunchLanguage(false)}
        />
        <CustomAlertModal />
      </ThemeProvider>
    </AppProvider>
  );
}
