import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Alert,
  Switch,
  Modal,
  ScrollView,
  TextInput,
} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as ScreenCapture from 'expo-screen-capture';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Video, ResizeMode } from 'expo-av';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppContext } from '@/src/contexts/AppContext';
import { syncSettingsToCloud } from '@/src/services/FirebaseDB';

export default function AntiInvasionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activePalette: theme, userPlan } = useAppContext();

  const isProOrUltra = userPlan === 'PRO' || userPlan === 'ULTRA' || userPlan === 'TRIAL';
  const isUltra = userPlan === 'ULTRA';

  const [alerts, setAlerts] = useState<any[]>([]);
  const [showAlertsModal, setShowAlertsModal] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState<any>(null);

  // Defense Arsenal States
  const [alarmSiren, setAlarmSiren] = useState(false);
  const [alarmSirenSound, setAlarmSirenSound] = useState('police_siren');
  const [capturePhoto, setCapturePhoto] = useState(true);
  const [intruderVideoDuration, setIntruderVideoDuration] = useState<'0' | '5' | '15' | '30'>('0');
  const [spyMic, setSpyMic] = useState(false);
  const [ghostMode, setGhostMode] = useState(false);
  const [blockPrints, setBlockPrints] = useState(false);

  // Dead Man's Switch States
  const [kamikazePin, setKamikazePin] = useState<string | null>(null);
  const [autoDestructDays, setAutoDestructDays] = useState<string | null>(null);
  const [kamikazeModalVisible, setKamikazeModalVisible] = useState(false);
  const [newKamikazePin, setNewKamikazePin] = useState('');

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    const dataStr = await SecureStore.getItemAsync('intruder_alerts');
    if (dataStr) {
      try {
        setAlerts(JSON.parse(dataStr));
      } catch {}
    }

    const alarmPref = await SecureStore.getItemAsync('alarm_siren_enabled');
    setAlarmSiren(alarmPref === 'true');

    const soundPref = await SecureStore.getItemAsync('alarm_siren_sound');
    if (soundPref) setAlarmSirenSound(soundPref);

    const photoPref = await SecureStore.getItemAsync('breakin_alerts');
    setCapturePhoto(photoPref !== 'false');

    const videoPref = await SecureStore.getItemAsync('intruder_video_duration');
    if (videoPref) setIntruderVideoDuration(videoPref as any);

    const spyPref = await SecureStore.getItemAsync('spy_mic_enabled');
    setSpyMic(spyPref === 'true');

    const ghostPref = await SecureStore.getItemAsync('ghost_mode_enabled');
    setGhostMode(ghostPref === 'true');

    const printsPref = await SecureStore.getItemAsync('block_prints_enabled');
    setBlockPrints(printsPref === 'true');

    const kamikazePref = await SecureStore.getItemAsync('kamikaze_pin');
    setKamikazePin(kamikazePref || null);

    const destructPref = await SecureStore.getItemAsync('auto_destruct_days');
    setAutoDestructDays(destructPref || null);
  };

  const requirePro = (featureName: string) => {
    Alert.alert('Recurso PRO', `${featureName} faz parte dos planos PRO e ULTRA.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'VER PLANOS', onPress: () => router.push('/paywall') },
    ]);
  };

  const requireUltra = (featureName: string) => {
    Alert.alert('Recurso ULTRA', `${featureName} é exclusivo do Plano ULTRA.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'VER PLANO ULTRA', onPress: () => router.push('/paywall?tier=ultra') },
    ]);
  };

  const handleToggleAlarmSiren = async (value: boolean) => {
    if (value && !isProOrUltra) return requirePro('Alarme Sonoro (Sirene)');
    setAlarmSiren(value);
    await SecureStore.setItemAsync('alarm_siren_enabled', value ? 'true' : 'false');
    syncSettingsToCloud().catch(() => {});
  };

  const handleChangeAlarmSound = () => {
    if (!isProOrUltra) return requirePro('Alarme Sonoro (Sirene)');
    Alert.alert('Som da Sirene', 'Escolha o tipo de alarme para tocar ao detectar invasor:', [
      {
        text: 'Sirene Policial (Padrão)',
        onPress: async () => {
          setAlarmSirenSound('police_siren');
          await SecureStore.setItemAsync('alarm_siren_sound', 'police_siren');
        },
      },
      {
        text: 'Relógio Digital',
        onPress: async () => {
          setAlarmSirenSound('digital_watch_alarm_long.ogg');
          await SecureStore.setItemAsync('alarm_siren_sound', 'digital_watch_alarm_long.ogg');
        },
      },
      {
        text: 'Alarme Espacial',
        onPress: async () => {
          setAlarmSirenSound('spaceship_alarm.ogg');
          await SecureStore.setItemAsync('alarm_siren_sound', 'spaceship_alarm.ogg');
        },
      },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  const handleToggleCapturePhoto = async (value: boolean) => {
    setCapturePhoto(value);
    await SecureStore.setItemAsync('breakin_alerts', value ? 'true' : 'false');
    syncSettingsToCloud().catch(() => {});
  };

  const handleSelectVideoDuration = () => {
    if (!isUltra) return requireUltra('Gravação de Intruso (Vídeo)');
    Alert.alert('Gravação de Intruso (Vídeo)', 'Quanto tempo gravar o invasor ocultamente?', [
      {
        text: 'Desativada',
        onPress: async () => {
          setIntruderVideoDuration('0');
          await SecureStore.setItemAsync('intruder_video_duration', '0');
        },
      },
      {
        text: '5 Segundos',
        onPress: async () => {
          setIntruderVideoDuration('5');
          await SecureStore.setItemAsync('intruder_video_duration', '5');
        },
      },
      {
        text: '15 Segundos',
        onPress: async () => {
          setIntruderVideoDuration('15');
          await SecureStore.setItemAsync('intruder_video_duration', '15');
        },
      },
      {
        text: '30 Segundos',
        onPress: async () => {
          setIntruderVideoDuration('30');
          await SecureStore.setItemAsync('intruder_video_duration', '30');
        },
      },
    ]);
  };

  const handleToggleSpyMic = async (value: boolean) => {
    if (value && !isUltra) return requireUltra('Gravação de Intruso (Áudio)');
    setSpyMic(value);
    await SecureStore.setItemAsync('spy_mic_enabled', value ? 'true' : 'false');
    syncSettingsToCloud().catch(() => {});
  };

  const handleToggleGhostMode = async (value: boolean) => {
    if (value && !isProOrUltra) return requirePro('Modo Fantasma (Ocultar)');
    setGhostMode(value);
    await SecureStore.setItemAsync('ghost_mode_enabled', value ? 'true' : 'false');
    syncSettingsToCloud().catch(() => {});
  };

  const handleToggleBlockPrints = async (value: boolean) => {
    if (value && !isProOrUltra) return requirePro('Bloqueio de Prints');
    setBlockPrints(value);
    await SecureStore.setItemAsync('block_prints_enabled', value ? 'true' : 'false');
    try {
      if (value) {
        await ScreenCapture.preventScreenCaptureAsync();
      } else {
        await ScreenCapture.allowScreenCaptureAsync();
      }
      syncSettingsToCloud().catch(() => {});
    } catch {}
  };

  const handleAutoDestructMenu = () => {
    if (!isUltra) return requireUltra('Tempo de Autodestruição');
    Alert.alert('Tempo de Autodestruição', 'Apagar o cofre após quantos dias sem uso?', [
      {
        text: 'Desativado',
        onPress: async () => {
          setAutoDestructDays(null);
          await SecureStore.deleteItemAsync('auto_destruct_days');
          syncSettingsToCloud().catch(() => {});
        },
      },
      {
        text: '7 Dias',
        onPress: async () => {
          setAutoDestructDays('7');
          await SecureStore.setItemAsync('auto_destruct_days', '7');
          syncSettingsToCloud().catch(() => {});
        },
      },
      {
        text: '14 Dias',
        onPress: async () => {
          setAutoDestructDays('14');
          await SecureStore.setItemAsync('auto_destruct_days', '14');
          syncSettingsToCloud().catch(() => {});
        },
      },
      {
        text: '30 Dias',
        onPress: async () => {
          setAutoDestructDays('30');
          await SecureStore.setItemAsync('auto_destruct_days', '30');
          syncSettingsToCloud().catch(() => {});
        },
      },
    ]);
  };

  const handleSetKamikazePin = async () => {
    if (newKamikazePin.length !== 4) {
      Alert.alert('Erro', 'O PIN de Emergência deve ter exatamente 4 dígitos.');
      return;
    }
    await SecureStore.setItemAsync('kamikaze_pin', newKamikazePin);
    setKamikazePin(newKamikazePin);
    setKamikazeModalVisible(false);
    setNewKamikazePin('');
    syncSettingsToCloud().catch(() => {});
    Alert.alert('Sucesso', 'PIN de Emergência configurado com sucesso.');
  };

  const handleDeleteAlert = async (id: string) => {
    const updated = alerts.filter((a) => a.id !== id);
    setAlerts(updated);
    await SecureStore.setItemAsync('intruder_alerts', JSON.stringify(updated));
  };

  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const sirenLabel =
    alarmSirenSound === 'spaceship_alarm.ogg'
      ? '🚨 Alarme Espacial — toque para trocar'
      : alarmSirenSound === 'digital_watch_alarm_long.ogg'
      ? '🚨 Relógio Digital — toque para trocar'
      : '🚨 Sirene Policial (Volume Máximo - Padrão) — toque para trocar';

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 24) + 34 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Dashboard */}
        <LinearGradient colors={['rgba(255, 0, 51, 0.14)', 'transparent']} style={styles.dashboardHeader}>
          <Ionicons name="shield-half" size={50} color="#99001A" style={{ marginBottom: 12 }} />
          <Text style={[styles.title, { color: theme.text }]}>QUARTEL-GENERAL</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Sistemas de Defesa Ativos
          </Text>
        </LinearGradient>

        {/* // ARSENAL DE DEFESA */}
        <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
          {'// ARSENAL DE DEFESA'}
        </Text>
        <View style={[styles.sectionCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          {/* 1. Alarme Sonoro (Sirene) */}
          <View style={styles.optionRow}>
            <TouchableOpacity style={styles.optionLeft} onPress={handleChangeAlarmSound}>
              <View style={styles.titleRow}>
                <Text style={[styles.optionText, { color: theme.text }]}>
                  Alarme Sonoro (Sirene)
                </Text>
                <View style={styles.proBadge}>
                  <Text style={styles.proText}>PRO</Text>
                </View>
              </View>
              <Text style={[styles.optionDesc, { color: theme.textSecondary }]}>{sirenLabel}</Text>
            </TouchableOpacity>
            <Switch
              value={alarmSiren}
              onValueChange={handleToggleAlarmSiren}
              trackColor={{ false: '#D1D5DB', true: '#FF0033' }}
              thumbColor={alarmSiren ? '#FFFFFF' : '#6B7280'}
            />
          </View>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          {/* 2. Captura de Intruso (Foto) */}
          <View style={styles.optionRow}>
            <View style={styles.optionLeft}>
              <Text style={[styles.optionText, { color: theme.text }]}>
                Captura de Intruso (Foto)
              </Text>
              <Text style={[styles.optionDesc, { color: theme.textSecondary }]}>
                Tira uma foto em segredo de quem errar a senha
              </Text>
            </View>
            <Switch
              value={capturePhoto}
              onValueChange={handleToggleCapturePhoto}
              trackColor={{ false: '#D1D5DB', true: '#FF0033' }}
              thumbColor={capturePhoto ? '#FFFFFF' : '#6B7280'}
            />
          </View>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          {/* 3. Gravação de Intruso (Vídeo) */}
          <TouchableOpacity style={styles.optionRow} onPress={handleSelectVideoDuration}>
            <View style={styles.optionLeft}>
              <View style={styles.titleRow}>
                <Text style={[styles.optionText, { color: theme.text }]}>
                  Gravação de Intruso (Vídeo)
                </Text>
                <View style={styles.ultraBadge}>
                  <Text style={styles.ultraText}>ULTRA</Text>
                </View>
              </View>
              <Text style={[styles.optionDesc, { color: theme.textSecondary }]}>
                {intruderVideoDuration === '0'
                  ? 'Gravação desativada'
                  : `Gravar vídeo oculto de ${intruderVideoDuration}s`}
              </Text>
            </View>
          </TouchableOpacity>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          {/* 4. Gravação de Intruso (Áudio) */}
          <View style={styles.optionRow}>
            <View style={styles.optionLeft}>
              <View style={styles.titleRow}>
                <Text style={[styles.optionText, { color: theme.text }]}>
                  Gravação de Intruso (Áudio)
                </Text>
                <View style={styles.ultraBadge}>
                  <Text style={styles.ultraText}>ULTRA</Text>
                </View>
              </View>
              <Text style={[styles.optionDesc, { color: theme.textSecondary }]}>
                Grava o áudio do ambiente secretamente ao errarem a senha
              </Text>
            </View>
            <Switch
              value={spyMic}
              onValueChange={handleToggleSpyMic}
              trackColor={{ false: '#D1D5DB', true: '#FF0033' }}
              thumbColor={spyMic ? '#FFFFFF' : '#6B7280'}
            />
          </View>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          {/* 5. Modo Fantasma (Ocultar) */}
          <View style={styles.optionRow}>
            <View style={styles.optionLeft}>
              <View style={styles.titleRow}>
                <Text style={[styles.optionText, { color: theme.text }]}>
                  Modo Fantasma (Ocultar)
                </Text>
                <View style={styles.proBadge}>
                  <Text style={styles.proText}>PRO</Text>
                </View>
              </View>
              <Text style={[styles.optionDesc, { color: theme.textSecondary }]}>
                Oculta a prévia da tela do app nos aplicativos recentes
              </Text>
            </View>
            <Switch
              value={ghostMode}
              onValueChange={handleToggleGhostMode}
              trackColor={{ false: '#D1D5DB', true: '#FF0033' }}
              thumbColor={ghostMode ? '#FFFFFF' : '#6B7280'}
            />
          </View>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          {/* 6. Bloqueio de Prints */}
          <View style={styles.optionRow}>
            <View style={styles.optionLeft}>
              <View style={styles.titleRow}>
                <Text style={[styles.optionText, { color: theme.text }]}>Bloqueio de Prints</Text>
                <View style={styles.proBadge}>
                  <Text style={styles.proText}>PRO</Text>
                </View>
              </View>
              <Text style={[styles.optionDesc, { color: theme.textSecondary }]}>
                Impede que tirem fotos ou gravem a tela do app (Android)
              </Text>
            </View>
            <Switch
              value={blockPrints}
              onValueChange={handleToggleBlockPrints}
              trackColor={{ false: '#D1D5DB', true: '#FF0033' }}
              thumbColor={blockPrints ? '#FFFFFF' : '#6B7280'}
            />
          </View>
        </View>

        {/* // DEAD MAN'S SWITCH */}
        <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
          {"// DEAD MAN'S SWITCH"}
        </Text>

        <TouchableOpacity
          style={styles.dangerCard}
          onPress={() => {
            if (!isUltra) return requireUltra('PIN de Emergência');
            setKamikazeModalVisible(true);
          }}
          activeOpacity={0.8}
        >
          <Ionicons name="skull" size={24} color="#6B7280" style={{ marginRight: 14 }} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.optionText, { color: theme.text }]}>
              {kamikazePin ? 'PIN de Emergência Ativo' : 'Configurar PIN de Emergência'}
            </Text>
            <Text style={[styles.optionDesc, { color: theme.textSecondary }]}>
              {kamikazePin
                ? 'PIN letal configurado. Toque para alterar.'
                : 'Apaga o cofre real se você for forçado a abri-lo.'}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.dangerCard, { marginTop: 12 }]}
          onPress={handleAutoDestructMenu}
          activeOpacity={0.8}
        >
          <Ionicons name="timer-outline" size={24} color="#6B7280" style={{ marginRight: 14 }} />
          <View style={{ flex: 1 }}>
            <View style={styles.titleRow}>
              <Text style={[styles.optionText, { color: theme.text }]}>
                Tempo de Autodestruição
              </Text>
              <View style={styles.ultraBadge}>
                <Text style={styles.ultraText}>ULTRA</Text>
              </View>
            </View>
            <Text style={[styles.optionDesc, { color: theme.textSecondary }]}>
              {autoDestructDays
                ? `Ativo: apagar após ${autoDestructDays} dias de inatividade.`
                : 'Apaga o cofre em caso de inatividade.'}
            </Text>
          </View>
        </TouchableOpacity>

        {/* // RELATÓRIOS E EVIDÊNCIAS */}
        <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
          {'// RELATÓRIOS E EVIDÊNCIAS'}
        </Text>

        <TouchableOpacity
          style={[styles.reportCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
          onPress={() => setShowAlertsModal(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="eye" size={24} color="#FF0033" style={{ marginRight: 14 }} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.optionText, { color: theme.text }]}>
              Visualizar todos os intrusos
            </Text>
            <Text style={[styles.optionDesc, { color: theme.textSecondary }]}>
              {alerts.length} registros de invasores detectados.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={theme.textSecondary} />
        </TouchableOpacity>
      </ScrollView>

      {/* Modal Lista de Intrusos */}
      <Modal visible={showAlertsModal} animationType="slide" transparent={false}>
        <View
          style={[
            styles.container,
            {
              backgroundColor: theme.background,
              paddingTop: Math.max(insets.top, 16) + 8,
            },
          ]}
        >
          <View style={[styles.modalTopBar, { borderBottomColor: theme.border }]}>
            <Text style={[styles.modalBarTitle, { color: theme.text }]}>
              REGISTROS DE INTRUSOS ({alerts.length})
            </Text>
            <TouchableOpacity onPress={() => setShowAlertsModal(false)} style={{ padding: 6 }}>
              <Ionicons name="close" size={26} color={theme.text} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: insets.bottom + 30 }}>
            {alerts.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons name="shield-checkmark-outline" size={56} color="#FF0033" />
                <Text style={[styles.emptyTitle, { color: theme.text }]}>
                  Nenhum intruso detectado
                </Text>
                <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                  Quando alguém errar o PIN do seu cofre, as fotos, vídeos e áudios aparecerão aqui.
                </Text>
              </View>
            ) : (
              alerts.map((item) => {
                const isVideo = item.type === 'video';
                const isAudio =
                  item.uri && /\.(m4a|caf|wav|3gp)$/i.test(item.uri);
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.alertItem,
                      { backgroundColor: theme.surface, borderColor: theme.border },
                    ]}
                    onPress={() => setSelectedAlert(item)}
                    onLongPress={() => {
                      Alert.alert('Apagar Registro', 'Deseja remover esta evidência?', [
                        { text: 'Cancelar', style: 'cancel' },
                        {
                          text: 'Apagar',
                          style: 'destructive',
                          onPress: () => handleDeleteAlert(item.id),
                        },
                      ]);
                    }}
                  >
                    <View style={styles.thumbBox}>
                      {isVideo ? (
                        <Ionicons name="videocam" size={22} color="#FF0033" />
                      ) : isAudio ? (
                        <Ionicons name="mic" size={22} color="#FF0033" />
                      ) : item.uri ? (
                        <Image source={{ uri: item.uri }} style={{ width: '100%', height: '100%' }} />
                      ) : (
                        <Ionicons name="person" size={22} color="#9CA3AF" />
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.optionText, { color: theme.text }]}>
                        Intruso Bloqueado
                      </Text>
                      <Text style={[styles.optionDesc, { color: theme.textSecondary }]}>
                        {formatDate(item.timestamp)}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>

          {/* Visualizador de Mídia de Intruso */}
          {selectedAlert && (
            <View style={styles.viewerOverlay}>
              <TouchableOpacity
                style={[styles.viewerClose, { top: Math.max(insets.top, 16) + 12 }]}
                onPress={() => setSelectedAlert(null)}
              >
                <Ionicons name="close" size={30} color="#FFFFFF" />
              </TouchableOpacity>

              <View style={{ width: '100%', height: '75%', justifyContent: 'center', alignItems: 'center' }}>
                {selectedAlert.type === 'video' ||
                (selectedAlert.uri && /\.(m4a|caf|wav|3gp)$/i.test(selectedAlert.uri)) ? (
                  <Video
                    source={{ uri: selectedAlert.uri }}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode={ResizeMode.CONTAIN}
                    useNativeControls
                    shouldPlay
                  />
                ) : selectedAlert.uri ? (
                  <Image
                    source={{ uri: selectedAlert.uri }}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode="contain"
                  />
                ) : (
                  <Text style={{ color: '#FFFFFF' }}>Mídia indisponível</Text>
                )}
              </View>
            </View>
          )}
        </View>
      </Modal>

      {/* Modal PIN de Emergência */}
      <Modal visible={kamikazeModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: theme.surface, borderColor: '#FF0033' },
            ]}
          >
            <Ionicons name="skull" size={36} color="#FF0033" style={{ alignSelf: 'center', marginBottom: 10 }} />
            <Text style={[styles.modalCardTitle, { color: theme.text }]}>
              PIN DE EMERGÊNCIA
            </Text>
            <Text style={[styles.modalCardDesc, { color: theme.textSecondary }]}>
              Digite um código de 4 dígitos. Se inserido na tela de bloqueio, apagará o cofre real e abrirá o cofre falso.
            </Text>
            <TextInput
              style={[
                styles.modalInput,
                { backgroundColor: theme.background, color: theme.text, borderColor: theme.border },
              ]}
              placeholder="0000"
              placeholderTextColor="#6B7280"
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
              value={newKamikazePin}
              onChangeText={setNewKamikazePin}
            />
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => {
                  setKamikazeModalVisible(false);
                  setNewKamikazePin('');
                }}
              >
                <Text style={{ color: '#FFFFFF', fontFamily: 'Inter_600SemiBold' }}>CANCELAR</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleSetKamikazePin}>
                <Text style={{ color: '#FFFFFF', fontFamily: 'SpaceGrotesk_700Bold' }}>SALVAR</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  dashboardHeader: {
    paddingTop: 32,
    paddingBottom: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 23,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 13.5,
    fontFamily: 'Inter_400Regular',
    marginTop: 4,
  },
  sectionHeader: {
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.5,
    marginHorizontal: 18,
    marginTop: 22,
    marginBottom: 10,
  },
  sectionCard: {
    marginHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  optionLeft: {
    flex: 1,
    paddingRight: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  optionDesc: {
    fontSize: 12.5,
    fontFamily: 'Inter_400Regular',
    marginTop: 4,
    lineHeight: 18,
  },
  proBadge: {
    backgroundColor: '#FF0033',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  proText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  ultraBadge: {
    backgroundColor: '#00F5A0',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  ultraText: {
    color: '#000000',
    fontSize: 9.5,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  divider: {
    height: 1,
    opacity: 0.35,
  },
  dangerCard: {
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#991B1B',
    backgroundColor: 'rgba(255, 0, 51, 0.04)',
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
  },
  reportCard: {
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  modalBarTitle: {
    fontSize: 15,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.2,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 17,
    fontFamily: 'SpaceGrotesk_700Bold',
    marginTop: 14,
  },
  emptySub: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  alertItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
    gap: 12,
  },
  thumbBox: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#111111',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  viewerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  viewerClose: {
    position: 'absolute',
    right: 20,
    padding: 10,
    zIndex: 101,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    padding: 22,
  },
  modalCard: {
    borderRadius: 18,
    borderWidth: 1.2,
    padding: 22,
  },
  modalCardTitle: {
    fontSize: 17,
    fontFamily: 'SpaceGrotesk_700Bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  modalCardDesc: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 18,
  },
  modalInput: {
    height: 52,
    borderWidth: 1,
    borderRadius: 10,
    textAlign: 'center',
    fontSize: 20,
    letterSpacing: 10,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  modalCancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    backgroundColor: '#374151',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveBtn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    backgroundColor: '#FF0033',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
