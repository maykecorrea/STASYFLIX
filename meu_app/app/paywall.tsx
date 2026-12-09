import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withTiming, Easing } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { PurchasesPackage } from 'react-native-purchases';
import { startTrial } from '@/src/services/ApiService';
import { useAppContext } from '@/src/contexts/AppContext';
import {
  getAvailablePackages,
  purchaseSubscriptionPackage,
  restoreUserPurchases,
} from '@/src/services/RevenueCatService';

const { width } = Dimensions.get('window');

function getPackagePeriodLabel(pkg: PurchasesPackage): string {
  switch (pkg.packageType) {
    case 'ANNUAL':
      return 'PLANO ANUAL';
    case 'MONTHLY':
      return 'PLANO MENSAL';
    case 'WEEKLY':
      return 'PLANO SEMANAL';
    case 'LIFETIME':
      return 'ACESSO VITALÍCIO';
    case 'SIX_MONTH':
      return 'SEMESTRAL';
    case 'THREE_MONTH':
      return 'TRIMESTRAL';
    default:
      return pkg.product.title || pkg.identifier.toUpperCase();
  }
}

export default function PaywallScreen() {
  const router = useRouter();
  const { activePalette: theme, setUserPlan } = useAppContext();

  const [loading, setLoading] = useState(false);
  const [fetchingPackages, setFetchingPackages] = useState(true);
  const [packages, setPackages] = useState<PurchasesPackage[]>([]);
  const [selectedPkgId, setSelectedPkgId] = useState<string | null>(null);

  const shimmerOffset = useSharedValue(-width);
  const pulseValue = useSharedValue(0.35);

  const loadOfferings = async () => {
    setFetchingPackages(true);
    try {
      const available = await getAvailablePackages();
      setPackages(available);
      if (available.length > 0) {
        const preferred =
          available.find((p) => p.packageType === 'ANNUAL') || available[0];
        setSelectedPkgId(preferred.identifier);
      }
    } finally {
      setFetchingPackages(false);
    }
  };

  useEffect(() => {
    shimmerOffset.value = withRepeat(
      withTiming(width, { duration: 2500, easing: Easing.linear }),
      -1,
      false
    );
    pulseValue.value = withRepeat(
      withTiming(1.0, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );

    loadOfferings();
  }, []);

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmerOffset.value }],
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulseValue.value,
  }));

  const selectedPackage =
    packages.find((p) => p.identifier === selectedPkgId) || packages[0] || null;

  const handleStartTrial = async () => {
    setLoading(true);
    try {
      const result = await startTrial();
      if (result && result.user) {
        await setUserPlan(result.user.plan);
        Alert.alert('Teste Ativado', 'Período de teste de 7 dias ativado com sucesso!');
        router.back();
      } else {
        await setUserPlan('TRIAL');
        Alert.alert('Teste Ativado', 'Período de teste de 7 dias ativado na sua conta.');
        router.back();
      }
    } catch {
      Alert.alert('Erro', 'Não foi possível ativar o período de teste.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = async () => {
    if (!selectedPackage) {
      Alert.alert(
        'Planos Indisponíveis',
        'Não foi possível carregar os produtos da Google Play Store agora. Verifique sua conexão e se o aplicativo foi instalado via faixa de testes ou Play Store.'
      );
      return;
    }

    setLoading(true);
    try {
      const { active } = await purchaseSubscriptionPackage(selectedPackage);
      if (active) {
        await setUserPlan('PRO');
        Alert.alert('Bem-vindo ao PRO!', 'Sua assinatura StashFlix PRO foi ativada com sucesso!');
        router.back();
      } else {
        Alert.alert('Compra Concluída', 'Pagamento registrado, mas o benefício PRO ainda está sincronizando. Tente restaurar compras em instantes.');
      }
    } catch (e: any) {
      if (!e?.userCancelled) {
        Alert.alert('Erro na Compra', e?.message || 'Não foi possível concluir a assinatura.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRestorePurchases = async () => {
    setLoading(true);
    try {
      const { active } = await restoreUserPurchases();
      if (active) {
        await setUserPlan('PRO');
        Alert.alert('Assinatura Restaurada', 'Seu acesso StashFlix PRO foi restaurado com sucesso!');
        router.back();
      } else {
        Alert.alert('Nenhuma Assinatura Ativa', 'Não encontramos nenhuma assinatura PRO ativa vinculada à sua conta da loja.');
      }
    } catch (e: any) {
      Alert.alert('Erro', e?.message || 'Não foi possível restaurar compras agora.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: '#050000' }]}>
      <StatusBar style="light" />
      <View style={styles.glowBackground} />

      <TouchableOpacity onPress={() => router.back()} style={styles.closeButton}>
        <Text style={styles.closeText}>✕</Text>
      </TouchableOpacity>

      <ScrollView
        style={{ width: '100%' }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ alignItems: 'center', marginBottom: 24, position: 'relative', width: '100%' }}>
          <Text style={styles.title}>UPGRADE PARA O PRO</Text>
          <Animated.Text style={[styles.titleGlow, pulseStyle]}>UPGRADE PARA O PRO</Animated.Text>
        </View>

        <View style={styles.cardContainer}>
          <View style={styles.cardGlow} />
          <View style={styles.card}>
            <Text style={styles.cardTitle}>NÍVEL DE ACESSO: MÁXIMO</Text>

            <View style={styles.featureList}>
              {[
                'Criptografia Militar AES-256-CBC',
                'Backup Cloud Multi-Dispositivo + Download .ZIP no PC',
                'Alerta de Invasão Silencioso',
                'Camuflagem (Calculadora, Erro e Navegador)',
                'Modo Fantasma (App Oculto)',
                'Cofre Falso (Isca) & Protocolo Kamikaze',
                'Gravação de Vídeo do Intruso (até 30s)',
                'Alarme de Pânico & Microfone Espião',
                'Proteção Anti-Print e Gravação de Tela',
                'Fundos de Bloqueio Personalizados',
              ].map((feat, i) => (
                <View key={i} style={styles.featureRow}>
                  <Text style={styles.check}>✓</Text>
                  <Text style={styles.featureText}>{feat}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Seletor Real de Planos da Google Play / RevenueCat */}
        <View style={styles.plansSection}>
          {fetchingPackages ? (
            <View style={styles.loadingPlansBox}>
              <ActivityIndicator color="#FFD700" />
              <Text style={styles.loadingPlansText}>Carregando planos da Google Play...</Text>
            </View>
          ) : packages.length > 0 ? (
            packages.map((pkg) => {
              const isSelected = selectedPackage?.identifier === pkg.identifier;
              return (
                <TouchableOpacity
                  key={pkg.identifier}
                  style={[
                    styles.planCard,
                    isSelected && { borderColor: '#FFD700', backgroundColor: 'rgba(255, 215, 0, 0.12)' },
                  ]}
                  onPress={() => setSelectedPkgId(pkg.identifier)}
                  activeOpacity={0.8}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.planName}>{getPackagePeriodLabel(pkg)}</Text>
                    {!!pkg.product.description && (
                      <Text style={styles.planDesc} numberOfLines={1}>
                        {pkg.product.description}
                      </Text>
                    )}
                  </View>
                  <Text style={[styles.planPrice, isSelected && { color: '#FFD700' }]}>
                    {pkg.product.priceString}
                  </Text>
                </TouchableOpacity>
              );
            })
          ) : (
            <TouchableOpacity style={styles.retryPlansBox} onPress={loadOfferings}>
              <Text style={styles.retryPlansText}>
                Planos da loja não carregaram. Toque para tentar novamente.
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          style={[
            styles.subscribeButton,
            { backgroundColor: theme.tint, shadowColor: theme.tint, opacity: loading ? 0.65 : 1 },
          ]}
          activeOpacity={0.8}
          onPress={handleUpgrade}
          disabled={loading}
        >
          <Animated.View style={[styles.shimmer, shimmerStyle]} />
          {loading ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.buttonText}>
              {selectedPackage
                ? `ASSINAR PRO (${selectedPackage.product.priceString})`
                : 'ATIVAR PROTOCOLO PRO'}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={handleRestorePurchases} disabled={loading} style={{ marginTop: 14 }}>
          <Text style={styles.restoreText}>Já é assinante? Restaurar Compras</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleStartTrial} disabled={loading} style={{ marginTop: 10 }}>
          <Text style={styles.footerText}>Iniciar Teste Gratuito de 7 Dias</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    paddingTop: 84,
    paddingBottom: 40,
  },
  glowBackground: {
    position: 'absolute',
    top: -200,
    width: 600,
    height: 600,
    borderRadius: 300,
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    opacity: 0.5,
  },
  closeButton: { position: 'absolute', top: 44, right: 20, padding: 12, zIndex: 20 },
  closeText: { color: '#888', fontSize: 22, fontFamily: 'SpaceGrotesk_700Bold' },
  title: { color: '#FFD700', fontSize: 24, fontFamily: 'SpaceGrotesk_700Bold', letterSpacing: 2.5, textAlign: 'center' },
  titleGlow: {
    position: 'absolute',
    color: '#FFD700',
    fontSize: 24,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 2.5,
    textAlign: 'center',
    textShadowColor: 'rgba(255, 215, 0, 0.95)',
    textShadowRadius: 20,
    textShadowOffset: { width: 0, height: 0 },
  },
  cardContainer: { width: '100%', alignItems: 'center', marginBottom: 20 },
  cardGlow: {
    position: 'absolute',
    top: -2,
    left: -2,
    right: -2,
    bottom: -2,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 215, 0, 0.25)',
  },
  card: {
    width: '100%',
    backgroundColor: '#0A0505',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.35)',
  },
  cardTitle: {
    color: '#FFD700',
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 2,
    marginBottom: 14,
  },
  featureList: { gap: 9 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  check: { color: '#00FF66', fontSize: 14, fontWeight: 'bold' },
  featureText: { color: '#E5E7EB', fontSize: 13, fontFamily: 'Inter_400Regular', flex: 1 },
  plansSection: { width: '100%', gap: 10, marginBottom: 20 },
  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#111',
    borderWidth: 1.5,
    borderColor: '#2A2A2A',
  },
  planName: { color: '#FFF', fontSize: 14, fontFamily: 'SpaceGrotesk_700Bold', letterSpacing: 1 },
  planDesc: { color: '#9CA3AF', fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 2 },
  planPrice: { color: '#FFF', fontSize: 16, fontFamily: 'SpaceGrotesk_700Bold', marginLeft: 12 },
  loadingPlansBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 14 },
  loadingPlansText: { color: '#9CA3AF', fontSize: 12, fontFamily: 'Inter_400Regular' },
  retryPlansBox: {
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#333',
    backgroundColor: '#111',
    alignItems: 'center',
  },
  retryPlansText: { color: '#9CA3AF', fontSize: 12, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  subscribeButton: {
    width: '100%',
    height: 58,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    shadowOpacity: 0.6,
    shadowRadius: 14,
    elevation: 6,
  },
  shimmer: {
    position: 'absolute',
    width: 120,
    height: '100%',
    backgroundColor: 'rgba(255,255,255,0.28)',
    transform: [{ skewX: '-25deg' }],
  },
  buttonText: { color: '#000', fontSize: 15, fontFamily: 'SpaceGrotesk_700Bold', letterSpacing: 1.2 },
  restoreText: { color: '#FFD700', fontSize: 13, fontFamily: 'Inter_600SemiBold', textDecorationLine: 'underline' },
  footerText: { color: '#888', fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 4 },
});
