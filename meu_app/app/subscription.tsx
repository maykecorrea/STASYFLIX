import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import * as FileSystem from 'expo-file-system/legacy';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { auth } from '@/src/services/FirebaseConfig';
import { useAppContext } from '@/src/contexts/AppContext';
import { getCloudCatalog } from '@/src/services/VaultService';
import { getActiveCustomerInfo } from '@/src/services/RevenueCatService';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export default function SubscriptionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { userPlan } = useAppContext();

  const [usedBytes, setUsedBytes] = useState(0);
  const [nextBilling, setNextBilling] = useState('Sem cobranças');

  const planUpper = (userPlan || 'FREE').toUpperCase();
  const isUltra = planUpper === 'ULTRA';
  const isPro = planUpper === 'PRO';

  const quotaGb = isUltra ? 100 : isPro ? 10 : 1;
  const quotaBytes = quotaGb * 1024 * 1024 * 1024;
  const progressPct = Math.min(100, Math.max(0, (usedBytes / quotaBytes) * 100));

  const memberSince = (() => {
    const raw = auth.currentUser?.metadata?.creationTime;
    const d = raw ? new Date(raw) : new Date();
    return d.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  })();

  useEffect(() => {
    const loadStats = async () => {
      try {
        let total = 0;
        const catalog: any[] = await getCloudCatalog(false);
        for (const f of catalog) {
          if (typeof f.size === 'number' && f.size > 0) {
            total += f.size;
          }
        }

        // Fallback/soma de arquivos locais no cofre se nuvem ainda estiver vazia
        if (total === 0) {
          const baseDir = FileSystem.documentDirectory + 'SecureVault/';
          const info = await FileSystem.getInfoAsync(baseDir);
          if (info.exists) {
            const dirs = await FileSystem.readDirectoryAsync(baseDir);
            for (const d of dirs) {
              if (d === 'Trash' || d === 'cloud_catalog.json') continue;
              const albumPath = baseDir + d + '/';
              const albumInfo = await FileSystem.getInfoAsync(albumPath);
              if (albumInfo.exists && albumInfo.isDirectory) {
                const files = await FileSystem.readDirectoryAsync(albumPath);
                for (const fname of files) {
                  if (fname.endsWith('_thumb')) continue;
                  const fInfo = await FileSystem.getInfoAsync(albumPath + fname);
                  if (fInfo.exists && 'size' in fInfo && typeof fInfo.size === 'number') {
                    total += fInfo.size;
                  }
                }
              }
            }
          }
        }
        setUsedBytes(total);
      } catch {}

      try {
        const customerInfo = await getActiveCustomerInfo();
        if (customerInfo?.latestExpirationDate) {
          const exp = new Date(customerInfo.latestExpirationDate);
          setNextBilling(
            exp.toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            })
          );
        }
      } catch {}
    };
    loadStats();
  }, []);

  const planTitle = isUltra ? 'PLANO ULTRA' : isPro ? 'PLANO PRO' : 'PLANO FREE';
  const planSubtitle = isUltra
    ? 'CONTA EXTREMA (100 GB)'
    : isPro
    ? 'CONTA AVANÇADA (10 GB)'
    : 'CONTA GRATUITA (1 GB)';
  const planAccent = isUltra ? '#00F5A0' : isPro ? '#FFD700' : '#FFFFFF';

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) + 8 }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>PAINEL DO ASSINANTE</Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 24) + 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Main Plan Card */}
        <View style={styles.planCard}>
          <View style={styles.planCardTop}>
            <Ionicons
              name={isUltra ? 'diamond' : isPro ? 'star' : 'lock-closed'}
              size={38}
              color={planAccent}
            />
            <View style={{ flex: 1 }}>
              <Text style={[styles.planTitle, { color: planAccent }]}>{planTitle}</Text>
              <Text style={styles.planSubtitle}>{planSubtitle}</Text>
            </View>
          </View>

          <View style={styles.planCardBody}>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Membro desde:</Text>
              <Text style={styles.metaValue}>{memberSince}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Próxima Cobrança:</Text>
              <Text style={styles.metaValue}>{nextBilling}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Método de Pagamento:</Text>
              <Text style={styles.metaValue}>
                {Platform.OS === 'ios' ? 'App Store' : 'Google Play'}
              </Text>
            </View>
          </View>
        </View>

        {/* Storage Usage */}
        <Text style={styles.sectionLabel}>CONSUMO DE DADOS</Text>
        <View style={styles.usageCard}>
          <View style={styles.usageHeader}>
            <Ionicons name="cloud-done" size={22} color="#FFD700" />
            <Text style={styles.usageTitle}>Armazenamento em Nuvem</Text>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.max(usedBytes > 0 ? 2 : 0, progressPct)}%`,
                  backgroundColor: isUltra ? '#00F5A0' : '#FFD700',
                },
              ]}
            />
          </View>

          <View style={styles.usageFooter}>
            <Text style={styles.usageBold}>{formatBytes(usedBytes)}</Text>
            <Text style={styles.usageQuota}> / {quotaGb} GB</Text>
          </View>
        </View>

        {/* Upgrade CTA */}
        <TouchableOpacity
          style={styles.upgradeBtn}
          onPress={() => router.push('/paywall')}
          activeOpacity={0.85}
        >
          <Ionicons name="rocket" size={20} color="#00F5A0" />
          <Text style={styles.upgradeBtnText}>
            {isUltra ? 'GERENCIAR PLANO ULTRA' : 'FAZER UPGRADE PARA PRO / ULTRA'}
          </Text>
        </TouchableOpacity>

        {/* Store Billing Disclaimer */}
        <Text style={styles.disclaimer}>
          O StashFlix não gerencia cobranças diretamente. Todas as transações e cancelamentos são processados com segurança pela loja de aplicativos do seu dispositivo (Apple ou Google).
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050505',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 16,
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.5,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  planCard: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#262626',
    backgroundColor: '#111111',
    marginBottom: 28,
  },
  planCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 22,
    backgroundColor: '#1C1C1E',
  },
  planTitle: {
    fontSize: 22,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.5,
  },
  planSubtitle: {
    color: '#A1A1AA',
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1,
    marginTop: 4,
  },
  planCardBody: {
    padding: 22,
    gap: 16,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaLabel: {
    color: '#9CA3AF',
    fontSize: 13.5,
    fontFamily: 'Inter_400Regular',
  },
  metaValue: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  sectionLabel: {
    color: '#9CA3AF',
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 2,
    marginBottom: 12,
  },
  usageCard: {
    backgroundColor: '#111111',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#242424',
    padding: 20,
    marginBottom: 24,
  },
  usageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  usageTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#262626',
    overflow: 'hidden',
    marginBottom: 14,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  usageFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'baseline',
  },
  usageBold: {
    color: '#FFFFFF',
    fontSize: 19,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  usageQuota: {
    color: '#9CA3AF',
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  upgradeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#051F16',
    borderWidth: 1.2,
    borderColor: '#00F5A0',
    borderRadius: 14,
    paddingVertical: 17,
    marginBottom: 34,
  },
  upgradeBtnText: {
    color: '#00F5A0',
    fontSize: 13.5,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.2,
  },
  disclaimer: {
    color: '#6B7280',
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    lineHeight: 19,
    paddingHorizontal: 10,
  },
});
