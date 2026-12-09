import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppContext } from '@/src/contexts/AppContext';
import { syncSettingsToCloud } from '@/src/services/FirebaseDB';

export default function EmergencyScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activePalette: theme, userPlan } = useAppContext();

  const isUltra = userPlan === 'ULTRA';

  const [autoDestructDays, setAutoDestructDays] = useState<string | null>(null);
  const [kamikazePin, setKamikazePin] = useState('');

  useEffect(() => {
    SecureStore.getItemAsync('auto_destruct_days').then((d) => {
      if (d) setAutoDestructDays(d);
    });
    SecureStore.getItemAsync('kamikaze_pin').then((p) => {
      if (p) setKamikazePin(p);
    });
  }, []);

  const handleSelectDays = async (days: string | null) => {
    setAutoDestructDays(days);
    if (days) {
      await SecureStore.setItemAsync('auto_destruct_days', days);
    } else {
      await SecureStore.deleteItemAsync('auto_destruct_days');
    }
    syncSettingsToCloud().catch(() => {});
    Alert.alert(
      'Dead Man Switch Atualizado',
      days
        ? `Autodestruição configurada para ${days} dias de inatividade.`
        : 'Autodestruição por inatividade desativada.'
    );
  };

  const handleSaveKamikaze = async () => {
    if (kamikazePin.length !== 4) {
      Alert.alert('Erro', 'O PIN Kamikaze deve ter exatamente 4 dígitos.');
      return;
    }
    const userPin = await SecureStore.getItemAsync('user_pin');
    const fakePin = await SecureStore.getItemAsync('fake_pin');
    if (kamikazePin === userPin || (fakePin && kamikazePin === fakePin)) {
      Alert.alert('PIN Inválido', 'O PIN Kamikaze deve ser diferente do PIN Principal e do PIN Falso.');
      return;
    }
    await SecureStore.setItemAsync('kamikaze_pin', kamikazePin);
    syncSettingsToCloud().catch(() => {});
    Alert.alert(
      'PIN Kamikaze Salvo',
      'Ao digitar este PIN na tela de bloqueio, todos os arquivos reais serão apagados silenciosamente e o cofre isca será aberto.'
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top, 16) + 8,
            borderBottomColor: theme.border,
          },
        ]}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={24} color="#FF0033" />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          Emergência (Dead Man Switch)
        </Text>
      </View>

      {!isUltra ? (
        <View style={styles.lockedWrapper}>
          <View
            style={[
              styles.lockedCard,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <Ionicons name="warning" size={44} color="#FF1E4D" style={{ marginBottom: 14 }} />
            <Text style={[styles.lockedTitle, { color: theme.text }]}>Recurso ULTRA</Text>
            <Text style={[styles.lockedDesc, { color: theme.textSecondary }]}>
              O Protocolo de Emergência permite configurar a Autodestruição por Inatividade (Dead Man Switch) e o PIN Kamikaze que destrói os dados sob ameaça.
            </Text>

            <TouchableOpacity
              style={styles.upgradeBtn}
              onPress={() => router.push('/paywall?tier=ultra')}
              activeOpacity={0.85}
            >
              <Text style={styles.upgradeBtnText}>Fazer Upgrade para ULTRA</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{
            padding: 20,
            paddingBottom: Math.max(insets.bottom, 24) + 30,
          }}
        >
          <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
            {'// 01. AUTODESTRUIÇÃO POR INATIVIDADE'}
          </Text>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.cardDesc, { color: theme.textSecondary }]}>
              Se você não abrir o StashFlix dentro do prazo escolhido, o cofre real será destruído automaticamente.
            </Text>
            <View style={styles.daysGrid}>
              {[
                { label: 'Desativado', value: null },
                { label: '7 Dias', value: '7' },
                { label: '14 Dias', value: '14' },
                { label: '30 Dias', value: '30' },
              ].map((opt) => {
                const active = autoDestructDays === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.label}
                    style={[
                      styles.dayChip,
                      {
                        borderColor: active ? '#FF0033' : theme.border,
                        backgroundColor: active ? 'rgba(255, 0, 51, 0.14)' : theme.background,
                      },
                    ]}
                    onPress={() => handleSelectDays(opt.value)}
                  >
                    <Text
                      style={{
                        color: active ? '#FF0033' : theme.text,
                        fontFamily: 'SpaceGrotesk_700Bold',
                        fontSize: 13,
                      }}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <Text style={[styles.sectionLabel, { color: theme.textSecondary, marginTop: 24 }]}>
            {'// 02. PIN KAMIKAZE DE COAÇÃO'}
          </Text>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: '#FF0033' }]}>
            <Text style={[styles.cardDesc, { color: theme.textSecondary }]}>
              Digite um PIN de 4 dígitos para apagar permanentemente o cofre real e abrir o cofre falso sob ameaça.
            </Text>
            <TextInput
              style={[
                styles.pinInput,
                {
                  backgroundColor: theme.background,
                  color: theme.text,
                  borderColor: theme.border,
                },
              ]}
              placeholder="0 0 0 0"
              placeholderTextColor="#6B7280"
              keyboardType="numeric"
              maxLength={4}
              value={kamikazePin}
              onChangeText={setKamikazePin}
            />
            <TouchableOpacity style={styles.kamikazeBtn} onPress={handleSaveKamikaze}>
              <Ionicons name="skull-outline" size={18} color="#FF0033" />
              <Text style={styles.kamikazeBtnText}>SALVAR PIN DE EMERGÊNCIA</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 14,
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  lockedWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  lockedCard: {
    width: '100%',
    borderRadius: 22,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  lockedTitle: {
    fontSize: 21,
    fontFamily: 'SpaceGrotesk_700Bold',
    marginBottom: 12,
  },
  lockedDesc: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 24,
  },
  upgradeBtn: {
    width: '100%',
    backgroundColor: '#00F5A0',
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
  },
  upgradeBtnText: {
    color: '#000000',
    fontSize: 14.5,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  sectionLabel: {
    fontSize: 11.5,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
  },
  cardDesc: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    lineHeight: 19,
    marginBottom: 16,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  dayChip: {
    width: '47.5%',
    paddingVertical: 13,
    borderRadius: 10,
    borderWidth: 1.2,
    alignItems: 'center',
  },
  pinInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 14,
    fontSize: 22,
    textAlign: 'center',
    letterSpacing: 12,
    fontFamily: 'SpaceGrotesk_700Bold',
    marginBottom: 14,
  },
  kamikazeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: '#FF0033',
    backgroundColor: 'rgba(255, 0, 51, 0.1)',
  },
  kamikazeBtnText: {
    color: '#FF0033',
    fontSize: 13,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1,
  },
});
