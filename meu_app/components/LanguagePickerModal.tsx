import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppContext } from '@/src/contexts/AppContext';
import { SUPPORTED_LANGUAGES, LANGUAGE_MAP } from '@/src/i18n';

export function LanguageFlagButton() {
  const { activePalette: theme, language, setLanguage, t } = useAppContext();
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(false);

  const currentItem = LANGUAGE_MAP[language] || LANGUAGE_MAP.en;

  return (
    <>
      <TouchableOpacity
        style={[
          styles.pillBtn,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
        onPress={() => setVisible(true)}
        activeOpacity={0.8}
      >
        <Image source={currentItem.flag} style={styles.miniFlag} resizeMode="cover" />
        <Text style={[styles.pillCode, { color: theme.text }]}>
          {currentItem.code.toUpperCase()}
        </Text>
        <Ionicons name="chevron-down" size={14} color={theme.textSecondary} />
      </TouchableOpacity>

      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.overlay}>
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                paddingBottom: Math.max(insets.bottom, 16) + 14,
              },
            ]}
          >
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>
                {t('language_header')}
              </Text>
              <TouchableOpacity onPress={() => setVisible(false)} style={{ padding: 6 }}>
                <Ionicons name="close" size={22} color={theme.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
              {SUPPORTED_LANGUAGES.map((item) => {
                const active = language === item.code;
                return (
                  <TouchableOpacity
                    key={item.code}
                    style={[
                      styles.row,
                      {
                        borderColor: active ? '#FF0033' : theme.border,
                        backgroundColor: active ? 'rgba(255,0,51,0.08)' : 'transparent',
                      },
                    ]}
                    onPress={async () => {
                      await setLanguage(item.code);
                      setVisible(false);
                    }}
                  >
                    <Image source={item.flag} style={styles.rowFlag} resizeMode="cover" />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.rowName, { color: theme.text }]}>{item.nativeName}</Text>
                      <Text style={[styles.rowRegion, { color: theme.textSecondary }]}>
                        {item.regionLabel}
                      </Text>
                    </View>
                    {active && <Ionicons name="checkmark-circle" size={20} color="#FF0033" />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  miniFlag: {
    width: 22,
    height: 15,
    borderRadius: 3,
  },
  pillCode: {
    fontSize: 11.5,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 0.6,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 16,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sheetTitle: {
    fontSize: 16,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  rowFlag: {
    width: 36,
    height: 24,
    borderRadius: 4,
  },
  rowName: {
    fontSize: 14.5,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  rowRegion: {
    fontSize: 11.5,
    fontFamily: 'Inter_400Regular',
  },
});
