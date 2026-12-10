import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppContext } from '@/src/contexts/AppContext';
import {
  LanguageCode,
  SUPPORTED_LANGUAGES,
  detectDeviceLanguage,
  translate,
} from '@/src/i18n';

const CONTINUE_LABELS: Record<LanguageCode, string> = {
  pt: 'CONTINUAR',
  en: 'CONTINUE',
  es: 'CONTINUAR',
  fr: 'CONTINUER',
  de: 'WEITER',
  it: 'CONTINUA',
  ru: 'ПРОДОЛЖИТЬ',
  ar: 'متابعة',
  hi: 'जारी रखें',
  zh: '继续',
  ja: '続ける',
  ko: '계속하기',
  tr: 'DEVAM ET',
  id: 'LANJUTKAN',
  nl: 'DOORGAAN',
  pl: 'KONTYNUUJ',
};

const WELCOME_TITLES: Record<LanguageCode, string> = {
  pt: 'ESCOLHA SEU IDIOMA',
  en: 'CHOOSE YOUR LANGUAGE',
  es: 'ELIGE TU IDIOMA',
  fr: 'CHOISISSEZ VOTRE LANGUE',
  de: 'SPRACHE WÄHLEN',
  it: 'SCEGLI LA TUA LINGUA',
  ru: 'ВЫБЕРИТЕ ЯЗЫК',
  ar: 'اختر لغتك',
  hi: 'अपनी भाषा चुनें',
  zh: '选择您的语言',
  ja: '言語を選択してください',
  ko: '언어를 선택하세요',
  tr: 'DİLİNİZİ SEÇİN',
  id: 'PILIH BAHASA ANDA',
  nl: 'KIES UW TAAL',
  pl: 'WYBIERZ JĘZYK',
};

const CHANGE_LATER_HINTS: Record<LanguageCode, string> = {
  pt: 'Você poderá alterar depois em Menu → Idioma ou Configurações.',
  en: 'You can change this anytime in Menu → Language or Settings.',
  es: 'Puedes cambiarlo después en Menú → Idioma o Ajustes.',
  fr: 'Modifiable à tout moment dans Menu → Langue.',
  de: 'Jederzeit änderbar unter Menü → Sprache.',
  it: 'Puoi cambiarlo in qualsiasi momento da Menu → Lingua.',
  ru: 'Вы всегда можете изменить язык в Меню → Язык.',
  ar: 'يمكنك تغيير اللغة لاحقاً من القائمة ← اللغة.',
  hi: 'आप इसे बाद में मेनू → भाषा में बदल सकते हैं।',
  zh: '您随时可以在 菜单 → 语言 中更改。',
  ja: '後からメニュー → 言語でいつでも変更できます。',
  ko: '나중에 메뉴 → 언어에서 언제든 변경할 수 있습니다.',
  tr: 'Daha sonra Menü → Dil bölümünden değiştirebilirsiniz.',
  id: 'Anda dapat mengubahnya nanti di Menu → Bahasa.',
  nl: 'U kunt dit later altijd wijzigen via Menu → Taal.',
  pl: 'Możesz to zmienić później w Menu → Język.',
};

interface FirstLaunchLanguageModalProps {
  visible: boolean;
  onComplete: () => void;
}

export function FirstLaunchLanguageModal({
  visible,
  onComplete,
}: FirstLaunchLanguageModalProps) {
  const insets = useSafeAreaInsets();
  const { activePalette: theme, setLanguage } = useAppContext();

  const detectedCode = useMemo(() => detectDeviceLanguage(), []);
  const [selected, setSelected] = useState<LanguageCode>(detectedCode);
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);

  // Coloca o idioma detectado automaticamente do aparelho em primeiro lugar para facilitar
  const sortedLanguages = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? SUPPORTED_LANGUAGES.filter(
          (item) =>
            item.nativeName.toLowerCase().includes(q) ||
            item.englishName.toLowerCase().includes(q) ||
            item.regionLabel.toLowerCase().includes(q) ||
            item.code.toLowerCase().includes(q)
        )
      : [...SUPPORTED_LANGUAGES].sort((a, b) => {
          if (a.code === detectedCode) return -1;
          if (b.code === detectedCode) return 1;
          return 0;
        });
    return list;
  }, [query, detectedCode]);

  const handleConfirm = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await setLanguage(selected);
      await SecureStore.setItemAsync('language_selected_once', 'true');
      onComplete();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={false}
      statusBarTranslucent
      onRequestClose={() => {}}
    >
      <View
        style={[
          styles.container,
          {
            backgroundColor: theme.background,
            paddingTop: Math.max(insets.top, 20) + 14,
          },
        ]}
      >
        {/* Top Hero */}
        <View style={styles.header}>
          <View style={styles.globeBadge}>
            <Ionicons name="globe-outline" size={30} color="#FF0033" />
          </View>
          <Text style={[styles.brand, { color: '#FF0033' }]}>STASHFLIX</Text>
          <Text style={[styles.title, { color: theme.text }]}>
            {WELCOME_TITLES[selected] || WELCOME_TITLES.en}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {CHANGE_LATER_HINTS[selected] || CHANGE_LATER_HINTS.en}
          </Text>
        </View>

        {/* Search Input */}
        <View
          style={[
            styles.searchBox,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Ionicons name="search" size={18} color={theme.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder={translate(selected, 'search_language')}
            placeholderTextColor={theme.textSecondary}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={theme.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Languages List with Real PNG Flags */}
        <ScrollView
          style={styles.listScroll}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {sortedLanguages.map((item) => {
            const isSelected = selected === item.code;
            const isDetected = item.code === detectedCode;

            return (
              <TouchableOpacity
                key={item.code}
                style={[
                  styles.langCard,
                  {
                    backgroundColor: isSelected
                      ? 'rgba(255, 0, 51, 0.12)'
                      : theme.surface,
                    borderColor: isSelected ? '#FF0033' : theme.border,
                    borderWidth: isSelected ? 1.8 : 1,
                  },
                ]}
                onPress={() => setSelected(item.code)}
                activeOpacity={0.8}
              >
                <View style={styles.flagWrap}>
                  <Image
                    source={item.flag}
                    style={styles.flagImg}
                    resizeMode="cover"
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <View style={styles.nameRow}>
                    <Text
                      style={[
                        styles.langName,
                        { color: isSelected ? '#FF0033' : theme.text },
                      ]}
                      numberOfLines={1}
                    >
                      {item.nativeName}
                    </Text>
                    {isDetected && (
                      <View style={styles.autoTag}>
                        <Text style={styles.autoTagText}>AUTO</Text>
                      </View>
                    )}
                  </View>
                  <Text
                    style={[styles.langSub, { color: theme.textSecondary }]}
                    numberOfLines={1}
                  >
                    {item.englishName} · {item.regionLabel}
                  </Text>
                </View>

                {isSelected ? (
                  <View style={styles.checkCircle}>
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                  </View>
                ) : (
                  <View
                    style={[styles.radioCircle, { borderColor: theme.border }]}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Fixed Bottom Confirm CTA above Android Nav Bar */}
        <View
          style={[
            styles.footer,
            {
              borderTopColor: theme.border,
              backgroundColor: theme.background,
              paddingBottom: Math.max(insets.bottom, 16) + 14,
            },
          ]}
        >
          <TouchableOpacity
            style={[styles.confirmBtn, saving && { opacity: 0.7 }]}
            onPress={handleConfirm}
            disabled={saving}
            activeOpacity={0.85}
          >
            <Text style={styles.confirmBtnText}>
              {CONTINUE_LABELS[selected] || CONTINUE_LABELS.en}
            </Text>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  globeBadge: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 0, 51, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 0, 51, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  brand: {
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 3,
    marginBottom: 6,
  },
  title: {
    fontSize: 21,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.2,
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 12.5,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    lineHeight: 18,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 18,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  listScroll: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingBottom: 18,
    gap: 10,
  },
  langCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 14,
  },
  flagWrap: {
    width: 44,
    height: 30,
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: '#111',
  },
  flagImg: {
    width: '100%',
    height: '100%',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  langName: {
    fontSize: 15.5,
    fontFamily: 'Inter_600SemiBold',
  },
  autoTag: {
    backgroundColor: 'rgba(255, 0, 51, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 0, 51, 0.5)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  autoTagText: {
    color: '#FF3355',
    fontSize: 9,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 0.8,
  },
  langSub: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FF0033',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  footer: {
    paddingHorizontal: 18,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  confirmBtn: {
    backgroundColor: '#FF0033',
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: '#FF0033',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  confirmBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 2,
  },
});
