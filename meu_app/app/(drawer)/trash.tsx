import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { getTrashFiles, restoreFromTrash, emptyTrash } from '@/src/services/VaultService';
import { useAppContext } from '@/src/contexts/AppContext';
import { Ionicons } from '@expo/vector-icons';

export default function TrashScreen() {
  const { activePalette: theme, isFakeVault } = useAppContext();
  const [trashFiles, setTrashFiles] = useState<any[]>([]);

  const loadTrash = async () => {
    const files = await getTrashFiles(isFakeVault);
    setTrashFiles(files);
  };

  useFocusEffect(
    useCallback(() => {
      loadTrash();
    }, [isFakeVault])
  );

  const handleRestore = async (uri: string) => {
    const success = await restoreFromTrash(uri, isFakeVault);
    if (success) {
      Alert.alert('Arquivo Restaurado', 'O arquivo foi restaurado para o álbum original.');
      loadTrash();
    } else {
      Alert.alert('Erro', 'Não foi possível restaurar o arquivo.');
    }
  };

  const handleEmptyTrash = () => {
    Alert.alert(
      'Esvaziar Lixeira',
      'Isso apagará permanentemente todos os arquivos locais da lixeira. Esta ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Esvaziar',
          style: 'destructive',
          onPress: async () => {
            await emptyTrash(isFakeVault);
            loadTrash();
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>LIXEIRA</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {trashFiles.length} {trashFiles.length === 1 ? 'item na lixeira' : 'itens na lixeira'}
        </Text>
      </View>

      <FlatList
        data={trashFiles}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={[styles.itemCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.fileInfo}>
              <Ionicons name="document-lock-outline" size={22} color={theme.tint} style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.fileName, { color: theme.text }]} numberOfLines={1}>
                  {item.displayName || item.name}
                </Text>
                <Text style={{ color: theme.textSecondary, fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 2 }}>
                  {(item.extension || 'arquivo').toUpperCase()}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={[styles.restoreBtn, { backgroundColor: theme.tint }]}
              onPress={() => handleRestore(item.uri)}
            >
              <Text style={styles.restoreText}>RESTAURAR</Text>
            </TouchableOpacity>
          </View>
        )}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          trashFiles.length > 0 ? (
            <View style={{ backgroundColor: '#1A0A0A', padding: 15, borderRadius: 10, marginBottom: 15, borderWidth: 1, borderColor: '#3A1010' }}>
              <Text style={{ color: '#FF4D6A', fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18 }}>
                Arquivos movidos para a lixeira local permanecem salvos no backup em nuvem até que sejam removidos manualmente na aba Nuvem.
              </Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="trash-outline" size={44} color={theme.textSecondary} style={{ marginBottom: 12, opacity: 0.6 }} />
            <Text style={{ color: theme.text, fontFamily: 'SpaceGrotesk_700Bold', fontSize: 15, marginBottom: 4 }}>
              Lixeira vazia
            </Text>
            <Text style={{ color: theme.textSecondary, fontFamily: 'Inter_400Regular', fontSize: 12, textAlign: 'center' }}>
              Nenhum arquivo excluído no momento.
            </Text>
          </View>
        }
      />

      {trashFiles.length > 0 && (
        <TouchableOpacity style={styles.emptyBtn} onPress={handleEmptyTrash}>
          <Text style={styles.emptyBtnText}>ESVAZIAR LIXEIRA</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 60 },
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  title: { fontSize: 24, fontFamily: 'SpaceGrotesk_700Bold', letterSpacing: 1 },
  subtitle: { fontSize: 14, fontFamily: 'Inter_400Regular', marginTop: 5 },
  list: { paddingHorizontal: 20, paddingBottom: 100 },
  itemCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 15, borderRadius: 12, marginVertical: 6, borderWidth: 1 },
  fileInfo: { flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 10 },
  fileName: { fontSize: 14, fontFamily: 'Inter_600SemiBold', flexShrink: 1 },
  restoreBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  restoreText: { color: '#000', fontFamily: 'SpaceGrotesk_700Bold', fontSize: 11, letterSpacing: 0.5 },
  emptyState: { alignItems: 'center', justifyContent: 'center', padding: 40, marginTop: 40 },
  emptyBtn: { margin: 20, backgroundColor: '#FF0033', padding: 18, borderRadius: 12, alignItems: 'center' },
  emptyBtnText: { color: '#FFF', fontFamily: 'SpaceGrotesk_700Bold', fontSize: 15, letterSpacing: 1 },
});
