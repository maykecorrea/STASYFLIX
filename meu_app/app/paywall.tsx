import React, { useEffect, useState, useMemo } from 'react';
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
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { PurchasesPackage } from 'react-native-purchases';
import { useAppContext } from '@/src/contexts/AppContext';
import {
  getAvailablePackages,
  purchaseSubscriptionPackage,
  restoreUserPurchases,
} from '@/src/services/RevenueCatService';

const { width } = Dimensions.get('window');

const PRO_FEATURES = [
  'Sem anúncios',
  'Armazenamento em Nuvem (10 GB)',
  'Cofres ilimitados',
  'Cofre Falso (Isca com PIN Alternativo)',
  'Personalização (Temas e Teclado)',
  'Proteção contra Intrusos (Foto e Alarme sonoro)',
  'Lixeira estendida (30 dias)',
];

const ULTRA_FEATURES = [
  'Tudo do Plano PRO',
  'Armazenamento em Nuvem (100 GB)',
  'Evidência em Áudio e Vídeo',
  'Camuflagem (Calculadora, Navegador e Crash)',
  'Camuflagem de Ícone e Nome (Exclusivo ULTRA)',
  'PIN de Emergência',
  'Proteção por Inatividade',
  'Lixeira máxima (90 dias)',
  'Suporte prioritário 24h',
];

const FALLBACK_PRICES = {
  pro: {
    monthly: 'R$ 25,99 / mês',
    annual: 'R$ 179,99 / ano',
  },
  ultra: {
    monthly: 'R$ 50,99 / mês',
    annual: 'R$ 359,99 / ano',
  },
};

function findMatchingPackage(
  packages: PurchasesPackage[],
  tier: 'pro' | 'ultra',
  period: 'monthly' | 'annual'
): PurchasesPackage | null {
  if (!packages || packages.length === 0) return null;

  const isPeriodMatch = (pkg: PurchasesPackage) => {
    const id = `${pkg.identifier}_${pkg.product.identifier}`.toLowerCase();
    if (period === 'annual') {
      return pkg.packageType === 'ANNUAL' || id.includes('annual') || id.includes('year') || id.includes('anual');
    }
    return pkg.packageType === 'MONTHLY' || id.includes('month') || id.includes('mensal');
  };

  const isTierMatch = (pkg: PurchasesPackage) => {
    const text = `${pkg.identifier}_${pkg.product.identifier}_${pkg.product.title || ''}`.toLowerCase();
    if (tier === 'ultra') return text.includes('ultra');
    return text.includes('pro') || !text.includes('ultra');
  };

  // 1. Exact tier + period match
  const exact = packages.find((p) => isTierMatch(p) && isPeriodMatch(p));
  if (exact) return exact;

  // 2. Period match only
  const periodOnly = packages.find((p) => isPeriodMatch(p));
  if (periodOnly) return periodOnly;

  // 3. Tier match only
  const tierOnly = packages.find((p) => isTierMatch(p));
  if (tierOnly) return tierOnly;

  return packages[0];
}

export default function PaywallScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ tier?: string }>();
  const { setUserPlan } = useAppContext();

  const initialTier = params.tier?.toLowerCase() === 'ultra' ? 'ultra' : 'pro';
  const [selectedTier, setSelectedTier] = useState<'pro' | 'ultra'>(initialTier);
  const [selectedPeriod, setSelectedPeriod] = useState<'monthly' | 'annual'>('monthly');
  const [loading, setLoading] = useState(false);
  const [packages, setPackages] = useState<PurchasesPackage[]>([]);

  const shimmerOffset = useSharedValue(-width);
  const pulseValue = useSharedValue(0.45);

  useEffect(() => {
    shimmerOffset.value = withRepeat(
      withTiming(width * 1.4, { duration: 2400, easing: Easing.linear }),
      -1,
      false
    );
    pulseValue.value = withRepeat(
      withTiming(1.0, { duration: 1900, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );

    getAvailablePackages()
      .then((available) => setPackages(available))
      .catch(() => {});
  }, []);

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmerOffset.value }],
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulseValue.value,
  }));

  const isUltra = selectedTier === 'ultra';
  const accentColor = isUltra ? '#00F5A0' : '#FFD700';
  const ctaBgColor = isUltra ? '#00F5A0' : '#FF0033';
  const cardBgColor = isUltra ? '#071410' : '#121008';
  const cardBorderColor = isUltra ? 'rgba(0, 245, 160, 0.28)' : 'rgba(255, 215, 0, 0.28)';
  const features = isUltra ? ULTRA_FEATURES : PRO_FEATURES;

  const matchedPackage = useMemo(
    () => findMatchingPackage(packages, selectedTier, selectedPeriod),
    [packages, selectedTier, selectedPeriod]
  );

  const priceDisplay = useMemo(() => {
    if (matchedPackage) {
      const id = `${matchedPackage.identifier}_${matchedPackage.product.identifier}`.toLowerCase();
      const matchesRequestedTier = isUltra ? id.includes('ultra') : !id.includes('ultra');
      if (matchesRequestedTier && matchedPackage.product?.priceString) {
        const suffix = selectedPeriod === 'annual' ? ' / ano' : ' / mês';
        return `${matchedPackage.product.priceString}${suffix}`;
      }
    }
    return FALLBACK_PRICES[selectedTier][selectedPeriod];
  }, [matchedPackage, isUltra, selectedTier, selectedPeriod]);

  const handleSubscribe = async () => {
    if (!matchedPackage) {
      Alert.alert(
        'Planos da Loja Indisponíveis',
        'Não foi possível conectar aos produtos da Google Play Store agora. Verifique sua conexão e se o app foi instalado pela Play Store ou faixa de testes.'
      );
      return;
    }

    setLoading(true);
    try {
      const { active, tier } = await purchaseSubscriptionPackage(matchedPackage);
      if (active) {
        const finalPlan = tier || (isUltra ? 'ULTRA' : 'PRO');
        await setUserPlan(finalPlan);
        Alert.alert(
          `Bem-vindo ao ${finalPlan}!`,
          `Sua assinatura StashFlix ${finalPlan} foi ativada com sucesso!`
        );
        router.back();
      } else {
        Alert.alert(
          'Compra Registrada',
          'O pagamento foi processado e está sincronizando com sua conta. Toque em "Restaurar Compras" em instantes caso não atualize automaticamente.'
        );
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
      const { active, tier } = await restoreUserPurchases();
      if (active) {
        const finalPlan = tier || 'PRO';
        await setUserPlan(finalPlan);
        Alert.alert(
          'Assinatura Restaurada',
          `Seu acesso StashFlix ${finalPlan} foi restaurado com sucesso!`
        );
        router.back();
      } else {
        Alert.alert(
          'Nenhuma Assinatura Ativa',
          'Não encontramos nenhuma assinatura ativa vinculada à sua conta da loja.'
        );
      }
    } catch (e: any) {
      Alert.alert('Erro', e?.message || 'Não foi possível restaurar compras agora.');
    } finally {
      setLoading(false);
    }
  };

  const openLegalUrl = (url: string) => {
    WebBrowser.openBrowserAsync(url).catch(() => {});
  };

  return (
    <View style={[styles.container, { backgroundColor: isUltra ? '#020B08' : '#080602' }]}>
      <StatusBar style="light" />

      {/* Top radial ambient glow */}
      <View
        style={[
          styles.glowBackground,
          { backgroundColor: isUltra ? 'rgba(0, 245, 160, 0.14)' : 'rgba(255, 215, 0, 0.14)' },
        ]}
      />

      {/* Dedicated safe top header bar so Close (X) NEVER collides with title or status bar */}
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 16) + 6 }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.closeButton}
          activeOpacity={0.75}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Ionicons name="close" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={{ width: '100%' }}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Title */}
        <View style={styles.titleWrapper}>
          <Text style={[styles.title, { color: accentColor }]}>
            {isUltra ? 'UPGRADE PARA O ULTRA' : 'UPGRADE PARA O PRO'}
          </Text>
          <Animated.Text
            style={[
              styles.titleGlow,
              pulseStyle,
              {
                color: accentColor,
                textShadowColor: isUltra ? 'rgba(0, 245, 160, 0.9)' : 'rgba(255, 215, 0, 0.9)',
              },
            ]}
          >
            {isUltra ? 'UPGRADE PARA O ULTRA' : 'UPGRADE PARA O PRO'}
          </Animated.Text>
        </View>

        {/* Tier Segmented Toggle (PRO / ULTRA) */}
        <View style={styles.tierToggleWrap}>
          <TouchableOpacity
            style={[
              styles.tierPill,
              !isUltra && { backgroundColor: '#FFD700' },
            ]}
            onPress={() => setSelectedTier('pro')}
            activeOpacity={0.85}
          >
            <Text style={[styles.tierPillText, { color: !isUltra ? '#000000' : '#FFFFFF' }]}>
              PRO
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tierPill,
              isUltra && { backgroundColor: '#00F5A0' },
            ]}
            onPress={() => setSelectedTier('ultra')}
            activeOpacity={0.85}
          >
            <Text style={[styles.tierPillText, { color: isUltra ? '#000000' : '#FFFFFF' }]}>
              ULTRA
            </Text>
          </TouchableOpacity>
        </View>

        {/* Features Card */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: cardBgColor,
              borderColor: cardBorderColor,
            },
          ]}
        >
          <Text style={styles.cardTitle}>
            {isUltra ? 'NÍVEL DE ACESSO: EXTREMO' : 'NÍVEL DE ACESSO: AVANÇADO'}
          </Text>
          <View style={styles.cardDivider} />

          <View style={styles.featureList}>
            {features.map((feat, i) => (
              <View key={i} style={styles.featureRow}>
                <Ionicons name="checkmark-sharp" size={16} color={accentColor} style={{ marginTop: 2 }} />
                <Text style={styles.featureText}>{feat}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Billing Period Toggle (MENSAL / ANUAL) */}
        <View style={styles.periodRow}>
          <TouchableOpacity
            style={[
              styles.periodButton,
              selectedPeriod === 'monthly' && styles.periodButtonActive,
            ]}
            onPress={() => setSelectedPeriod('monthly')}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.periodText,
                { color: selectedPeriod === 'monthly' ? '#FFFFFF' : '#9CA3AF' },
              ]}
            >
              MENSAL
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.periodButton,
              selectedPeriod === 'annual' && styles.periodButtonActive,
            ]}
            onPress={() => setSelectedPeriod('annual')}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.periodText,
                { color: selectedPeriod === 'annual' ? '#FFFFFF' : '#9CA3AF' },
              ]}
            >
              ANUAL
            </Text>
          </TouchableOpacity>
        </View>

        {/* Main CTA Button */}
        <TouchableOpacity
          style={[
            styles.subscribeButton,
            {
              backgroundColor: ctaBgColor,
              shadowColor: ctaBgColor,
              opacity: loading ? 0.7 : 1,
            },
          ]}
          activeOpacity={0.85}
          onPress={handleSubscribe}
          disabled={loading}
        >
          <Animated.View style={[styles.shimmer, shimmerStyle]} />
          {loading ? (
            <ActivityIndicator color="#000000" />
          ) : (
            <Text style={styles.buttonText}>
              {`ASSINAR ${isUltra ? 'ULTRA' : 'PRO'} - ${priceDisplay}`}
            </Text>
          )}
        </TouchableOpacity>

        {/* Restore Purchases */}
        <TouchableOpacity
          onPress={handleRestorePurchases}
          disabled={loading}
          style={{ marginTop: 22 }}
        >
          <Text style={styles.restoreText}>Restaurar Compras</Text>
        </TouchableOpacity>

        {/* Legal Links */}
        <View style={styles.legalRow}>
          <TouchableOpacity onPress={() => openLegalUrl('https://stashflixapp.web.app/terms.html')}>
            <Text style={styles.legalText}>Termos de Uso</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => openLegalUrl('https://stashflixapp.web.app/privacy.html')}>
            <Text style={styles.legalText}>Política de Privacidade</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  glowBackground: {
    position: 'absolute',
    top: -180,
    alignSelf: 'center',
    width: 520,
    height: 520,
    borderRadius: 260,
  },
  topBar: {
    width: '100%',
    paddingHorizontal: 18,
    paddingBottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    zIndex: 20,
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  titleWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    width: '100%',
  },
  title: {
    fontSize: 25,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 2,
    textAlign: 'center',
  },
  titleGlow: {
    position: 'absolute',
    fontSize: 25,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 2,
    textAlign: 'center',
    textShadowRadius: 18,
    textShadowOffset: { width: 0, height: 0 },
  },
  tierToggleWrap: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 28,
    padding: 4,
    width: '74%',
    marginBottom: 22,
  },
  tierPill: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierPillText: {
    fontSize: 13,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.5,
  },
  card: {
    width: '100%',
    borderRadius: 22,
    padding: 22,
    borderWidth: 1.5,
    marginBottom: 22,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 2,
  },
  cardDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    marginVertical: 14,
  },
  featureList: {
    gap: 13,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  featureText: {
    color: '#E5E7EB',
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    flex: 1,
    lineHeight: 20,
  },
  periodRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
    marginBottom: 16,
  },
  periodButton: {
    flex: 1,
    height: 52,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodButtonActive: {
    borderColor: '#FF0033',
    backgroundColor: 'rgba(255, 0, 51, 0.08)',
  },
  periodText: {
    fontSize: 13,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.2,
  },
  subscribeButton: {
    width: '100%',
    height: 58,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 6,
  },
  shimmer: {
    position: 'absolute',
    width: 90,
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
    transform: [{ skewX: '-18deg' }],
  },
  buttonText: {
    color: '#000000',
    fontSize: 14,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 0.8,
  },
  restoreText: {
    color: '#A1A1AA',
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    textDecorationLine: 'underline',
  },
  legalRow: {
    flexDirection: 'row',
    gap: 24,
    marginTop: 18,
  },
  legalText: {
    color: '#71717A',
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
});
