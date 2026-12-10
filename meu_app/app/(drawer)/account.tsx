import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
  Modal,
  TextInput,
  Image,
} from 'react-native';
import { auth } from '@/src/services/FirebaseConfig';
import { sendPasswordResetEmail, deleteUser } from 'firebase/auth';
import * as SecureStore from 'expo-secure-store';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { registerDevice } from '@/src/services/ApiService';
import { useAppContext } from '@/src/contexts/AppContext';
import { LANGUAGE_MAP } from '@/src/i18n';
import { getFriendlyFirebaseAuthError } from '@/src/services/FirebaseAuthErrors';
import { deleteAllUserFirestoreData, syncSettingsToCloud } from '@/src/services/FirebaseDB';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export default function AccountScreen() {
  const { activePalette: currentColors, userPlan, setUserPlan, language, t } = useAppContext();
  const currentLangItem = LANGUAGE_MAP[language];
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [deviceDetails, setDeviceDetails] = useState<string>('Carregando...');

  // Modal Redefinir PIN Principal
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');

  const fetchAccountData = async () => {
    setLoading(true);
    try {
      const savedDeviceId = await SecureStore.getItemAsync('device_id');
      if (savedDeviceId) setDeviceDetails(savedDeviceId);

      const user = await registerDevice();
      if (user) {
        if ((user as any).plan && userPlan === 'FREE') {
          setUserPlan((user as any).plan);
        }
        if ((user as any).device_id) {
          setDeviceDetails((user as any).device_id);
        }
      }
    } catch (error) {
      console.warn('Erro ao buscar dados da conta:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccountData();
  }, []);

  const handleResetPassword = async () => {
    const email = auth.currentUser?.email;
    if (!email) {
      Alert.alert('Erro', 'E-mail do usuário não encontrado.');
      return;
    }

    setResetLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      Alert.alert(
        'E-mail Enviado',
        `Um link para redefinir sua senha foi enviado para ${email}. Verifique sua caixa de entrada e spam.`
      );
    } catch (error: any) {
      Alert.alert('Erro', getFriendlyFirebaseAuthError(error));
    } finally {
      setResetLoading(false);
    }
  };

  const handleChangeMainPin = async () => {
    const savedPin = await SecureStore.getItemAsync('user_pin');
    if (savedPin && currentPinInput !== savedPin) {
      Alert.alert('PIN Incorreto', 'O PIN atual digitado não confere.');
      return;
    }
    if (!/^\d{4}$/.test(newPinInput)) {
      Alert.alert('PIN Inválido', 'O novo PIN principal deve ter exatamente 4 dígitos numéricos.');
      return;
    }
    if (newPinInput !== confirmPinInput) {
      Alert.alert('Divergência', 'A confirmação do novo PIN não coincide.');
      return;
    }

    await SecureStore.setItemAsync('user_pin', newPinInput);
    syncSettingsToCloud().catch(() => {});
    setPinModalVisible(false);
    setCurrentPinInput('');
    setNewPinInput('');
    setConfirmPinInput('');
    Alert.alert('PIN Atualizado', 'Seu PIN principal foi alterado e sincronizado com o Portal Web.');
  };

  const handleRestoreFromCloud = async () => {
    Alert.alert(
      t('download_all_cloud'),
      t('download_all_cloud_sub'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('download_all'),
          onPress: async () => {
            setRestoreLoading(true);
            try {
              const { restoreAllFromCloud } = await import('@/src/services/VaultService');
              const res = await restoreAllFromCloud(false);
              if (res.total === 0) {
                Alert.alert('Nuvem Vazia', 'Nenhum arquivo foi encontrado no backup em nuvem desta conta.');
              } else {
                Alert.alert(
                  'Restauração Concluída',
                  `Baixados: ${res.downloaded}\nJá no aparelho: ${res.skipped}${
                    res.failed > 0 ? `\nFalhas: ${res.failed}` : ''
                  }`
                );
              }
            } catch (e: any) {
              Alert.alert('Erro', e?.message || 'Não foi possível restaurar os arquivos da nuvem.');
            } finally {
              setRestoreLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleNukeAccount = () => {
    Alert.alert(
      '🚨 PROTOCOLO DE EXCLUSÃO',
      'Isso apagará permanentemente seus arquivos locais, seu backup em nuvem e excluirá sua conta. Esta operação é irreversível.',
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('delete'),
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              const currentUser = auth.currentUser;
              const { nukeVault, deleteAllCloudBackupFiles } = await import('@/src/services/VaultService');
              await deleteAllCloudBackupFiles();
              if (currentUser) {
                await deleteAllUserFirestoreData(currentUser.uid);
              }
              await nukeVault();
              await SecureStore.deleteItemAsync('user_pin');
              await SecureStore.deleteItemAsync('fake_pin');
              await SecureStore.deleteItemAsync('kamikaze_pin');
              await SecureStore.deleteItemAsync('has_onboarded');

              if (currentUser) {
                try {
                  await deleteUser(currentUser);
                } catch (delErr: any) {
                  await auth.signOut();
                  Alert.alert(
                    'Dados Apagados',
                    `Seus dados locais e da nuvem foram apagados. ${getFriendlyFirebaseAuthError(delErr)}`
                  );
                  return;
                }
              }

              Alert.alert('Protocolo Concluído', 'Sua conta e todos os seus dados foram apagados permanentemente.');
            } catch (error: any) {
              Alert.alert('Erro', getFriendlyFirebaseAuthError(error));
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const planUpper = (userPlan || 'FREE').toUpperCase();
  const isUltra = planUpper === 'ULTRA';
  const isPro = planUpper === 'PRO';

  const badgeStyle = isUltra
    ? { backgroundColor: '#00F5A0', color: '#000000', label: '💎 ULTRA' }
    : isPro
    ? { backgroundColor: '#FFD700', color: '#000000', label: '👑 PRO VIP' }
    : { backgroundColor: '#2B2B2B', color: '#FFFFFF', label: 'FREE' };

  const currentUserEmail = auth.currentUser?.email || '—';

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: currentColors.background }]}
      contentContainerStyle={{
        paddingHorizontal: 18,
        paddingTop: 18,
        paddingBottom: Math.max(insets.bottom, 24) + 34,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: currentColors.text }]}>{t('manage_account')}</Text>
        <Text style={[styles.subtitle, { color: currentColors.textSecondary }]}>
          {t('manage_account_sub')}
        </Text>
      </View>

      {/* Profile Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: currentColors.surface, borderColor: currentColors.border },
        ]}
      >
        <View style={styles.profileHeader}>
          <View style={styles.avatarCircle}>
            <Ionicons name="person" size={38} color="#FF0033" />
          </View>
          <View style={styles.profileDetails}>
            <Text style={[styles.emailText, { color: currentColors.text }]} numberOfLines={1}>
              {currentUserEmail}
            </Text>
            <View style={{ flexDirection: 'row', marginTop: 6 }}>
              <View style={[styles.badge, { backgroundColor: badgeStyle.backgroundColor }]}>
                <Text style={[styles.badgeText, { color: badgeStyle.color }]}>
                  {badgeStyle.label}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: currentColors.border }]} />

        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: currentColors.textSecondary }]}>{t('current_plan')}</Text>
          <Text style={[styles.infoValue, { color: currentColors.text }]}>
            {isUltra
              ? t('plan_ultra_desc')
              : isPro
              ? t('plan_pro_desc')
              : t('plan_free_desc')}
          </Text>
        </View>

        {!isUltra && (
          <TouchableOpacity
            style={styles.upgradeButton}
            onPress={() => router.push('/paywall')}
            activeOpacity={0.85}
          >
            <Ionicons name="sparkles" size={16} color="#000000" style={{ marginRight: 8 }} />
            <Text style={styles.upgradeButtonText}>
              {isPro ? t('upgrade_to_ultra_btn') : t('upgrade_to_pro_btn')}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* AÇÕES E SEGURANÇA */}
      <Text style={[styles.sectionHeader, { color: currentColors.textSecondary }]}>
        {t('actions_security')}
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: currentColors.surface, borderColor: currentColors.border },
        ]}
      >
        {/* Idioma do Aplicativo com Bandeira PNG */}
        <TouchableOpacity
          style={styles.actionRow}
          onPress={() => router.push('/(drawer)/language')}
          activeOpacity={0.75}
        >
          <View style={styles.actionIconContainer}>
            <Image
              source={currentLangItem.flag}
              style={{ width: 26, height: 18, borderRadius: 3 }}
              resizeMode="cover"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.actionText, { color: currentColors.text }]}>
              {t('app_language')}
            </Text>
            <Text style={[styles.actionSub, { color: currentColors.textSecondary }]}>
              {currentLangItem.nativeName} · {currentLangItem.regionLabel}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={currentColors.textSecondary} />
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: currentColors.border }]} />

        {/* Redefinir Senha */}
        <TouchableOpacity style={styles.actionRow} onPress={handleResetPassword} disabled={resetLoading}>
          <View style={styles.actionIconContainer}>
            <Ionicons name="key" size={18} color="#FF0033" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.actionText, { color: currentColors.text }]}>{t('reset_password')}</Text>
            <Text style={[styles.actionSub, { color: currentColors.textSecondary }]}>
              {t('reset_password_sub')}
            </Text>
          </View>
          {resetLoading ? (
            <ActivityIndicator size="small" color="#FF0033" />
          ) : (
            <Ionicons name="chevron-forward" size={18} color={currentColors.textSecondary} />
          )}
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: currentColors.border }]} />

        {/* Redefinir PIN Principal */}
        <TouchableOpacity style={styles.actionRow} onPress={() => setPinModalVisible(true)}>
          <View style={styles.actionIconContainer}>
            <Ionicons name="keypad" size={18} color="#FF0033" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.actionText, { color: currentColors.text }]}>
              {t('reset_main_pin')}
            </Text>
            <Text style={[styles.actionSub, { color: currentColors.textSecondary }]}>
              {t('reset_main_pin_sub')}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={currentColors.textSecondary} />
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: currentColors.border }]} />

        {/* Criptografia On-Device */}
        <View style={styles.actionRow}>
          <View style={styles.actionIconContainer}>
            <Ionicons name="shield-checkmark" size={18} color="#10B981" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.actionText, { color: currentColors.text }]}>
              {t('on_device_crypto')}
            </Text>
            <Text style={[styles.actionSub, { color: currentColors.textSecondary }]}>
              {t('on_device_crypto_sub')}
            </Text>
          </View>
          <Text style={styles.activeGreen}>{t('active')}</Text>
        </View>

        <View style={[styles.divider, { backgroundColor: currentColors.border }]} />

        {/* ID do Dispositivo */}
        <View style={styles.actionRow}>
          <View style={styles.actionIconContainer}>
            <Ionicons name="phone-portrait-outline" size={18} color="#E5E7EB" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.actionText, { color: currentColors.text }]}>{t('device_id')}</Text>
            <Text
              style={[styles.actionSub, { color: currentColors.textSecondary }]}
              numberOfLines={1}
            >
              {deviceDetails}
            </Text>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: currentColors.border }]} />

        {/* Sair da Conta */}
        <TouchableOpacity
          style={styles.actionRow}
          onPress={async () => {
            try {
              await auth.signOut();
              router.replace('/auth/login');
            } catch {
              Alert.alert('Erro', 'Não foi possível sair da conta.');
            }
          }}
        >
          <View style={styles.actionIconContainer}>
            <Ionicons name="log-out-outline" size={18} color="#FF0033" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.actionText, { color: currentColors.text }]}>{t('sign_out')}</Text>
            <Text style={[styles.actionSub, { color: currentColors.textSecondary }]}>
              {t('sign_out_sub')}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={currentColors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* NUVEM & MULTI-DISPOSITIVO */}
      <Text style={[styles.sectionHeader, { color: currentColors.textSecondary }]}>
        {t('cloud_multidevice')}
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: currentColors.surface, borderColor: currentColors.border },
        ]}
      >
        <TouchableOpacity
          style={styles.actionRow}
          onPress={handleRestoreFromCloud}
          disabled={restoreLoading}
        >
          <View style={styles.actionIconContainer}>
            <Ionicons name="cloud-download-outline" size={18} color="#00D8FF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.actionText, { color: currentColors.text }]}>
              {t('download_all_cloud')}
            </Text>
            <Text style={[styles.actionSub, { color: currentColors.textSecondary }]}>
              {t('download_all_cloud_sub')}
            </Text>
          </View>
          {restoreLoading ? (
            <ActivityIndicator size="small" color="#00D8FF" />
          ) : (
            <Ionicons name="chevron-forward" size={18} color={currentColors.textSecondary} />
          )}
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: currentColors.border }]} />

        <View style={styles.actionRow}>
          <View style={styles.actionIconContainer}>
            <Ionicons name="desktop-outline" size={18} color="#FF0033" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.actionText, { color: currentColors.text }]}>
              {t('desktop_backup')}
            </Text>
            <Text style={[styles.actionSub, { color: currentColors.textSecondary }]}>
              {t('desktop_backup_sub')}
            </Text>
          </View>
        </View>
      </View>

      {/* ZONA DE PERIGO */}
      <Text style={[styles.sectionHeader, { color: '#FF0033' }]}>{t('danger_zone')}</Text>
      <TouchableOpacity
        style={styles.nukeButton}
        onPress={handleNukeAccount}
        activeOpacity={0.85}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FF0033" />
        ) : (
          <>
            <Ionicons name="trash-bin-outline" size={20} color="#FF0033" style={{ marginRight: 10 }} />
            <Text style={styles.nukeText}>{t('nuke_account')}</Text>
          </>
        )}
      </TouchableOpacity>

      {/* Modal Redefinir PIN Principal */}
      <Modal visible={pinModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: currentColors.surface, borderColor: currentColors.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: currentColors.text }]}>
              Redefinir PIN Principal
            </Text>
            <Text style={[styles.modalSub, { color: currentColors.textSecondary }]}>
              Informe seu PIN atual e escolha o novo código de 4 dígitos.
            </Text>

            <TextInput
              style={[
                styles.modalInput,
                {
                  backgroundColor: currentColors.background,
                  color: currentColors.text,
                  borderColor: currentColors.border,
                },
              ]}
              placeholder="PIN Atual (4 dígitos)"
              placeholderTextColor="#6B7280"
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
              value={currentPinInput}
              onChangeText={setCurrentPinInput}
            />
            <TextInput
              style={[
                styles.modalInput,
                {
                  backgroundColor: currentColors.background,
                  color: currentColors.text,
                  borderColor: currentColors.border,
                },
              ]}
              placeholder="Novo PIN (4 dígitos)"
              placeholderTextColor="#6B7280"
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
              value={newPinInput}
              onChangeText={setNewPinInput}
            />
            <TextInput
              style={[
                styles.modalInput,
                {
                  backgroundColor: currentColors.background,
                  color: currentColors.text,
                  borderColor: currentColors.border,
                },
              ]}
              placeholder="Confirmar Novo PIN"
              placeholderTextColor="#6B7280"
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
              value={confirmPinInput}
              onChangeText={setConfirmPinInput}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => {
                  setPinModalVisible(false);
                  setCurrentPinInput('');
                  setNewPinInput('');
                  setConfirmPinInput('');
                }}
                style={{ padding: 12 }}
              >
                <Text style={{ color: currentColors.textSecondary, fontFamily: 'Inter_600SemiBold' }}>
                  Cancelar
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleChangeMainPin}>
                <Text style={{ color: '#FFFFFF', fontFamily: 'SpaceGrotesk_700Bold' }}>
                  Salvar PIN
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { marginBottom: 22 },
  title: {
    fontSize: 24,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.5,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    marginTop: 4,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    marginBottom: 24,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(255, 0, 51, 0.16)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileDetails: {
    flex: 1,
    marginLeft: 16,
  },
  emailText: {
    fontSize: 17,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
  },
  badgeText: {
    fontSize: 11,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1,
  },
  divider: {
    height: 1,
    marginVertical: 14,
    opacity: 0.45,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 4,
  },
  infoLabel: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  infoValue: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  upgradeButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#FF0033',
  },
  upgradeButtonText: {
    color: '#000000',
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 12.5,
    letterSpacing: 1,
  },
  sectionHeader: {
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.8,
    marginBottom: 10,
    marginLeft: 4,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  actionIconContainer: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#111111',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  actionText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  actionSub: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
  activeGreen: {
    color: '#10B981',
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 0.8,
  },
  nukeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#050505',
    borderWidth: 2,
    borderColor: '#FF0033',
    borderStyle: 'dashed',
    paddingVertical: 18,
    borderRadius: 12,
    marginTop: 4,
  },
  nukeText: {
    color: '#FF0033',
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 13,
    letterSpacing: 1.4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    padding: 22,
  },
  modalCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 22,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: 'SpaceGrotesk_700Bold',
    marginBottom: 6,
  },
  modalSub: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    marginBottom: 16,
    lineHeight: 19,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 13,
    fontSize: 15,
    marginBottom: 10,
    textAlign: 'center',
    letterSpacing: 6,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 8,
  },
  modalSaveBtn: {
    backgroundColor: '#FF0033',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
});
