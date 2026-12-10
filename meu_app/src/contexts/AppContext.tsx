import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import { useColorScheme as useSystemColorScheme } from 'react-native';
import { Palettes, ThemePalette } from '@/constants/theme';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/src/services/FirebaseConfig';
import {
  LanguageCode,
  LANGUAGE_MAP,
  detectDeviceLanguage,
  translate,
  TranslationKey,
} from '@/src/i18n';

type ColorSchemeType = 'light' | 'dark' | 'system';
export type LanguagePreference = 'auto' | LanguageCode;

export interface CustomThemeColors {
  text: string;
  background: string;
  surface: string;
  tint: string;
}

interface AppContextProps {
  themeColor: string;
  setThemeColor: (color: string) => void;
  colorSchemeMode: ColorSchemeType;
  setColorSchemeMode: (mode: ColorSchemeType) => void;
  activePalette: ThemePalette;
  isFakeVault: boolean;
  setFakeVault: (isFake: boolean) => void;
  disguiseMode: 'none' | 'calculator' | 'crash' | 'browser';
  setDisguiseMode: (mode: 'none' | 'calculator' | 'crash' | 'browser') => void;
  customThemeColors: CustomThemeColors | null;
  setCustomThemeColors: (colors: CustomThemeColors) => void;
  userPlan: string;
  setUserPlan: (plan: string) => void;
  language: LanguageCode;
  languagePreference: LanguagePreference;
  setLanguage: (pref: LanguagePreference) => Promise<void>;
  t: (key: TranslationKey) => string;
}

const AppContext = createContext<AppContextProps>({
  themeColor: 'red',
  setThemeColor: () => {},
  colorSchemeMode: 'system',
  setColorSchemeMode: () => {},
  activePalette: Palettes.dark.red,
  isFakeVault: false,
  setFakeVault: () => {},
  disguiseMode: 'none',
  setDisguiseMode: () => {},
  customThemeColors: null,
  setCustomThemeColors: () => {},
  userPlan: 'FREE',
  setUserPlan: () => {},
  language: detectDeviceLanguage(),
  languagePreference: 'auto',
  setLanguage: async () => {},
  t: (key) => translate(detectDeviceLanguage(), key),
});

export const AppProvider = ({ children }: { children: React.ReactNode }) => {
  const [themeColor, setThemeState] = useState<string>('red');
  const [colorSchemeMode, setColorSchemeState] = useState<ColorSchemeType>('system');
  const [isFakeVault, setFakeVault] = useState(false);
  const [disguiseMode, setDisguiseModeState] = useState<'none' | 'calculator' | 'crash' | 'browser'>('none');
  const [userPlan, setUserPlanState] = useState<string>('FREE');
  const [languagePreference, setLanguagePreferenceState] = useState<LanguagePreference>('auto');
  
  // Custom theme colors for each theme mode
  const [customColorsSystem, setCustomColorsSystem] = useState<CustomThemeColors>({
    text: '#FFFFFF',
    background: '#030000',
    surface: '#0A0000',
    tint: '#FF0033'
  });
  const [customColorsDark, setCustomColorsDark] = useState<CustomThemeColors>({
    text: '#FFFFFF',
    background: '#030000',
    surface: '#0A0000',
    tint: '#FF0033'
  });
  const [customColorsLight, setCustomColorsLight] = useState<CustomThemeColors>({
    text: '#111827',
    background: '#FFFFFF',
    surface: '#F3F4F6',
    tint: '#FF0033'
  });

  const systemColorScheme = useSystemColorScheme() ?? 'dark';

  useEffect(() => {
    const loadSettings = async () => {
      const savedTheme = await SecureStore.getItemAsync('app_theme');
      if (savedTheme) setThemeState(savedTheme);

      const savedScheme = await SecureStore.getItemAsync('app_color_scheme');
      if (savedScheme === 'light' || savedScheme === 'dark' || savedScheme === 'system') {
        setColorSchemeState(savedScheme as ColorSchemeType);
      }

      const savedDisguise = await SecureStore.getItemAsync('disguise_mode');
      if (savedDisguise === 'calculator' || savedDisguise === 'crash' || savedDisguise === 'browser') {
        setDisguiseModeState(savedDisguise);
      }

      const savedPlan = await SecureStore.getItemAsync('user_plan');
      if (savedPlan) setUserPlanState(savedPlan);

      const savedLang = await SecureStore.getItemAsync('app_language');
      if (savedLang === 'auto' || (savedLang && savedLang in LANGUAGE_MAP)) {
        setLanguagePreferenceState(savedLang as LanguagePreference);
      }

      // Sincroniza silenciosamente o status com o backend
      import('@/src/services/ApiService').then(async ({ registerDevice }) => {
        const user = await registerDevice();
        if (user && user.plan) {
          setUserPlanState(user.plan);
        }
      }).catch(() => {});

      // Load custom colors for system theme mode
      const savedSystem = await SecureStore.getItemAsync('custom_theme_colors_system');
      if (savedSystem) {
        try { setCustomColorsSystem(JSON.parse(savedSystem)); } catch (e) {}
      }

      // Load custom colors for dark theme mode
      const savedDark = await SecureStore.getItemAsync('custom_theme_colors_dark');
      if (savedDark) {
        try { setCustomColorsDark(JSON.parse(savedDark)); } catch (e) {}
      }

      // Load custom colors for light theme mode
      const savedLight = await SecureStore.getItemAsync('custom_theme_colors_light');
      if (savedLight) {
        try { setCustomColorsLight(JSON.parse(savedLight)); } catch (e) {}
      }

      // Fallback/backwards compatibility for the old single storage key
      if (!savedSystem && !savedDark && !savedLight) {
        const savedCustomOld = await SecureStore.getItemAsync('custom_theme_colors');
        if (savedCustomOld) {
          try {
            const parsedOld = JSON.parse(savedCustomOld);
            setCustomColorsSystem(parsedOld);
            setCustomColorsDark(parsedOld);
            setCustomColorsLight(parsedOld);
            await SecureStore.setItemAsync('custom_theme_colors_system', savedCustomOld);
            await SecureStore.setItemAsync('custom_theme_colors_dark', savedCustomOld);
            await SecureStore.setItemAsync('custom_theme_colors_light', savedCustomOld);
          } catch (e) {}
        }
      }
    };
    loadSettings();

    let unsubscribeRC = () => {};
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      unsubscribeRC();
      unsubscribeRC = () => {};

      if (user) {
        try {
          const { loadSettingsFromCloud, syncSettingsToCloud } = await import('@/src/services/FirebaseDB');
          const prefs = await loadSettingsFromCloud();
          if (prefs) {
            if (prefs.app_theme) setThemeState(prefs.app_theme);
            if (prefs.app_color_scheme) setColorSchemeState(prefs.app_color_scheme);
            if (prefs.disguise_mode) setDisguiseModeState(prefs.disguise_mode);
            if (prefs.user_plan) setUserPlanState(prefs.user_plan);
            const localLangChosen = await SecureStore.getItemAsync('language_selected_once');
            if (
              localLangChosen !== 'true' &&
              (prefs.app_language === 'auto' || (prefs.app_language && prefs.app_language in LANGUAGE_MAP))
            ) {
              setLanguagePreferenceState(prefs.app_language as LanguagePreference);
            }
          }

          // Vincula conta Firebase ao RevenueCat e verifica assinatura PRO/ULTRA ativa na Google Play / App Store
          const { syncRevenueCatUser, subscribeCustomerInfoUpdates } = await import(
            '@/src/services/RevenueCatService'
          );
          const activeTier = await syncRevenueCatUser(user.uid);
          if (activeTier) {
            setUserPlanState(activeTier);
            await SecureStore.setItemAsync('user_plan', activeTier);
            syncSettingsToCloud().catch(() => {});
          }

          unsubscribeRC = subscribeCustomerInfoUpdates(async (tier) => {
            if (tier) {
              setUserPlanState(tier);
              await SecureStore.setItemAsync('user_plan', tier);
              syncSettingsToCloud().catch(() => {});
            }
          });

          // Garante que o hash do PIN local fique sincronizado na nuvem para uso imediato no Portal Web
          const localPin = await SecureStore.getItemAsync('user_pin');
          if (localPin) {
            syncSettingsToCloud().catch(() => {});
          }
        } catch (e) {
          console.warn('Erro ao carregar dados do usuário no AppContext', e);
        }
      } else {
        import('@/src/services/RevenueCatService')
          .then(({ syncRevenueCatUser }) => syncRevenueCatUser(null))
          .catch(() => {});
      }
    });

    return () => {
      unsubscribeRC();
      unsubscribeAuth();
    };
  }, []);

  const setThemeColor = async (color: string) => {
    setThemeState(color);
    await SecureStore.setItemAsync('app_theme', color);
    try {
      const { syncSettingsToCloud } = await import('@/src/services/FirebaseDB');
      await syncSettingsToCloud();
    } catch (e) {}
  };

  const setColorSchemeMode = async (mode: ColorSchemeType) => {
    setColorSchemeState(mode);
    await SecureStore.setItemAsync('app_color_scheme', mode);
    try {
      const { syncSettingsToCloud } = await import('@/src/services/FirebaseDB');
      await syncSettingsToCloud();
    } catch (e) {}
  };

  const setDisguiseMode = async (mode: 'none' | 'calculator' | 'crash' | 'browser') => {
    setDisguiseModeState(mode);
    await SecureStore.setItemAsync('disguise_mode', mode);
    try {
      const { syncSettingsToCloud } = await import('@/src/services/FirebaseDB');
      await syncSettingsToCloud();
    } catch (e) {}
  };

  const setUserPlan = async (plan: string) => {
    setUserPlanState(plan);
    await SecureStore.setItemAsync('user_plan', plan);
    try {
      const { syncSettingsToCloud } = await import('@/src/services/FirebaseDB');
      await syncSettingsToCloud();
    } catch (e) {}
  };

  const setCustomThemeColors = async (colors: CustomThemeColors) => {
    if (colorSchemeMode === 'system') {
      setCustomColorsSystem(colors);
      await SecureStore.setItemAsync('custom_theme_colors_system', JSON.stringify(colors));
    } else if (colorSchemeMode === 'dark') {
      setCustomColorsDark(colors);
      await SecureStore.setItemAsync('custom_theme_colors_dark', JSON.stringify(colors));
    } else {
      setCustomColorsLight(colors);
      await SecureStore.setItemAsync('custom_theme_colors_light', JSON.stringify(colors));
    }
  };

  const customThemeColors = 
    colorSchemeMode === 'system' ? customColorsSystem :
    colorSchemeMode === 'dark' ? customColorsDark :
    customColorsLight;

  const activeScheme = colorSchemeMode === 'system' ? systemColorScheme : colorSchemeMode;
  const modePalettes = Palettes[activeScheme as keyof typeof Palettes] || Palettes.dark;
  
  let currentPalette = modePalettes[themeColor as keyof typeof modePalettes] || modePalettes.red;
  
  if (themeColor === 'custom' && customThemeColors) {
    currentPalette = {
      ...currentPalette,
      background: customThemeColors.background,
      surface: customThemeColors.surface,
      surfaceHighlight: customThemeColors.surface, // fallback
      text: customThemeColors.text,
      textSecondary: customThemeColors.text, // fallback
      tint: customThemeColors.tint,
      gradientStart: customThemeColors.tint,
      gradientEnd: customThemeColors.background,
      border: customThemeColors.surface,
    };
  }

  const setLanguage = async (pref: LanguagePreference) => {
    setLanguagePreferenceState(pref);
    await SecureStore.setItemAsync('app_language', pref);
    try {
      const { syncSettingsToCloud } = await import('@/src/services/FirebaseDB');
      await syncSettingsToCloud();
    } catch (e) {}
  };

  const language: LanguageCode =
    languagePreference === 'auto' ? detectDeviceLanguage() : languagePreference;

  const t = (key: TranslationKey) => translate(language, key);

  return (
    <AppContext.Provider value={{
      themeColor,
      setThemeColor,
      colorSchemeMode,
      setColorSchemeMode,
      activePalette: currentPalette,
      isFakeVault,
      setFakeVault,
      disguiseMode,
      setDisguiseMode,
      customThemeColors,
      setCustomThemeColors,
      userPlan,
      setUserPlan,
      language,
      languagePreference,
      setLanguage,
      t,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => useContext(AppContext);
