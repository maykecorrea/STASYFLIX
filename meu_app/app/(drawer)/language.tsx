import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppContext, LanguagePreference } from '@/src/contexts/AppContext';
import { SUPPORTED_LANGUAGES, detectDeviceLanguage, LANGUAGE_MAP } from '@/src/i18n';

export default function LanguageScreen() {
  const insets = useSafeAreaInsets();
  const {
    activePalette: theme,
    language,
    languagePreference,
    setLanguage,
    t,
  } = useAppContext();

  const [query, setQuery] = useState('');

  const deviceDetectedLang = LANGUAGE_MAP[detectDeviceLanguage()];

  const filteredLanguages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SUPPORTED_LANGUAGES;
    return SUPPORTED_LANGUAGES.filter(
      (item) =>
        item.nativeName.toLowerCase().includes(q) ||
        item.englishName.toLowerCase().includes(q) ||
        item.regionLabel.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q)
    );
  }, [query]);

  const handleSelect = async (pref: LanguagePreference) => {
    await setLanguage(pref);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={{
        paddingHorizontal: 18,
        paddingTop: 16,
        paddingBottom: Math.max(insets.bottom, 24) + 34,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header Hero */}
      <View style={styles.heroRow}>
        <View style={styles.heroIconBox}>
          <Ionicons name="globe-outline" size={26} color="#FF0033" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.heroTitle, { color: theme.text }]}>{t('language_header')}</Text>
          <Text style={[styles.heroSub, { color: theme.textSecondary }]}>{t('language_sub')}</Text>
        </View>
      </View>

      {/* Search Bar */}
      <View
        style={[
          styles.searchBox,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <Ionicons name="search" size={18} color={theme.textSecondary} />
        <TextInput
          style={[styles.searchInput, { color: theme.text }]}
          placeholder={t('search_language')}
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

      {/* Auto-detect Option */}
      {query.trim().length === 0 && (
        <TouchableOpacity
          style={[
            styles.langCard,
            {
              backgroundColor: theme.surface,
              borderColor: languagePreference === 'auto' ? '#FF0033' : theme.border,
              borderWidth: languagePreference === 'auto' ? 1.8 : 1,
              marginBottom: 22,
            },
          ]}
          onPress={() => handleSelect('auto')}
          activeOpacity={0.8}
        >
          <View style={styles.flagWrap}>
            <Image source={deviceDetectedLang.flag} style={styles.flagImg} resizeMode="cover" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.langName, { color: theme.text }]}>{t('auto_system')}</Text>
            <Text style={[styles.langSub, { color: theme.textSecondary }]}>
              {deviceDetectedLang.nativeName} • {t('auto_system_sub')}
            </Text>
          </View>
          {languagePreference === 'auto' ? (
            <View style={styles.activePill}>
              <Ionicons name="checkmark" size={14} color="#FFFFFF" />
              <Text style={styles.activePillText}>{t('active')}</Text>
            </View>
          ) : (
            <View style={[styles.useBtn, { backgroundColor: theme.surfaceHighlight }]}>
              <Text style={[styles.useBtnText, { color: theme.text }]}>{t('use')}</Text>
            </View>
          )}
        </TouchableOpacity>
      )}

      {/* Languages List */}
      <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
        {t('available_languages')} ({filteredLanguages.length})
      </Text>

      <View style={{ gap: 10 }}>
        {filteredLanguages.map((item) => {
          const isSelected = languagePreference === item.code;
          const isEffectiveAuto = languagePreference === 'auto' && language === item.code;
          return (
            <TouchableOpacity
              key={item.code}
              style={[
                styles.langCard,
                {
                  backgroundColor: theme.surface,
                  borderColor: isSelected ? '#FF0033' : theme.border,
                  borderWidth: isSelected ? 1.8 : 1,
                },
              ]}
              onPress={() => handleSelect(item.code)}
              activeOpacity={0.8}
            >
              <View style={styles.flagWrap}>
                <Image source={item.flag} style={styles.flagImg} resizeMode="cover" />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={[styles.langName, { color: theme.text }]}>{item.nativeName}</Text>
                <Text style={[styles.langSub, { color: theme.textSecondary }]}>
                  {item.englishName} • {item.regionLabel}
                </Text>
              </View>

              {isSelected ? (
                <View style={styles.activePill}>
                  <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                  <Text style={styles.activePillText}>{t('active')}</Text>
                </View>
              ) : isEffectiveAuto ? (
                <View style={styles.autoTag}>
                  <Text style={styles.autoTagText}>AUTO</Text>
                </View>
              ) : (
                <View style={[styles.useBtn, { backgroundColor: theme.surfaceHighlight }]}>
                  <Text style={[styles.useBtnText, { color: theme.text }]}>{t('use')}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 18,
  },
  heroIconBox: {
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 0, 51, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 0, 51, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 19,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1,
  },
  heroSub: {
    fontSize: 12.5,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  sectionLabel: {
    fontSize: 11.5,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.5,
    marginBottom: 10,
    marginLeft: 2,
  },
  langCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 13,
    borderRadius: 16,
  },
  flagWrap: {
    width: 48,
    height: 32,
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(128,128,128,0.28)',
    backgroundColor: '#111111',
  },
  flagImg: {
    width: '100%',
    height: '100%',
  },
  langName: {
    fontSize: 15,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  langSub: {
    fontSize: 11.5,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FF0033',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
  },
  activePillText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 0.6,
  },
  autoTag: {
    borderWidth: 1,
    borderColor: '#00D8FF',
    backgroundColor: 'rgba(0, 216, 255, 0.1)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  autoTagText: {
    color: '#00B8D4',
    fontSize: 10,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  useBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
  },
  useBtnText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
});
