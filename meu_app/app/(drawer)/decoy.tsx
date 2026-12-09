import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  Alert,
  ScrollView,
  Modal,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';
import { useAppContext } from '@/src/contexts/AppContext';
import { syncSettingsToCloud } from '@/src/services/FirebaseDB';
import { getAlbums, createAlbum, deleteAlbum } from '@/src/services/VaultService';

export default function DecoyDrawerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activePalette: theme, userPlan } = useAppContext();

  const isProOrUltra = userPlan === 'PRO' || userPlan === 'ULTRA' || userPlan === 'TRIAL';
  const isUltra = userPlan === 'ULTRA';

  const [fakePin, setFakePin] = useState('');
  const [fakePinVisible, setFakePinVisible] = useState(true);
  const [kamikazePin, setKamikazePin] = useState('');
  const [kamikazePinVisible, setKamikazePinVisible] = useState(true);

  const [decoyAlbums, setDecoyAlbums] = useState<any[]>([]);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const loadDecoyAlbums = async () => {
    try {
      const fetched = await getAlbums(true);
      setDecoyAlbums(fetched);
    } catch {}
  };

  useEffect(() => {
    SecureStore.getItemAsync('fake_pin').then((pin) => {
      if (pin) setFakePin(pin);
    });
    SecureStore.getItemAsync('kamikaze_pin').then((pin) => {
      if (pin) setKamikazePin(pin);
    });
    loadDecoyAlbums();
  }, []);

  const handleSaveFakePin = async () => {
    if (!isProOrUltra) {
      Alert.alert(
        'Recurso PRO',
        'O Cofre Falso (PIN Alternativo) faz parte dos planos PRO e ULTRA.',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'VER PLANOS', onPress: () => router.push('/paywall') },
        ]
      );
      return;
    }
    if (fakePin.length !== 4) {
      Alert.alert('Erro', 'A Senha Falsa deve ter exatamente 4 dígitos numéricos.');
      return;
    }
    const userPin = await SecureStore.getItemAsync('user_pin');
    const kamikazePinStr = await SecureStore.getItemAsync('kamikaze_pin');

    if (fakePin === userPin) {
      Alert.alert('Erro', 'O PIN Falso não pode ser igual ao PIN Real.');
      return;
    }
    if (kamikazePinStr && fakePin === kamikazePinStr) {
      Alert.alert('Erro', 'O PIN Falso não pode ser igual ao PIN de Emergência.');
      return;
    }

    await SecureStore.setItemAsync('fake_pin', fakePin);
    syncSettingsToCloud().catch(() => {});
    Alert.alert(
      'PIN Alternativo Salvo',
      'Ao digitar este PIN na tela de bloqueio, o app abrirá silenciosamente o cofre isca.'
    );
  };

  const handleSaveKamikazePin = async () => {
    if (!isUltra) {
      Alert.alert(
        'Recurso ULTRA',
        'O PIN de Emergência (Kamikaze) é exclusivo do Plano ULTRA.',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'VER PLANO ULTRA', onPress: () => router.push('/paywall?tier=ultra') },
        ]
      );
      return;
    }
    if (kamikazePin.length !== 4) {
      Alert.alert('Erro', 'O PIN de Emergência deve ter exatamente 4 dígitos numéricos.');
      return;
    }
    const userPin = await SecureStore.getItemAsync('user_pin');
    const fakePinStr = await SecureStore.getItemAsync('fake_pin');

    if (kamikazePin === userPin || (fakePinStr && kamikazePin === fakePinStr)) {
      Alert.alert('Erro', 'O PIN de Emergência deve ser diferente do PIN Real e do PIN Falso.');
      return;
    }

    await SecureStore.setItemAsync('kamikaze_pin', kamikazePin);
    syncSettingsToCloud().catch(() => {});
    Alert.alert(
      'PIN de Emergência Ativado',
      'Ao digitar este PIN na tela de bloqueio, todo o cofre real será destruído silenciosamente e o cofre isca será exibido.'
    );
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) {
      Alert.alert('Erro', 'Digite um nome para a pasta.');
      return;
    }
    await createAlbum(newFolderName.trim(), true);
    setNewFolderName('');
    setCreateModalVisible(false);
    loadDecoyAlbums();
  };

  const handleDeleteFolder = (name: string) => {
    Alert.alert('Excluir Pasta Isca', `Deseja apagar a pasta "${name}" do cofre falso?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          await deleteAlbum(name, true);
          loadDecoyAlbums();
        },
      },
    ]);
  };

  const displayAlbumName = (name: string) => (name === 'Main' ? 'Principal' : name);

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
      {/* 01. CONFIGURAÇÃO DO PIN FALSO */}
      <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
        {'// 01. CONFIGURAÇÃO DO PIN FALSO'}
      </Text>
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.cardDesc, { color: theme.textSecondary }]}>
          Defina a senha de 4 dígitos para abrir o cofre falso em caso de coação.
        </Text>

        <View style={styles.inputRow}>
          <TextInput
            style={[
              styles.pinInput,
              { backgroundColor: theme.background, color: theme.text, borderColor: theme.border },
            ]}
            placeholder="0 0 0 0"
            placeholderTextColor="#6B7280"
            keyboardType="numeric"
            maxLength={4}
            secureTextEntry={!fakePinVisible}
            value={fakePin}
            onChangeText={setFakePin}
          />
          <TouchableOpacity
            onPress={() => setFakePinVisible((v) => !v)}
            style={styles.eyeBtn}
          >
            <Ionicons
              name={fakePinVisible ? 'eye-outline' : 'eye-off-outline'}
              size={24}
              color={theme.textSecondary}
            />
          </TouchableOpacity>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.pinkOutlineBtn,
            pressed && { opacity: 0.8 },
          ]}
          onPress={handleSaveFakePin}
        >
          <Text style={styles.pinkOutlineBtnText}>SALVAR PIN ALTERNATIVO</Text>
        </Pressable>
      </View>

      {/* 02. EXPLORADOR DE ARQUIVOS ISCA */}
      <Text style={[styles.sectionHeader, { color: theme.textSecondary, marginTop: 26 }]}>
        {'// 02. EXPLORADOR DE ARQUIVOS ISCA'}
      </Text>
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.cardDesc, { color: theme.textSecondary }]}>
          Estas são as pastas que aparecerão ao digitar o PIN Falso.
        </Text>

        {decoyAlbums.map((album) => (
          <TouchableOpacity
            key={album.id || album.name}
            style={[styles.folderRow, { borderColor: theme.border }]}
            onPress={() =>
              router.push({
                pathname: '/album/[id]',
                params: { id: album.name, decoy: 'true' },
              })
            }
            activeOpacity={0.75}
          >
            <View style={[styles.folderIconBox, { backgroundColor: theme.surfaceHighlight }]}>
              <Ionicons name="folder" size={20} color={theme.text} />
            </View>
            <Text style={[styles.folderName, { color: theme.text }]}>
              {displayAlbumName(album.name)}
            </Text>
            <TouchableOpacity
              onPress={() => handleDeleteFolder(album.name)}
              style={{ padding: 6 }}
            >
              <Ionicons name="trash-outline" size={20} color="#FF0033" />
            </TouchableOpacity>
          </TouchableOpacity>
        ))}

        <Pressable
          style={({ pressed }) => [
            styles.mintOutlineBtn,
            pressed && { opacity: 0.8 },
          ]}
          onPress={() => setCreateModalVisible(true)}
        >
          <Ionicons name="add-circle-outline" size={18} color="#10B981" />
          <Text style={styles.mintOutlineBtnText}>CRIAR PASTA VAZIA</Text>
        </Pressable>
      </View>

      {/* 03. PIN DE EMERGÊNCIA [ULTRA] */}
      <Text style={[styles.sectionHeader, { color: theme.textSecondary, marginTop: 26 }]}>
        {'// 03. PIN DE EMERGÊNCIA [ULTRA]'}
      </Text>
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.surface,
            borderColor: 'rgba(255, 0, 51, 0.45)',
            borderWidth: 1.2,
          },
        ]}
      >
        <View style={styles.emergencyTopRow}>
          <Text style={[styles.cardDesc, { color: theme.textSecondary, flex: 1, marginBottom: 0 }]}>
            PIN fatal de ameaça. Ele abrirá as pastas de isca, porém apagará permanentemente todo o cofre original de forma silenciosa.
          </Text>
          <View style={styles.ultraPill}>
            <Text style={styles.ultraPillText}>ULTRA</Text>
          </View>
        </View>

        <View style={[styles.inputRow, { marginTop: 16 }]}>
          <TextInput
            style={[
              styles.pinInput,
              {
                backgroundColor: theme.background,
                color: theme.text,
                borderColor: 'rgba(255, 0, 51, 0.35)',
              },
            ]}
            placeholder="0 0 0 0"
            placeholderTextColor="#6B7280"
            keyboardType="numeric"
            maxLength={4}
            secureTextEntry={!kamikazePinVisible}
            value={kamikazePin}
            onChangeText={setKamikazePin}
          />
          <TouchableOpacity
            onPress={() => setKamikazePinVisible((v) => !v)}
            style={styles.eyeBtn}
          >
            <Ionicons
              name={kamikazePinVisible ? 'eye-outline' : 'eye-off-outline'}
              size={24}
              color={theme.textSecondary}
            />
          </TouchableOpacity>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.pinkOutlineBtn,
            pressed && { opacity: 0.8 },
          ]}
          onPress={handleSaveKamikazePin}
        >
          <Ionicons name="skull-outline" size={18} color="#FF0033" />
          <Text style={styles.pinkOutlineBtnText}>SALVAR PIN DE EMERGÊNCIA</Text>
        </Pressable>
      </View>

      {/* Modal Criar Pasta Isca */}
      <Modal visible={createModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: theme.text }]}>Nova Pasta Isca</Text>
            <TextInput
              style={[
                styles.modalInput,
                { backgroundColor: theme.background, color: theme.text, borderColor: theme.border },
              ]}
              placeholder="Ex: Família, Trabalho..."
              placeholderTextColor="#6B7280"
              value={newFolderName}
              onChangeText={setNewFolderName}
              autoFocus
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => {
                  setCreateModalVisible(false);
                  setNewFolderName('');
                }}
                style={styles.modalCancelBtn}
              >
                <Text style={{ color: theme.textSecondary, fontFamily: 'Inter_600SemiBold' }}>
                  Cancelar
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleCreateFolder} style={styles.modalSaveBtn}>
                <Text style={{ color: '#FFFFFF', fontFamily: 'SpaceGrotesk_700Bold' }}>Criar</Text>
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
  sectionHeader: {
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.4,
    marginBottom: 10,
    marginLeft: 2,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
  },
  cardDesc: {
    fontSize: 13.5,
    fontFamily: 'Inter_400Regular',
    lineHeight: 20,
    marginBottom: 16,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  pinInput: {
    flex: 1,
    height: 58,
    borderRadius: 12,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 22,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 12,
  },
  eyeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  pinkOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: '#FF0033',
    backgroundColor: 'rgba(255, 0, 51, 0.09)',
  },
  pinkOutlineBtnText: {
    color: '#FF0033',
    fontSize: 13.5,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.2,
  },
  folderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    marginBottom: 10,
    gap: 12,
  },
  folderIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  folderName: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  mintOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 50,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    marginTop: 6,
  },
  mintOutlineBtnText: {
    color: '#10B981',
    fontSize: 13,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.2,
  },
  emergencyTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ultraPill: {
    backgroundColor: '#00A8FF',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  ultraPillText: {
    color: '#000000',
    fontSize: 9.5,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 0.6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 22,
  },
  modalTitle: {
    fontSize: 17,
    fontFamily: 'SpaceGrotesk_700Bold',
    marginBottom: 14,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
    marginBottom: 18,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  modalCancelBtn: {
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  modalSaveBtn: {
    backgroundColor: '#FF0033',
    paddingVertical: 11,
    paddingHorizontal: 22,
    borderRadius: 10,
  },
});
