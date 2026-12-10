import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppContext } from '@/src/contexts/AppContext';
import { syncSettingsToCloud } from '@/src/services/FirebaseDB';
import {
  getCloudCatalog,
  syncVaultToCloud,
  restoreAllFromCloud,
} from '@/src/services/VaultService';

export default function BackupCloudScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activePalette: theme, userPlan, t } = useAppContext();

  const isPaid = userPlan === 'PRO' || userPlan === 'ULTRA' || userPlan === 'TRIAL';

  const [cloudSync, setCloudSync] = useState(false);
  const [wifiOnly, setWifiOnly] = useState(true);
  const [cloudCount, setCloudCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [progressPct, setProgressPct] = useState(0);

  const loadState = async () => {
    const syncPref = await SecureStore.getItemAsync('cloud_sync_enabled');
    if (syncPref === 'true') setCloudSync(true);

    const wifiPref = await SecureStore.getItemAsync('wifi_only');
    if (wifiPref === 'false') setWifiOnly(false);

    try {
      const files: any[] = await getCloudCatalog(false);
      setCloudCount(files.length);
    } catch {}
  };

  useEffect(() => {
    loadState();
  }, []);

  const handleToggleSync = async (value: boolean) => {
    if (value && !isPaid) {
      Alert.alert(
        'PRO',
        t('cloud_sync_sub'),
        [
          { text: t('cancel'), style: 'cancel' },
          { text: t('view_plans'), onPress: () => router.push('/paywall') },
        ]
      );
      return;
    }

    setCloudSync(value);
    await SecureStore.setItemAsync('cloud_sync_enabled', value ? 'true' : 'false');
    syncSettingsToCloud().catch(() => {});

    if (value) {
      handleSyncNow();
    }
  };

  const handleToggleWifi = async (value: boolean) => {
    setWifiOnly(value);
    await SecureStore.setItemAsync('wifi_only', value ? 'true' : 'false');
    syncSettingsToCloud().catch(() => {});
  };

  const handleSyncNow = async () => {
    setBusy(true);
    setProgressPct(0);
    setProgressText(t('sync_now') + '...');
    try {
      const result = await syncVaultToCloud(false, (done: number, total: number, albumName: string) => {
        const pct = total > 0 ? Math.round((done / total) * 100) : 0;
        setProgressPct(pct);
        setProgressText(`${done}/${total} (${albumName})`);
      });
      await loadState();
      Alert.alert(
        t('backup_title'),
        `+${result.uploaded} / ${result.skipped}${result.failed > 0 ? ` (${result.failed})` : ''}`
      );
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Cloud sync failed.');
    } finally {
      setBusy(false);
      setProgressText('');
      setProgressPct(0);
    }
  };

  const handleRestoreAll = async () => {
    if (cloudCount === 0) {
      Alert.alert(t('files_in_cloud'), `0 ${t('file_many')}`);
      return;
    }

    Alert.alert(
      t('download_all_cloud'),
      `${cloudCount} ${cloudCount === 1 ? t('file_one') : t('file_many')}?`,
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('download_all'),
          onPress: async () => {
            setBusy(true);
            setProgressPct(0);
            setProgressText(t('download_all') + '...');
            try {
              const res = await restoreAllFromCloud(
                false,
                (done: number, total: number, name: string) => {
                  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                  setProgressPct(pct);
                  setProgressText(`${done}/${total}: ${name}`);
                }
              );
              await loadState();
              Alert.alert(
                t('download_all_cloud'),
                `+${res.downloaded} / ${res.skipped}${res.failed > 0 ? ` (${res.failed})` : ''}`
              );
            } catch (e: any) {
              Alert.alert('Error', e?.message || 'Cloud restore failed.');
            } finally {
              setBusy(false);
              setProgressText('');
              setProgressPct(0);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Top Modal Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) + 12 }]}>
        <View style={styles.headerLeft}>
          <Ionicons name="cloud-done" size={32} color="#FF0033" />
          <View>
            <Text style={[styles.headerTitle, { color: theme.text }]}>{t('backup_title')}</Text>
            <Text style={[styles.headerSubtitle, { color: theme.textSecondary }]}>
              {t('backup_sub')}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.closeBtn}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Ionicons name="close" size={26} color={theme.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 14,
          paddingBottom: Math.max(insets.bottom, 24) + 30,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Main Toggle Card */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.row}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <View style={styles.titleRow}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>{t('cloud_sync')}</Text>
                <View style={styles.proBadge}>
                  <Text style={styles.proBadgeText}>PRO</Text>
                </View>
              </View>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                {t('cloud_sync_sub')}
              </Text>
            </View>
            <Switch
              value={cloudSync}
              onValueChange={handleToggleSync}
              trackColor={{ false: '#D1D5DB', true: '#FF0033' }}
              thumbColor={cloudSync ? '#FFFFFF' : '#6B7280'}
            />
          </View>

          {cloudSync && (
            <>
              <View style={[styles.divider, { backgroundColor: theme.border }]} />
              <View style={styles.row}>
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <Text style={[styles.rowTitle, { color: theme.text }]}>{t('wifi_only')}</Text>
                  <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                    {t('wifi_only_sub')}
                  </Text>
                </View>
                <Switch
                  value={wifiOnly}
                  onValueChange={handleToggleWifi}
                  trackColor={{ false: '#D1D5DB', true: '#FF0033' }}
                  thumbColor={wifiOnly ? '#FFFFFF' : '#6B7280'}
                />
              </View>
            </>
          )}
        </View>

        {/* Multi-device Sync & Restore Controls */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border, marginTop: 18 },
          ]}
        >
          <View style={styles.cloudStatRow}>
            <Text style={[styles.cloudStatLabel, { color: theme.textSecondary }]}>
              {t('files_in_cloud')}
            </Text>
            <Text style={[styles.cloudStatVal, { color: theme.text }]}>
              {cloudCount} {cloudCount === 1 ? t('file_one') : t('file_many')}
            </Text>
          </View>

          {busy && (
            <View style={styles.progressBox}>
              <View style={styles.progressTop}>
                <ActivityIndicator size="small" color="#FF0033" />
                <Text style={[styles.progressText, { color: theme.text }]} numberOfLines={1}>
                  {progressText}
                </Text>
                <Text style={styles.progressPct}>{progressPct}%</Text>
              </View>
              <View style={[styles.progressTrack, { backgroundColor: theme.border }]}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.max(5, progressPct)}%` },
                  ]}
                />
              </View>
            </View>
          )}

          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[styles.actionBtn, { borderColor: '#FF0033', backgroundColor: 'rgba(255,0,51,0.08)' }]}
              onPress={handleSyncNow}
              disabled={busy}
            >
              <Ionicons name="cloud-upload-outline" size={18} color="#FF0033" />
              <Text style={[styles.actionBtnText, { color: '#FF0033' }]}>{t('sync_now')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, { borderColor: '#00B8D4', backgroundColor: 'rgba(0,216,255,0.08)' }]}
              onPress={handleRestoreAll}
              disabled={busy}
            >
              <Ionicons name="cloud-download-outline" size={18} color="#00B8D4" />
              <Text style={[styles.actionBtnText, { color: '#00B8D4' }]}>{t('download_all')}</Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.desktopHint, { color: theme.textSecondary }]}>
            {t('desktop_hint')}
          </Text>
        </View>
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
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.5,
  },
  headerSubtitle: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  rowTitle: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
  },
  rowSub: {
    fontSize: 12.5,
    fontFamily: 'Inter_400Regular',
  },
  proBadge: {
    backgroundColor: '#FF0033',
    borderRadius: 5,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  proBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 0.6,
  },
  divider: {
    height: 1,
    marginVertical: 16,
    opacity: 0.5,
  },
  cloudStatRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  cloudStatLabel: {
    fontSize: 11,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.2,
  },
  cloudStatVal: {
    fontSize: 14,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  progressBox: {
    marginBottom: 14,
  },
  progressTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  progressText: {
    flex: 1,
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  progressPct: {
    color: '#FF0033',
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_700Bold',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FF0033',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1.2,
  },
  actionBtnText: {
    fontSize: 12,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 0.8,
  },
  desktopHint: {
    marginTop: 14,
    fontSize: 11.5,
    fontFamily: 'Inter_400Regular',
    lineHeight: 17,
  },
});
