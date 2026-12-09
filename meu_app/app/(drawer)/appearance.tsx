import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppContext, CustomThemeColors } from '@/src/contexts/AppContext';
import { syncSettingsToCloud } from '@/src/services/FirebaseDB';
import {
  DisguiseIconBadge,
  DISGUISE_OPTIONS,
  DisguiseOption,
} from '@/components/DisguiseIconBadge';

const SWATCHES = [
  '#FF0033', '#FF4D4D', '#FF8C00', '#FFD700', '#00FF41',
  '#00D8FF', '#0088FF', '#8A2BE2', '#FF00FF', '#FFFFFF',
  '#AAAAAA', '#333333', '#111111', '#050000', '#000000',
];

export default function AppearanceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    activePalette: theme,
    colorSchemeMode,
    setColorSchemeMode,
    setThemeColor,
    customThemeColors,
    setCustomThemeColors,
    userPlan,
  } = useAppContext();

  const isProOrUltra = userPlan === 'PRO' || userPlan === 'ULTRA' || userPlan === 'TRIAL';
  const isUltra = userPlan === 'ULTRA';

  const [pickerVisible, setPickerVisible] = useState(false);
  const [currentEditingColor, setCurrentEditingColor] = useState<keyof CustomThemeColors | null>(null);
  const [lockStyle, setLockStyle] = useState<'geometric' | 'standard'>('geometric');
  const [selectedIcon, setSelectedIcon] = useState('default');

  useEffect(() => {
    SecureStore.getItemAsync('lock_style').then((style) => {
      if (style === 'standard') setLockStyle('standard');
      else setLockStyle('geometric');
    });
    SecureStore.getItemAsync('app_icon_disguise').then((icon) => {
      if (icon) setSelectedIcon(icon);
    });
  }, []);

  const handleOpenPicker = (colorType: keyof CustomThemeColors) => {
    if (!isProOrUltra) {
      Alert.alert(
        'Recurso PRO 👑',
        'O Tema Customizado (Modo Criador) faz parte dos planos PRO e ULTRA.',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'VER PLANOS', onPress: () => router.push('/paywall') },
        ]
      );
      return;
    }
    setCurrentEditingColor(colorType);
    setThemeColor('custom');
    if (!customThemeColors) {
      setCustomThemeColors({
        text: '#FFFFFF',
        background: '#050000',
        surface: '#111111',
        tint: '#FF0033',
      });
    }
    setPickerVisible(true);
  };

  const handleLockStyle = async (style: 'geometric' | 'standard') => {
    setLockStyle(style);
    await SecureStore.setItemAsync('lock_style', style);
    syncSettingsToCloud().catch(() => {});
  };

  const handleIconChange = async (option: DisguiseOption) => {
    if (!option.isFree && !isUltra) {
      Alert.alert(
        'Acesso Restrito ULTRA 💎',
        `O disfarce de ícone "${option.label}" é exclusivo do Plano ULTRA.`,
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'VER PLANO ULTRA', onPress: () => router.push('/paywall?tier=ultra') },
        ]
      );
      return;
    }

    setSelectedIcon(option.id);
    await SecureStore.setItemAsync('app_icon_disguise', option.id);
    syncSettingsToCloud().catch(() => {});
    Alert.alert(
      'Ícone Atualizado',
      `O disfarce de ícone foi configurado para "${option.displayName}".`
    );
  };

  const colorCircles: { key: keyof CustomThemeColors; label: string; color: string }[] = [
    { key: 'text', label: 'TEXT', color: customThemeColors?.text || '#FFFFFF' },
    { key: 'background', label: 'BACKGROUND', color: customThemeColors?.background || '#030000' },
    { key: 'surface', label: 'SURFACE', color: customThemeColors?.surface || '#0A0000' },
    { key: 'tint', label: 'TINT', color: customThemeColors?.tint || '#FF0033' },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={{
        paddingHorizontal: 18,
        paddingTop: 14,
        paddingBottom: Math.max(insets.bottom, 24) + 34,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* TEMA DO SISTEMA */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>TEMA DO SISTEMA</Text>
        <View style={styles.rowGroup}>
          {(['system', 'dark', 'light'] as const).map((mode) => {
            const active = colorSchemeMode === mode;
            return (
              <TouchableOpacity
                key={mode}
                style={[
                  styles.segmentBtn,
                  {
                    borderColor: active ? '#FF0033' : theme.border,
                    backgroundColor: active ? '#FF0033' : theme.background,
                  },
                ]}
                onPress={() => setColorSchemeMode(mode)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: active ? '#000000' : theme.textSecondary },
                  ]}
                >
                  {mode.toUpperCase()}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* TEMA CUSTOMIZADO (CRIADOR) */}
      <View
        style={[
          styles.creatorCard,
          {
            backgroundColor: 'rgba(255, 0, 51, 0.08)',
            borderColor: '#FFD700',
          },
        ]}
      >
        <Text style={[styles.creatorTitle, { color: theme.text }]}>
          TEMA CUSTOMIZADO (CRIADOR) 👑
        </Text>
        <Text style={[styles.creatorDesc, { color: theme.textSecondary }]}>
          Personalize as cores da interface de acordo com a sua preferência:
        </Text>

        <View style={styles.circlesRow}>
          {colorCircles.map((item) => (
            <TouchableOpacity
              key={item.key}
              style={styles.circleCol}
              onPress={() => handleOpenPicker(item.key)}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.colorDot,
                  {
                    backgroundColor: item.color,
                    borderColor: theme.border,
                  },
                ]}
              />
              <Text style={[styles.circleLabel, { color: theme.text }]}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* TECLADO DE BLOQUEIO */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>TECLADO DE BLOQUEIO</Text>
        <View style={styles.rowGroup}>
          <TouchableOpacity
            style={[
              styles.lockBtn,
              {
                borderColor: lockStyle === 'geometric' ? '#FF0033' : theme.border,
                backgroundColor: lockStyle === 'geometric' ? '#FF0033' : theme.background,
              },
            ]}
            onPress={() => handleLockStyle('geometric')}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.segmentText,
                { color: lockStyle === 'geometric' ? '#000000' : theme.textSecondary },
              ]}
            >
              {'GEOMÉTRICO\n(DIAMANTE)'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.lockBtn,
              {
                borderColor: lockStyle === 'standard' ? '#FF0033' : theme.border,
                backgroundColor: lockStyle === 'standard' ? '#FF0033' : theme.background,
              },
            ]}
            onPress={() => handleLockStyle('standard')}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.segmentText,
                { color: lockStyle === 'standard' ? '#000000' : theme.textSecondary },
              ]}
            >
              PADRÃO (CÍRCULOS)
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ÍCONE DO APLICATIVO */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>ÍCONE DO APLICATIVO</Text>
        <Text style={[styles.iconDesc, { color: theme.textSecondary }]}>
          Escolha um ícone para disfarçar o app na tela inicial. StashFlix é gratuito. Os disfarces requerem o Plano ULTRA.
        </Text>

        <TouchableOpacity
          style={[
            styles.camoMenuBtn,
            { backgroundColor: theme.surface, borderColor: '#FF0033' },
          ]}
          onPress={() => router.push('/(drawer)/icon-camouflage')}
          activeOpacity={0.8}
        >
          <Ionicons name="apps" size={22} color="#FF0033" />
          <Text style={[styles.camoMenuBtnText, { color: theme.text }]}>
            Abrir Menu Exclusivo &quot;Camuflagem Ícone&quot; [ULTRA]
          </Text>
          <Ionicons name="arrow-forward" size={18} color="#FF0033" />
        </TouchableOpacity>

        <View style={styles.iconGrid}>
          {DISGUISE_OPTIONS.map((option) => {
            const isSelected = selectedIcon === option.id;
            return (
              <TouchableOpacity
                key={option.id}
                style={styles.iconGridCell}
                onPress={() => handleIconChange(option)}
                activeOpacity={0.8}
              >
                <DisguiseIconBadge
                  iconId={option.id}
                  size={62}
                  selected={isSelected}
                  showUltraDiamond={!option.isFree}
                  showActivePill={option.id === 'default' && isSelected}
                />
                <Text
                  style={[
                    styles.iconGridLabel,
                    { color: isSelected ? '#FF0033' : theme.text },
                  ]}
                  numberOfLines={1}
                >
                  {option.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Color Picker Modal */}
      <Modal visible={pickerVisible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              AJUSTE DE COR ({currentEditingColor?.toUpperCase()})
            </Text>

            <View style={styles.swatchesWrap}>
              {SWATCHES.map((color) => {
                const isSelected =
                  currentEditingColor &&
                  customThemeColors &&
                  customThemeColors[currentEditingColor] === color;
                return (
                  <TouchableOpacity
                    key={color}
                    style={[
                      styles.swatch,
                      {
                        backgroundColor: color,
                        borderWidth: isSelected ? 3 : 1,
                        borderColor: isSelected ? '#FFFFFF' : '#444444',
                      },
                    ]}
                    onPress={() => {
                      if (currentEditingColor) {
                        setCustomThemeColors({
                          ...(customThemeColors || {
                            text: '#FFFFFF',
                            background: '#000000',
                            surface: '#111111',
                            tint: '#FF0033',
                          }),
                          [currentEditingColor]: color,
                        });
                        setPickerVisible(false);
                      }
                    }}
                  />
                );
              })}
            </View>

            <Text style={styles.modalHint}>
              Toque em uma cor para aplicar instantaneamente.
            </Text>

            <TouchableOpacity
              style={styles.modalCancelBtn}
              onPress={() => setPickerVisible(false)}
            >
              <Text style={styles.modalCancelText}>CANCELAR</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  section: { marginBottom: 28 },
  sectionTitle: {
    fontSize: 16,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 2,
    marginBottom: 14,
  },
  rowGroup: {
    flexDirection: 'row',
    gap: 10,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 14,
    borderWidth: 1,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockBtn: {
    flex: 1,
    minHeight: 62,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 12,
    letterSpacing: 1,
    textAlign: 'center',
    lineHeight: 17,
  },
  creatorCard: {
    borderWidth: 1.5,
    borderRadius: 18,
    padding: 18,
    marginBottom: 28,
  },
  creatorTitle: {
    fontSize: 16,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  creatorDesc: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    lineHeight: 19,
    marginBottom: 18,
  },
  circlesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  circleCol: {
    alignItems: 'center',
    flex: 1,
  },
  colorDot: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    marginBottom: 8,
  },
  circleLabel: {
    fontSize: 10,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 0.6,
  },
  iconDesc: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    lineHeight: 19,
    marginBottom: 16,
  },
  camoMenuBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1.2,
    marginBottom: 20,
  },
  camoMenuBtnText: {
    flex: 1,
    fontSize: 13.5,
    fontFamily: 'Inter_600SemiBold',
    lineHeight: 19,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  iconGridCell: {
    width: '21.5%',
    alignItems: 'center',
    marginBottom: 6,
  },
  iconGridLabel: {
    marginTop: 7,
    fontSize: 11.5,
    fontFamily: 'Inter_600SemiBold',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#111111',
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: '#333333',
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontFamily: 'SpaceGrotesk_700Bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  swatchesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
    marginBottom: 18,
  },
  swatch: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  modalHint: {
    color: '#9CA3AF',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 16,
  },
  modalCancelBtn: {
    backgroundColor: '#2A2A2A',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalCancelText: {
    color: '#FFFFFF',
    fontFamily: 'SpaceGrotesk_700Bold',
  },
});
