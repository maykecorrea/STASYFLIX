import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  TextInput,
  Alert,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import {
  getAlbums,
  createAlbum,
  deleteAlbum,
  renameAlbum,
  importToAlbum,
  isAlbumPasswordProtected,
  setAlbumPassword,
  removeAlbumPassword,
} from '@/src/services/VaultService';
import { useAppContext } from '@/src/contexts/AppContext';

interface VaultAlbum {
  id: string;
  name: string;
  isLocked?: boolean;
  previewUri?: string | null;
  fileCount?: number;
}

export default function VaultScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activePalette: theme, isFakeVault } = useAppContext();

  const [albums, setAlbums] = useState<VaultAlbum[]>([]);
  const [importing, setImporting] = useState(false);

  // FAB Action Menu Modal
  const [fabMenuVisible, setFabMenuVisible] = useState(false);

  // Create Album Modal
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newAlbumName, setNewAlbumName] = useState('');

  // Rename Album Modal
  const [renameModalVisible, setRenameModalVisible] = useState(false);
  const [renameTarget, setRenameTarget] = useState('');
  const [renameText, setRenameText] = useState('');

  // Protect Album Password Modal (matches screenshot 14.46.07)
  const [pwdModalVisible, setPwdModalVisible] = useState(false);
  const [pwdTarget, setPwdTarget] = useState('');
  const [pwdValue, setPwdValue] = useState('');

  const displayAlbumName = (name: string) => (name === 'Main' ? 'Principal' : name);

  const loadAlbums = useCallback(async () => {
    try {
      const fetched: VaultAlbum[] = await getAlbums(isFakeVault);
      for (const album of fetched) {
        album.isLocked = await isAlbumPasswordProtected(album.name);
      }
      setAlbums(fetched);
    } catch (e) {
      console.warn('Erro ao carregar álbuns:', e);
    }
  }, [isFakeVault]);

  useFocusEffect(
    useCallback(() => {
      loadAlbums();
    }, [loadAlbums])
  );

  useEffect(() => {
    loadAlbums();
  }, [loadAlbums]);

  const handleOpenAlbum = (albumName: string) => {
    router.push({
      pathname: '/album/[id]',
      params: { id: albumName, decoy: isFakeVault ? 'true' : 'false' },
    });
  };

  const handleAlbumOptions = (album: VaultAlbum) => {
    const label = displayAlbumName(album.name);
    Alert.alert('Opções do Álbum', label, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: album.isLocked ? 'Remover Senha' : 'Proteger com Senha',
        onPress: async () => {
          if (album.isLocked) {
            await removeAlbumPassword(album.name);
            await loadAlbums();
            Alert.alert('Desprotegido', `A senha do álbum "${label}" foi removida.`);
          } else {
            setPwdTarget(album.name);
            setPwdValue('');
            setPwdModalVisible(true);
          }
        },
      },
      {
        text: 'Renomear',
        onPress: () => {
          if (album.name === 'Main') {
            Alert.alert('Aviso', 'O diretório Principal não pode ser renomeado.');
            return;
          }
          setRenameTarget(album.name);
          setRenameText(album.name);
          setRenameModalVisible(true);
        },
      },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          if (album.name === 'Main') {
            Alert.alert('Aviso', 'O diretório Principal não pode ser excluído.');
            return;
          }
          Alert.alert(
            'Excluir Álbum',
            `Deseja excluir "${label}" e todos os arquivos dentro dele?`,
            [
              { text: 'Cancelar', style: 'cancel' },
              {
                text: 'Excluir',
                style: 'destructive',
                onPress: async () => {
                  await deleteAlbum(album.name, isFakeVault);
                  loadAlbums();
                },
              },
            ]
          );
        },
      },
    ]);
  };

  const handleCreateAlbum = async () => {
    const trimmed = newAlbumName.trim();
    if (!trimmed) {
      Alert.alert('Erro', 'Digite um nome para o novo álbum.');
      return;
    }
    await createAlbum(trimmed, isFakeVault);
    setNewAlbumName('');
    setCreateModalVisible(false);
    await loadAlbums();
  };

  const handleSaveRename = async () => {
    const trimmed = renameText.trim();
    if (trimmed && trimmed !== renameTarget) {
      await renameAlbum(renameTarget, trimmed, isFakeVault);
      await loadAlbums();
    }
    setRenameModalVisible(false);
  };

  const handleSavePassword = async () => {
    if (pwdValue.trim().length < 4) {
      Alert.alert('Senha Curta', 'Digite uma senha com pelo menos 4 caracteres.');
      return;
    }
    await setAlbumPassword(pwdTarget, pwdValue.trim());
    setPwdModalVisible(false);
    setPwdValue('');
    await loadAlbums();
    Alert.alert('Álbum Protegido', `O diretório "${displayAlbumName(pwdTarget)}" foi protegido com senha.`);
  };

  const handleQuickImportMedia = async () => {
    setFabMenuVisible(false);
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permissão Necessária', 'Autorize o acesso à galeria para importar fotos e vídeos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsMultipleSelection: true,
        quality: 1,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setImporting(true);
        let importedCount = 0;
        for (const asset of result.assets) {
          await importToAlbum(asset.uri, 'Main', isFakeVault);
          importedCount++;
        }
        await loadAlbums();
        Alert.alert(
          'Importação Concluída',
          `${importedCount} ${importedCount === 1 ? 'arquivo criptografado' : 'arquivos criptografados'} no álbum Principal.`
        );
      }
    } catch {
      Alert.alert('Erro', 'Não foi possível importar as mídias selecionadas.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Title Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>
          {isFakeVault ? 'SISTEMA DE ARQUIVOS (ISCA)' : 'SISTEMA DE ARQUIVOS'}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Cofre seguro e explorador de mídias
        </Text>
      </View>

      {importing && (
        <View style={[styles.importingBar, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <ActivityIndicator size="small" color="#FF0033" />
          <Text style={[styles.importingText, { color: theme.text }]}>
            Criptografando e salvando no cofre...
          </Text>
        </View>
      )}

      {/* Clean Albums List */}
      <FlatList
        data={albums}
        keyExtractor={(item) => item.id || item.name}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: Math.max(insets.bottom, 24) + 100 },
        ]}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const count = item.fileCount ?? 0;
          const countText = `${count} ${count === 1 ? 'arquivo' : 'arquivos'}`;
          return (
            <Pressable
              style={({ pressed }) => [
                styles.albumCard,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                },
                pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] },
              ]}
              onPress={() => handleOpenAlbum(item.name)}
              onLongPress={() => handleAlbumOptions(item)}
            >
              <View style={[styles.folderTile, { backgroundColor: theme.surfaceHighlight }]}>
                <Ionicons
                  name={item.isLocked ? 'lock-closed' : 'folder'}
                  size={26}
                  color="#FF0033"
                />
              </View>

              <View style={styles.albumInfo}>
                <Text style={[styles.albumName, { color: theme.text }]} numberOfLines={1}>
                  {displayAlbumName(item.name)}
                </Text>
                <Text style={[styles.albumCount, { color: theme.textSecondary }]}>
                  {countText}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.moreBtn}
                onPress={() => handleAlbumOptions(item)}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Ionicons name="ellipsis-vertical" size={20} color={theme.textSecondary} />
              </TouchableOpacity>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="folder-open-outline" size={44} color={theme.textSecondary} />
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              Nenhum diretório seguro ainda. Toque em + para criar ou importar.
            </Text>
          </View>
        }
      />

      {/* Floating '+' Button — safely positioned ABOVE Android navigation bar */}
      <TouchableOpacity
        style={[
          styles.fab,
          {
            bottom: Math.max(insets.bottom, 20) + 24,
          },
        ]}
        onPress={() => setFabMenuVisible(true)}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={30} color="#FFFFFF" />
      </TouchableOpacity>

      {/* Bottom Action Sheet for '+' Button */}
      <Modal
        visible={fabMenuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFabMenuVisible(false)}
      >
        <Pressable style={styles.sheetOverlay} onPress={() => setFabMenuVisible(false)}>
          <Pressable
            style={[
              styles.sheetCard,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                paddingBottom: Math.max(insets.bottom, 16) + 18,
              },
            ]}
            onPress={() => {}}
          >
            <View style={styles.sheetHandle} />
            <Text style={[styles.sheetTitle, { color: theme.text }]}>ADICIONAR AO COFRE</Text>

            <TouchableOpacity
              style={[styles.sheetRow, { borderColor: theme.border }]}
              onPress={() => {
                setFabMenuVisible(false);
                setNewAlbumName('');
                setCreateModalVisible(true);
              }}
            >
              <View style={styles.sheetIconBox}>
                <Ionicons name="folder-open" size={22} color="#FF0033" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.sheetRowTitle, { color: theme.text }]}>Novo Álbum</Text>
                <Text style={[styles.sheetRowSub, { color: theme.textSecondary }]}>
                  Criar uma nova pasta criptografada
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.sheetRow, { borderColor: theme.border }]}
              onPress={handleQuickImportMedia}
            >
              <View style={styles.sheetIconBox}>
                <Ionicons name="images" size={22} color="#FF0033" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.sheetRowTitle, { color: theme.text }]}>
                  Importar Fotos e Vídeos
                </Text>
                <Text style={[styles.sheetRowSub, { color: theme.textSecondary }]}>
                  Guardar mídias da galeria no álbum Principal
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
            </TouchableOpacity>

            {!isFakeVault && (
              <TouchableOpacity
                style={[styles.sheetRow, { borderColor: theme.border }]}
                onPress={() => {
                  setFabMenuVisible(false);
                  router.push('/backup-cloud');
                }}
              >
                <View style={styles.sheetIconBox}>
                  <Ionicons name="cloud-done" size={22} color="#00B8D4" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.sheetRowTitle, { color: theme.text }]}>
                    Backup & Restaurar Nuvem
                  </Text>
                  <Text style={[styles.sheetRowSub, { color: theme.textSecondary }]}>
                    Sincronizar ou baixar arquivos de outro celular
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
              </TouchableOpacity>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Modal Criar Álbum */}
      <Modal
        visible={createModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: theme.text }]}>Novo Álbum</Text>
            <Text style={[styles.modalSubtitle, { color: theme.textSecondary }]}>
              Digite o nome do novo diretório seguro:
            </Text>
            <TextInput
              style={[
                styles.modalInput,
                { backgroundColor: theme.background, color: theme.text, borderColor: theme.border },
              ]}
              placeholder="Ex: Documentos, Viagem..."
              placeholderTextColor="#9CA3AF"
              value={newAlbumName}
              onChangeText={setNewAlbumName}
              autoFocus
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setCreateModalVisible(false)}
                style={styles.modalCancelBtn}
              >
                <Text style={[styles.modalCancelText, { color: theme.textSecondary }]}>
                  Cancelar
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleCreateAlbum} style={styles.modalSaveBtn}>
                <Text style={styles.modalSaveText}>Criar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Renomear Álbum */}
      <Modal
        visible={renameModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setRenameModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: theme.text }]}>Renomear Álbum</Text>
            <Text style={[styles.modalSubtitle, { color: theme.textSecondary }]}>
              Digite o novo nome para este diretório:
            </Text>
            <TextInput
              style={[
                styles.modalInput,
                { backgroundColor: theme.background, color: theme.text, borderColor: theme.border },
              ]}
              value={renameText}
              onChangeText={setRenameText}
              autoFocus
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setRenameModalVisible(false)}
                style={styles.modalCancelBtn}
              >
                <Text style={[styles.modalCancelText, { color: theme.textSecondary }]}>
                  Cancelar
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleSaveRename} style={styles.modalSaveBtn}>
                <Text style={styles.modalSaveText}>Salvar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Proteger Álbum (matches screenshot 14.46.07) */}
      <Modal
        visible={pwdModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPwdModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: theme.text }]}>Proteger Álbum</Text>
            <Text style={[styles.modalSubtitle, { color: theme.textSecondary }]}>
              Digite uma senha para este diretório:
            </Text>
            <TextInput
              style={[
                styles.modalInput,
                { backgroundColor: theme.background, color: theme.text, borderColor: theme.border },
              ]}
              placeholder="••••"
              placeholderTextColor="#9CA3AF"
              secureTextEntry
              value={pwdValue}
              onChangeText={setPwdValue}
              autoFocus
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setPwdModalVisible(false)}
                style={styles.modalCancelBtn}
              >
                <Text style={[styles.modalCancelText, { color: theme.textSecondary }]}>
                  Cancelar
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleSavePassword} style={styles.modalSaveBtn}>
                <Text style={styles.modalSaveText}>Salvar</Text>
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
  header: {
    paddingHorizontal: 22,
    paddingTop: 34,
    paddingBottom: 18,
  },
  title: {
    fontSize: 25,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 0.8,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    marginTop: 5,
  },
  importingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  importingText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  list: {
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  albumCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  folderTile: {
    width: 54,
    height: 54,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  albumInfo: {
    flex: 1,
  },
  albumName: {
    fontSize: 17,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  albumCount: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    marginTop: 3,
  },
  moreBtn: {
    padding: 8,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 24,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 21,
  },
  fab: {
    position: 'absolute',
    right: 22,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FF0033',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF0033',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 8,
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#6B7280',
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 13,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.5,
    marginBottom: 14,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 14,
  },
  sheetIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 0, 51, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetRowTitle: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  sheetRowSub: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: 'SpaceGrotesk_700Bold',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    marginBottom: 18,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    marginBottom: 22,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 14,
  },
  modalCancelBtn: {
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  modalCancelText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  modalSaveBtn: {
    backgroundColor: '#FF0033',
    paddingVertical: 13,
    paddingHorizontal: 26,
    borderRadius: 10,
  },
  modalSaveText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
});
