import { ImageSourcePropType } from 'react-native';

export type LanguageCode =
  | 'pt'
  | 'en'
  | 'es'
  | 'fr'
  | 'de'
  | 'it'
  | 'ru'
  | 'ar'
  | 'hi'
  | 'zh'
  | 'ja'
  | 'ko'
  | 'tr'
  | 'id'
  | 'nl'
  | 'pl';

export interface LanguageItem {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  regionLabel: string;
  flag: ImageSourcePropType;
  rtl?: boolean;
}

export const SUPPORTED_LANGUAGES: LanguageItem[] = [
  {
    code: 'pt',
    nativeName: 'Português',
    englishName: 'Portuguese',
    regionLabel: 'Brasil / Portugal',
    flag: require('@/assets/flags/br.png'),
  },
  {
    code: 'en',
    nativeName: 'English',
    englishName: 'English',
    regionLabel: 'United States / Global',
    flag: require('@/assets/flags/us.png'),
  },
  {
    code: 'es',
    nativeName: 'Español',
    englishName: 'Spanish',
    regionLabel: 'España / Latinoamérica',
    flag: require('@/assets/flags/es.png'),
  },
  {
    code: 'fr',
    nativeName: 'Français',
    englishName: 'French',
    regionLabel: 'France / Canada',
    flag: require('@/assets/flags/fr.png'),
  },
  {
    code: 'de',
    nativeName: 'Deutsch',
    englishName: 'German',
    regionLabel: 'Deutschland / Österreich',
    flag: require('@/assets/flags/de.png'),
  },
  {
    code: 'it',
    nativeName: 'Italiano',
    englishName: 'Italian',
    regionLabel: 'Italia / Svizzera',
    flag: require('@/assets/flags/it.png'),
  },
  {
    code: 'ru',
    nativeName: 'Русский',
    englishName: 'Russian',
    regionLabel: 'Россия / CIS',
    flag: require('@/assets/flags/ru.png'),
  },
  {
    code: 'ar',
    nativeName: 'العربية',
    englishName: 'Arabic',
    regionLabel: 'MENA / الخليج',
    flag: require('@/assets/flags/sa.png'),
    rtl: true,
  },
  {
    code: 'hi',
    nativeName: 'हिन्दी',
    englishName: 'Hindi',
    regionLabel: 'भारत / India',
    flag: require('@/assets/flags/in.png'),
  },
  {
    code: 'zh',
    nativeName: '中文 (简体)',
    englishName: 'Chinese',
    regionLabel: '中国 / Singapore',
    flag: require('@/assets/flags/cn.png'),
  },
  {
    code: 'ja',
    nativeName: '日本語',
    englishName: 'Japanese',
    regionLabel: '日本 / Japan',
    flag: require('@/assets/flags/jp.png'),
  },
  {
    code: 'ko',
    nativeName: '한국어',
    englishName: 'Korean',
    regionLabel: '대한민국 / Korea',
    flag: require('@/assets/flags/kr.png'),
  },
  {
    code: 'tr',
    nativeName: 'Türkçe',
    englishName: 'Turkish',
    regionLabel: 'Türkiye',
    flag: require('@/assets/flags/tr.png'),
  },
  {
    code: 'id',
    nativeName: 'Bahasa Indonesia',
    englishName: 'Indonesian',
    regionLabel: 'Indonesia',
    flag: require('@/assets/flags/id.png'),
  },
  {
    code: 'nl',
    nativeName: 'Nederlands',
    englishName: 'Dutch',
    regionLabel: 'Nederland / België',
    flag: require('@/assets/flags/nl.png'),
  },
  {
    code: 'pl',
    nativeName: 'Polski',
    englishName: 'Polish',
    regionLabel: 'Polska',
    flag: require('@/assets/flags/pl.png'),
  },
];

export const LANGUAGE_MAP: Record<LanguageCode, LanguageItem> = SUPPORTED_LANGUAGES.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<LanguageCode, LanguageItem>
);

export function detectDeviceLanguage(): LanguageCode {
  try {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale || '';
    const base = locale.split(/[-_]/)[0].toLowerCase();
    if (base in LANGUAGE_MAP) {
      return base as LanguageCode;
    }
  } catch {}
  return 'en';
}
