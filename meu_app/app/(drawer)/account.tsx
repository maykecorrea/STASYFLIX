import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { auth } from '@/src/services/FirebaseConfig';
import { sendPasswordResetEmail, deleteUser } from 'firebase/auth';
import * as SecureStore from 'expo-secure-store';
import { registerDevice } from '@/src/services/ApiService';
import { useAppContext } from '@/src/contexts/AppContext';
import { getFriendlyFirebaseAuthError } from '@/src/services/FirebaseAuthErrors';
import { deleteAllUserFirestoreData } from '@/src/services/FirebaseDB';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export default function AccountScreen() {
  const { activePalette: currentColors, userPlan, setUserPlan } = useAppContext();
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [daysRemaining, setDaysRemaining] = useState<number | null>(null);
  const [deviceDetails, setDeviceDetails] = useState<string>('Dispositivo Atual');

  const fetchAccountData = async () => {
    setLoading(true);
    try {
      const user = await registerDevice();
      if (user) {
        const plan = (user as any).plan || 'FREE';
        setUserPlan(plan);
        setDeviceDetails((user as any).device_id || 'Dispositivo Atual');

        if (plan === 'TRIAL' && (user as any).trial_ends_at) {
          const endsAt = new Date((user as any).trial_ends_at);
          const diffDays = Math.ceil((endsAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
          setDaysRemaining(diffDays > 0 ? diffDays : 0);
        } else {
          setDaysRemaining(null);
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

  const handleRestoreFromCloud = async () => {
    Alert.alert(
      'Restaurar Backup da Nuvem',
      'Deseja baixar todos os arquivos da nuvem desta conta para este celular? Os álbuns originais serão recriados e criptografados localmente.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'BAIXAR TUDO',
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
                  `Baixados: ${res.downloaded}\nJá no aparelho: ${res.skipped}${res.failed > 0 ? `\nFalhas: ${res.failed}` : ''}`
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
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'DESTRUIR CONTA',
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
                  // Se exigir login recente, desconecta após limpar dados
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

  const getPlanBadgeStyle = () => {
    if (userPlan === 'PRO') {
      return { backgroundColor: '#FFD700', color: '#000' };
    }
    if (userPlan === 'TRIAL') {
      return { backgroundColor: '#FF9F0A', color: '#FFF' };
    }
    return { backgroundColor: '#333', color: '#FFF' };
  };

  if (loading && !userPlan) {
    return (
      <View style={[styles.centered, { backgroundColor: currentColors.background }]}>
        <ActivityIndicator size="large" color={currentColors.tint} />
      </View>
    );
  }

  const currentUserEmail = auth.currentUser?.email || 'Não autenticado';

  return (
    <ScrollView style={[styles.container, { backgroundColor: currentColors.background }]} contentContainerStyle={{ paddingBottom: 100 }}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: currentColors.text }]}>GERENCIAR CONTA</Text>
        <Text style={[styles.subtitle, { color: currentColors.textSecondary }]}>Configurações de perfil, nuvem e segurança</Text>
      </View>

      {/* Info Card */}
      <View style={[styles.card, { backgroundColor: currentColors.surface, borderColor: currentColors.border }]}>
        <View style={styles.profileHeader}>
          <View style={[styles.avatarGlow, { backgroundColor: userPlan === 'PRO' ? 'rgba(255, 215, 0, 0.2)' : 'rgba(255, 0, 51, 0.2)' }]}>
            <Ionicons name="person" size={40} color={userPlan === 'PRO' ? '#FFD700' : currentColors.tint} />
          </View>
          <View style={styles.profileDetails}>
            <Text style={[styles.emailText, { color: currentColors.text }]} numberOfLines={1}>{currentUserEmail}</Text>
            <View style={{ flexDirection: 'row', marginTop: 6, alignItems: 'center' }}>
              <View style={[styles.badge, getPlanBadgeStyle()]}>
                <Text style={[styles.badgeText, { color: getPlanBadgeStyle().color }]}>
                  {userPlan === 'PRO' ? '👑 PRO VIP' : userPlan === 'TRIAL' ? '⏰ TESTE' : 'BÁSICO'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.divider} />
        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: currentColors.textSecondary }]}>Plano Atual</Text>
          <Text style={[styles.infoValue, { color: currentColors.text }]}>
            {userPlan === 'PRO' ? 'Acesso Total Militar' : userPlan === 'TRIAL' ? 'Período de Experiência' : 'Gratuito'}
          </Text>
        </View>

        {daysRemaining !== null && (
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: currentColors.textSecondary }]}>Tempo Restante</Text>
            <Text style={[styles.infoValue, { color: '#FF9F0A', fontFamily: 'SpaceGrotesk_700Bold' }]}>
              {daysRemaining} {daysRemaining === 1 ? 'dia' : 'dias'}
            </Text>
          </View>
        )}

        {userPlan === 'FREE' && (
          <TouchableOpacity
            style={[styles.upgradeButton, { backgroundColor: currentColors.tint }]}
            onPress={() => router.push('/paywall')}
            activeOpacity={0.8}
          >
            <Ionicons name="sparkles" size={16} color="#000" style={{ marginRight: 6 }} />
            <Text style={styles.upgradeButtonText}>FAZER UPGRADE PARA PRO</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Cloud Multi-Device & Desktop Backup Card */}
      <Text style={styles.sectionHeader}>NUVEM & MULTI-DISPOSITIVO</Text>
      <View style={[styles.card, { backgroundColor: currentColors.surface, borderColor: currentColors.border }]}>
        <TouchableOpacity style={styles.actionRow} onPress={handleRestoreFromCloud} disabled={restoreLoading}>
          <View style={styles.actionIconContainer}>
            <Ionicons name="cloud-download-outline" size={20} color="#00D8FF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.actionText, { color: currentColors.text }]}>Baixar Tudo da Nuvem</Text>
            <Text style={{ color: currentColors.textSecondary, fontSize: 12, marginTop: 2 }}>
              Restaura todos os álbuns e arquivos da conta neste celular
            </Text>
          </View>
          {restoreLoading ? (
            <ActivityIndicator size="small" color="#00D8FF" />
          ) : (
            <Ionicons name="chevron-forward" size={20} color={currentColors.textSecondary} />
          )}
        </TouchableOpacity>

        <View style={styles.divider} />

        <View style={styles.actionRow}>
          <View style={styles.actionIconContainer}>
            <Ionicons name="desktop-outline" size={20} color={currentColors.tint} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.actionText, { color: currentColors.text }]}>Backup Completo no Desktop</Text>
            <Text style={{ color: currentColors.textSecondary, fontSize: 12, marginTop: 2 }}>
              Entre com este mesmo e-mail na Homepage StashFlix pelo computador para baixar todo o backup em .ZIP
            </Text>
          </View>
        </View>
      </View>

      {/* Security Actions Card */}
      <Text style={styles.sectionHeader}>AÇÕES E SEGURANÇA</Text>
      <View style={[styles.card, { backgroundColor: currentColors.surface, borderColor: currentColors.border }]}>
        <TouchableOpacity style={styles.actionRow} onPress={handleResetPassword} disabled={resetLoading}>
          <View style={styles.actionIconContainer}>
            <Ionicons name="key-sharp" size={20} color={currentColors.tint} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.actionText, { color: currentColors.text }]}>Redefinir Senha</Text>
            <Text style={{ color: currentColors.textSecondary, fontSize: 12, marginTop: 2 }}>
              Enviar e-mail de recuperação para atualizar credenciais
            </Text>
          </View>
          {resetLoading ? (
            <ActivityIndicator size="small" color={currentColors.tint} />
          ) : (
            <Ionicons name="chevron-forward" size={20} color={currentColors.textSecondary} />
          )}
        </TouchableOpacity>

        <View style={styles.divider} />

        <View style={styles.actionRow}>
          <View style={styles.actionIconContainer}>
            <Ionicons name="shield-checkmark" size={20} color="#00FF66" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.actionText, { color: currentColors.text }]}>Criptografia On-Device</Text>
            <Text style={{ color: currentColors.textSecondary, fontSize: 12, marginTop: 2 }}>
              AES-256-CBC ativo e protegendo o cofre
            </Text>
          </View>
          <Text style={{ color: '#00FF66', fontSize: 12, fontFamily: 'SpaceGrotesk_700Bold' }}>ATIVO</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.actionRow}>
          <View style={styles.actionIconContainer}>
            <Ionicons name="phone-portrait-outline" size={20} color={currentColors.text} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.actionText, { color: currentColors.text }]}>ID do Dispositivo</Text>
            <Text style={{ color: currentColors.textSecondary, fontSize: 11, marginTop: 2 }} numberOfLines={1}>
              {deviceDetails}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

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
            <Ionicons name="log-out-outline" size={20} color={currentColors.tint} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.actionText, { color: currentColors.text }]}>Sair da Conta</Text>
            <Text style={{ color: currentColors.textSecondary, fontSize: 12, marginTop: 2 }}>
              Encerrar sessão neste dispositivo
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={currentColors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Danger Zone */}
      <Text style={[styles.sectionHeader, { color: '#FF0033' }]}>ZONA DE PERIGO</Text>
      <TouchableOpacity style={styles.nukeButton} onPress={handleNukeAccount} activeOpacity={0.8} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#FF0033" />
        ) : (
          <>
            <Ionicons name="trash-bin-outline" size={20} color="#FF0033" style={{ marginRight: 10 }} />
            <Text style={styles.nukeText}>APAGAR TUDO E EXCLUIR CONTA</Text>
          </>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, paddingTop: 60 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { paddingBottom: 25 },
  title: { fontSize: 24, fontFamily: 'SpaceGrotesk_700Bold', letterSpacing: 2 },
  subtitle: { fontSize: 14, fontFamily: 'Inter_400Regular', marginTop: 5, letterSpacing: 1 },
  card: { borderRadius: 16, borderWidth: 1, padding: 20, marginBottom: 25 },
  profileHeader: { flexDirection: 'row', alignItems: 'center' },
  avatarGlow: { width: 70, height: 70, borderRadius: 35, justifyContent: 'center', alignItems: 'center' },
  profileDetails: { flex: 1, marginLeft: 15 },
  emailText: { fontSize: 18, fontFamily: 'SpaceGrotesk_700Bold', letterSpacing: 0.5 },
  badge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20 },
  badgeText: { fontSize: 11, fontFamily: 'SpaceGrotesk_700Bold', letterSpacing: 1 },
  divider: { height: 1, backgroundColor: '#1F1F1F', marginVertical: 15 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 8 },
  infoLabel: { fontSize: 14, fontFamily: 'Inter_400Regular' },
  infoValue: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  upgradeButton: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 15, padding: 14, borderRadius: 8 },
  upgradeButtonText: { color: '#000', fontFamily: 'SpaceGrotesk_700Bold', fontSize: 12, letterSpacing: 1 },
  sectionHeader: { fontSize: 12, fontFamily: 'SpaceGrotesk_700Bold', letterSpacing: 2, marginBottom: 12, marginLeft: 5, color: '#666' },
  actionRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5 },
  actionIconContainer: { width: 36, height: 36, borderRadius: 8, backgroundColor: '#141414', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  actionText: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  nukeButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#000', borderWidth: 2, borderColor: '#FF0033', padding: 20, borderRadius: 8, borderStyle: 'dashed', marginTop: 10 },
  nukeText: { color: '#FF0033', fontFamily: 'SpaceGrotesk_700Bold', fontSize: 13, letterSpacing: 1.5 },
});
