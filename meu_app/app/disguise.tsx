import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  Alert,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';
import { useAppContext } from '@/src/contexts/AppContext';
import { syncSettingsToCloud } from '@/src/services/FirebaseDB';

export default function DisguiseScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activePalette: theme, disguiseMode, setDisguiseMode, userPlan } = useAppContext();

  const isUltra = userPlan === 'ULTRA';
  const [keyword, setKeyword] = useState('Batman');

  useEffect(() => {
    SecureStore.getItemAsync('disguise_keyword').then((kw) => {
      if (kw) setKeyword(kw);
    });
  }, []);

  const handleSelectMode = (mode: 'none' | 'calculator' | 'crash' | 'browser', label: string) => {
    if (mode !== 'none' && !isUltra) {
      Alert.alert(
        'Recurso Exclusivo ULTRA',
        `${label} faz parte do Plano ULTRA.`,
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'VER PLANO ULTRA', onPress: () => router.push('/paywall?tier=ultra') },
        ]
      );
      return;
    }
    setDisguiseMode(mode);
  };

  const handleSaveKeyword = async () => {
    if (!keyword.trim()) {
      Alert.alert('Erro', 'A palavra-chave não pode ser vazia.');
      return;
    }
    await SecureStore.setItemAsync('disguise_keyword', keyword.trim());
    syncSettingsToCloud().catch(() => {});
    Alert.alert(
      'Palavra-Chave Salva',
      `Digite "${keyword.trim()}" no buscador do disfarce de navegador para revelar o teclado secreto.`
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) + 8 }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={24} color="#FF0033" />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.text }]}>CAMUFLAGEM & DISFARCE</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 18,
          paddingTop: 10,
          paddingBottom: Math.max(insets.bottom, 24) + 30,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Banner Card -> Camuflagem de Ícone & Nome [ULTRA] */}
        <TouchableOpacity
          style={[
            styles.iconCamoCard,
            { backgroundColor: theme.surface, borderColor: '#FF0033' },
          ]}
          onPress={() => router.push('/(drawer)/icon-camouflage')}
          activeOpacity={0.8}
        >
          <View style={styles.iconCamoTile}>
            <Ionicons name="apps" size={24} color="#FF0033" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.iconCamoTitle, { color: theme.text }]}>
              Camuflagem de Ícone & Nome [ULTRA]
            </Text>
            <Text style={[styles.iconCamoDesc, { color: theme.textSecondary }]}>
              Escolha outros ícones e nomes na tela inicial: Calculadora, Navegador, Clima, Google, Safari
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#FF0033" />
        </TouchableOpacity>

        {/* MODO DE FACHADA */}
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          MODO DE FACHADA (LOCK SCREEN)
        </Text>

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          {/* Padrão */}
          <Pressable
            style={[
              styles.optionRow,
              disguiseMode === 'none' && { backgroundColor: theme.surfaceHighlight },
            ]}
            onPress={() => handleSelectMode('none', 'Padrão')}
          >
            <Text style={[styles.optionText, { color: theme.text }]}>
              Padrão (Cofre Cyberpunk)
            </Text>
          </Pressable>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          {/* Calculadora Falsa */}
          <Pressable
            style={[
              styles.optionRow,
              disguiseMode === 'calculator' && { backgroundColor: 'rgba(255, 0, 51, 0.1)' },
            ]}
            onPress={() => handleSelectMode('calculator', 'Calculadora Falsa')}
          >
            <Text style={[styles.optionText, { color: theme.text }]}>Calculadora Falsa</Text>
            <View style={styles.ultraBadge}>
              <Text style={styles.ultraBadgeText}>ULTRA</Text>
            </View>
          </Pressable>

          {/* Crash */}
          <Pressable
            style={[
              styles.optionCardInner,
              {
                borderColor: disguiseMode === 'crash' ? '#FF0033' : theme.border,
                backgroundColor:
                  disguiseMode === 'crash' ? 'rgba(255, 0, 51, 0.1)' : 'transparent',
              },
            ]}
            onPress={() => handleSelectMode('crash', 'Falsa Falha no Sistema (Crash)')}
          >
            <Text style={[styles.optionText, { color: theme.text }]}>
              Falsa Falha no Sistema (Crash)
            </Text>
            <View style={styles.ultraBadge}>
              <Text style={styles.ultraBadgeText}>ULTRA</Text>
            </View>
          </Pressable>

          {/* Navegador */}
          <Pressable
            style={[
              styles.optionCardInner,
              {
                borderColor: disguiseMode === 'browser' ? '#FF0033' : theme.border,
                backgroundColor:
                  disguiseMode === 'browser' ? 'rgba(255, 0, 51, 0.1)' : 'transparent',
                marginBottom: 8,
              },
            ]}
            onPress={() => handleSelectMode('browser', 'Disfarce de Navegador Web')}
          >
            <Text style={[styles.optionText, { color: theme.text }]}>
              Disfarce de Navegador Web
            </Text>
            <View style={styles.ultraBadge}>
              <Text style={styles.ultraBadgeText}>ULTRA</Text>
            </View>
          </Pressable>
        </View>

        {disguiseMode === 'browser' && (
          <>
            <Text style={[styles.sectionTitle, { color: theme.textSecondary, marginTop: 26 }]}>
              PALAVRA-CHAVE SECRETA (NAVEGADOR)
            </Text>
            <View
              style={[
                styles.keywordCard,
                { backgroundColor: theme.surface, borderColor: '#FF0033' },
              ]}
            >
              <Text style={[styles.keywordDesc, { color: theme.textSecondary }]}>
                Pesquise por esta palavra no buscador fictício para revelar o teclado de desbloqueio:
              </Text>
              <TextInput
                style={[
                  styles.keywordInput,
                  {
                    backgroundColor: theme.background,
                    color: theme.text,
                    borderColor: theme.border,
                  },
                ]}
                placeholder="Ex: Batman"
                placeholderTextColor="#6B7280"
                value={keyword}
                onChangeText={setKeyword}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveKeyword}>
                <Text style={styles.saveBtnText}>SALVAR PALAVRA-CHAVE</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  backBtn: { padding: 4 },
  title: {
    fontSize: 16,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.8,
  },
  iconCamoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1.2,
    marginBottom: 26,
  },
  iconCamoTile: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 0, 51, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCamoTitle: {
    fontSize: 14.5,
    fontFamily: 'SpaceGrotesk_700Bold',
    marginBottom: 4,
  },
  iconCamoDesc: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    lineHeight: 17,
  },
  sectionTitle: {
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.2,
    marginBottom: 12,
    marginLeft: 4,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 20,
  },
  optionCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 18,
    marginHorizontal: 6,
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  optionText: {
    fontSize: 15.5,
    fontFamily: 'Inter_600SemiBold',
    flex: 1,
    paddingRight: 10,
  },
  divider: {
    height: 1,
    opacity: 0.4,
  },
  ultraBadge: {
    backgroundColor: '#FF0033',
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  ultraBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 0.6,
  },
  keywordCard: {
    borderRadius: 16,
    borderWidth: 1.2,
    padding: 18,
  },
  keywordDesc: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    lineHeight: 19,
    marginBottom: 14,
  },
  keywordInput: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    textAlign: 'center',
    fontFamily: 'SpaceGrotesk_700Bold',
    marginBottom: 14,
  },
  saveBtn: {
    backgroundColor: '#FF0033',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1,
  },
});
