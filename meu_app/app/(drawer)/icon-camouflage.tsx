import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppContext } from '@/src/contexts/AppContext';
import { syncSettingsToCloud } from '@/src/services/FirebaseDB';
import {
  DisguiseIconBadge,
  DISGUISE_OPTIONS,
  DisguiseOption,
} from '@/components/DisguiseIconBadge';

export default function IconCamouflageScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activePalette: theme, userPlan, setDisguiseMode } = useAppContext();

  const [selectedIcon, setSelectedIcon] = useState('default');
  const [syncFacade, setSyncFacade] = useState(true);

  const isUltra = userPlan === 'ULTRA';

  useEffect(() => {
    SecureStore.getItemAsync('app_icon_disguise').then((icon) => {
      if (icon) setSelectedIcon(icon);
    });
    SecureStore.getItemAsync('sync_facade_with_icon').then((val) => {
      if (val === 'false') setSyncFacade(false);
    });
  }, []);

  const currentOption: DisguiseOption =
    DISGUISE_OPTIONS.find((o) => o.id === selectedIcon) || DISGUISE_OPTIONS[0];

  const handleToggleSyncFacade = async () => {
    const next = !syncFacade;
    setSyncFacade(next);
    await SecureStore.setItemAsync('sync_facade_with_icon', next ? 'true' : 'false');
    syncSettingsToCloud().catch(() => {});
  };

  const handleSelectIcon = async (option: DisguiseOption) => {
    if (!option.isFree && !isUltra) {
      Alert.alert(
        'Recurso Exclusivo ULTRA',
        `A camuflagem de ícone e nome "${option.label}" faz parte do Plano ULTRA.`,
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'VER PLANO ULTRA', onPress: () => router.push('/paywall?tier=ultra') },
        ]
      );
      return;
    }

    setSelectedIcon(option.id);
    await SecureStore.setItemAsync('app_icon_disguise', option.id);

    if (syncFacade && option.syncFacade) {
      await setDisguiseMode(option.syncFacade);
    }
    syncSettingsToCloud().catch(() => {});

    Alert.alert(
      'Disfarce Aplicado',
      `O perfil de camuflagem "${option.displayName}" foi ativado.${
        syncFacade && option.syncFacade && option.syncFacade !== 'none'
          ? ' A tela de fachada foi sincronizada automaticamente.'
          : ''
      }`
    );
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={{
        paddingHorizontal: 18,
        paddingTop: 14,
        paddingBottom: Math.max(insets.bottom, 24) + 30,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Hero Row */}
      <View style={styles.heroRow}>
        <View style={styles.heroIconBox}>
          <Ionicons name="apps" size={26} color="#FF0033" />
        </View>
        <View style={{ flex: 1 }}>
          <View style={styles.heroTitleRow}>
            <Text style={[styles.heroTitle, { color: theme.text }]}>
              Camuflagem de Ícone
            </Text>
            <View style={styles.ultraOutlineBadge}>
              <Text style={styles.ultraOutlineText}>ULTRA</Text>
            </View>
          </View>
          <Text style={[styles.heroDesc, { color: theme.textSecondary }]}>
            Altere o ícone e o nome exibidos na tela inicial do seu celular para discrição total (Exclusivo ULTRA).
          </Text>
        </View>
      </View>

      {/* Phone Home Screen Preview */}
      <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
        PRÉVIA NA TELA INICIAL DO CELULAR
      </Text>
      <View style={styles.phonePreviewCard}>
        <View style={styles.phoneStatusBar}>
          <Text style={styles.phoneTime}>09:41</Text>
          <View style={styles.phoneStatusIcons}>
            <Ionicons name="cellular" size={12} color="#9CA3AF" />
            <Ionicons name="wifi" size={12} color="#9CA3AF" />
            <Ionicons name="battery-full" size={14} color="#9CA3AF" />
          </View>
        </View>

        <View style={styles.phoneDockRow}>
          <View style={styles.phoneAppCol}>
            <View style={[styles.mockAppTile, { backgroundColor: '#22C55E' }]}>
              <Ionicons name="call" size={24} color="#FFFFFF" />
            </View>
            <Text style={styles.phoneAppLabel}>Telefone</Text>
          </View>

          <View style={styles.phoneAppCol}>
            <View style={[styles.mockAppTile, { backgroundColor: '#3B82F6' }]}>
              <Ionicons name="chatbubble" size={23} color="#FFFFFF" />
            </View>
            <Text style={styles.phoneAppLabel}>Mensagens</Text>
          </View>

          <View style={styles.phoneAppCol}>
            <DisguiseIconBadge iconId={selectedIcon} size={52} selected />
            <Text
              style={[styles.phoneAppLabel, { color: '#FF3355', fontFamily: 'Inter_600SemiBold' }]}
              numberOfLines={1}
            >
              {currentOption.displayName}
            </Text>
          </View>

          <View style={styles.phoneAppCol}>
            <View style={[styles.mockAppTile, { backgroundColor: '#EF4444' }]}>
              <Ionicons name="camera" size={24} color="#FFFFFF" />
            </View>
            <Text style={styles.phoneAppLabel}>Câmera</Text>
          </View>
        </View>

        <View style={styles.previewNameBar}>
          <Ionicons name="sparkles" size={13} color="#FF3355" />
          <Text style={styles.previewNameLabel}>
            Nome de apresentação:{' '}
            <Text style={{ color: '#FFFFFF', fontFamily: 'Inter_600SemiBold' }}>
              {currentOption.displayName}
            </Text>
          </Text>
        </View>
      </View>

      {/* Auto-Sync Lockscreen Facade Checkbox */}
      <TouchableOpacity
        style={[
          styles.syncCard,
          {
            backgroundColor: theme.surface,
            borderColor: syncFacade ? '#FF0033' : theme.border,
          },
        ]}
        onPress={handleToggleSyncFacade}
        activeOpacity={0.8}
      >
        <View
          style={[
            styles.checkbox,
            {
              backgroundColor: syncFacade ? '#FF0033' : 'transparent',
              borderColor: syncFacade ? '#FF0033' : theme.border,
            },
          ]}
        >
          {syncFacade && <Ionicons name="checkmark" size={15} color="#FFFFFF" />}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.syncTitle, { color: theme.text }]}>
            Sincronizar Tela de Fachada Automaticamente
          </Text>
          <Text style={[styles.syncDesc, { color: theme.textSecondary }]}>
            Ao escolher Calculadora ou Navegador, a tela de desbloqueio muda junto para camuflagem total.
          </Text>
        </View>
      </TouchableOpacity>

      {/* Disguise List */}
      <Text style={[styles.sectionLabel, { color: theme.textSecondary, marginTop: 22 }]}>
        ESCOLHA O DISFARCE DO ÍCONE & NOME
      </Text>

      <View style={{ gap: 12 }}>
        {DISGUISE_OPTIONS.map((option) => {
          const isActive = selectedIcon === option.id;
          return (
            <TouchableOpacity
              key={option.id}
              style={[
                styles.optionCard,
                {
                  backgroundColor: theme.surface,
                  borderColor: isActive ? '#FF0033' : theme.border,
                  borderWidth: isActive ? 1.8 : 1,
                },
              ]}
              onPress={() => handleSelectIcon(option)}
              activeOpacity={0.8}
            >
              <DisguiseIconBadge
                iconId={option.id}
                size={58}
                selected={isActive}
                showUltraDiamond={!option.isFree}
                showActiveCheck={isActive}
              />

              <View style={styles.optionCenter}>
                <View style={styles.optionTitleRow}>
                  <Text style={[styles.optionTitle, { color: theme.text }]}>
                    {option.label}
                  </Text>
                  {isActive ? (
                    <View style={styles.activeTag}>
                      <Text style={styles.activeTagText}>ATIVO</Text>
                    </View>
                  ) : !option.isFree ? (
                    <View style={styles.ultraOutlineBadge}>
                      <Text style={styles.ultraOutlineText}>ULTRA</Text>
                    </View>
                  ) : null}
                </View>

                <Text style={[styles.optionDesc, { color: theme.textSecondary }]}>
                  {option.description}
                </Text>

                <Text style={[styles.appearsAs, { color: theme.textSecondary }]}>
                  Aa Aparece como:{' '}
                  <Text style={{ color: '#FF0033', fontFamily: 'Inter_600SemiBold' }}>
                    {option.displayName}
                  </Text>
                </Text>
              </View>

              <View
                style={[
                  styles.useBtn,
                  isActive
                    ? { backgroundColor: 'rgba(255, 0, 51, 0.14)' }
                    : { backgroundColor: theme.surfaceHighlight },
                ]}
              >
                <Text
                  style={[
                    styles.useBtnText,
                    { color: isActive ? '#FF0033' : theme.text },
                  ]}
                >
                  {isActive ? 'Ativado' : 'Usar'}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Info Notice Box */}
      <View style={[styles.infoBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons
          name="information-circle-outline"
          size={20}
          color="#FF0033"
          style={{ marginTop: 2 }}
        />
        <Text style={[styles.infoBoxText, { color: theme.textSecondary }]}>
          <Text style={{ color: theme.text, fontFamily: 'Inter_600SemiBold' }}>
            Como funciona no Android:{' '}
          </Text>
          A troca do ícone e do nome de apresentação altera a entrada do aplicativo no inicializador do celular. Em alguns modelos, pode ser necessário sair para a tela inicial para ver o novo nome atualizado.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    marginBottom: 22,
  },
  heroIconBox: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 0, 51, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 0, 51, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
    flexWrap: 'wrap',
  },
  heroTitle: {
    fontSize: 18,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  heroDesc: {
    fontSize: 12.5,
    fontFamily: 'Inter_400Regular',
    lineHeight: 18,
  },
  ultraOutlineBadge: {
    borderWidth: 1,
    borderColor: '#00D8FF',
    backgroundColor: 'rgba(0, 216, 255, 0.08)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  ultraOutlineText: {
    color: '#00B8D4',
    fontSize: 10,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 0.8,
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  phonePreviewCard: {
    backgroundColor: '#11161F',
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  phoneStatusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
    paddingHorizontal: 4,
  },
  phoneTime: {
    color: '#9CA3AF',
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  phoneStatusIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  phoneDockRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  phoneAppCol: {
    alignItems: 'center',
    width: 68,
  },
  mockAppTile: {
    width: 52,
    height: 52,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneAppLabel: {
    color: '#D1D5DB',
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    marginTop: 6,
    textAlign: 'center',
  },
  previewNameBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  previewNameLabel: {
    color: '#9CA3AF',
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  syncCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1.2,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncTitle: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    marginBottom: 3,
  },
  syncDesc: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    lineHeight: 17,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    gap: 12,
  },
  optionCenter: {
    flex: 1,
  },
  optionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    paddingRight: 6,
  },
  optionTitle: {
    fontSize: 15,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  activeTag: {
    borderWidth: 1,
    borderColor: '#FF0033',
    backgroundColor: 'rgba(255, 0, 51, 0.1)',
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  activeTagText: {
    color: '#FF0033',
    fontSize: 9.5,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 0.6,
  },
  optionDesc: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    lineHeight: 16,
    marginBottom: 6,
  },
  appearsAs: {
    fontSize: 11.5,
    fontFamily: 'Inter_400Regular',
  },
  useBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    minWidth: 68,
    alignItems: 'center',
  },
  useBtnText: {
    fontSize: 12.5,
    fontFamily: 'Inter_600SemiBold',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 15,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 18,
  },
  infoBoxText: {
    flex: 1,
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    lineHeight: 18,
  },
});
