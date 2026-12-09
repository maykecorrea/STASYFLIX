import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { DrawerContentScrollView } from '@react-navigation/drawer';
import { useRouter, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppContext } from '@/src/contexts/AppContext';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

interface DrawerTile {
  name: string;
  route: string;
  icon: keyof typeof Ionicons.glyphMap;
  tier?: 'PRO' | 'ULTRA';
}

interface DrawerSection {
  title: string;
  items: DrawerTile[];
}

const DRAWER_SECTIONS: DrawerSection[] = [
  {
    title: 'ARMAZENAMENTO',
    items: [
      { name: 'Meu Cofre', route: '/(drawer)', icon: 'lock-closed' },
      { name: 'Lixeira', route: '/(drawer)/trash', icon: 'trash' },
      { name: 'Backup & Nuvem', route: '/backup-cloud', icon: 'cloud-done', tier: 'PRO' },
    ],
  },
  {
    title: 'SEGURANÇA EXTREMA',
    items: [
      { name: 'Proteção', route: '/(drawer)/anti-invasion', icon: 'shield-half', tier: 'PRO' },
      { name: 'Cofre Falso', route: '/(drawer)/decoy', icon: 'folder', tier: 'PRO' },
      { name: 'Camuflagem Ícone', route: '/(drawer)/icon-camouflage', icon: 'apps', tier: 'ULTRA' },
      { name: 'Camuflagem Tela', route: '/disguise', icon: 'calculator', tier: 'ULTRA' },
      { name: 'Emergência (Dead Man)', route: '/emergency', icon: 'warning', tier: 'ULTRA' },
    ],
  },
  {
    title: 'AJUSTES GERAIS',
    items: [
      { name: 'Aparência', route: '/(drawer)/appearance', icon: 'color-palette' },
      { name: 'Meu Plano', route: '/subscription', icon: 'star' },
      { name: 'Conta & Segurança', route: '/(drawer)/account', icon: 'person-circle' },
      { name: 'Ajuda & Privacidade', route: '/(drawer)/help', icon: 'help-buoy' },
    ],
  },
];

export function CustomDrawerContent(props: any) {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { activePalette: theme } = useAppContext();

  const rotationValue = useSharedValue(0);

  useEffect(() => {
    rotationValue.value = withRepeat(
      withTiming(360, { duration: 4000, easing: Easing.linear }),
      -1,
      false
    );
  }, []);

  const rotateStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotationValue.value}deg` }],
  }));

  const isRouteActive = (route: string) => {
    if (route === '/(drawer)') {
      return pathname === '/' || pathname === '/(drawer)';
    }
    const clean = route.replace('/(drawer)', '');
    return pathname === route || pathname === clean;
  };

  return (
    <DrawerContentScrollView
      {...props}
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={{
        paddingTop: Math.max(insets.top, 12) + 8,
        paddingBottom: Math.max(insets.bottom, 20) + 20,
        paddingHorizontal: 14,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: theme.tint }]}>MENU</Text>
        <Text style={[styles.headerSubtitle, { color: theme.textSecondary }]}>
          SISTEMA STASHFLIX
        </Text>
      </View>

      {/* Sections */}
      {DRAWER_SECTIONS.map((section) => (
        <View key={section.title} style={styles.sectionBlock}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
            {section.title}
          </Text>

          <View style={styles.gridContainer}>
            {section.items.map((item) => {
              const active = isRouteActive(item.route);
              const isPro = item.tier === 'PRO';
              const isUltra = item.tier === 'ULTRA';

              const borderColor = isUltra
                ? '#00D8FF'
                : isPro
                ? '#FF0033'
                : active
                ? theme.text
                : theme.text + '66';

              const iconColor = isUltra
                ? '#00CFFF'
                : isPro
                ? '#FF1E4D'
                : active
                ? theme.tint
                : theme.text;

              const textColor = active ? theme.tint : theme.text;

              return (
                <View key={item.name} style={styles.tileWrapper}>
                  <TouchableOpacity
                    style={[
                      styles.gridItem,
                      {
                        backgroundColor: active ? theme.surfaceHighlight : theme.surface,
                        borderColor,
                        borderWidth: isPro || isUltra ? 1.5 : 1.2,
                      },
                      active && {
                        shadowColor: theme.tint,
                        shadowOpacity: 0.2,
                        shadowRadius: 8,
                        elevation: 3,
                      },
                    ]}
                    onPress={() => {
                      props.navigation.closeDrawer();
                      router.push(item.route as any);
                    }}
                    activeOpacity={0.75}
                  >
                    <Ionicons
                      name={item.icon}
                      size={32}
                      color={iconColor}
                      style={{ marginBottom: 8 }}
                    />
                    <Text
                      style={[styles.itemText, { color: textColor }]}
                      numberOfLines={2}
                    >
                      {item.name}
                    </Text>
                  </TouchableOpacity>

                  {/* Overlapping bottom pill badge for PRO / ULTRA */}
                  {item.tier && (
                    <View
                      style={[
                        styles.tierBadge,
                        {
                          borderColor: isUltra ? '#00D8FF' : '#FF0033',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.tierBadgeText,
                          { color: isUltra ? '#00D8FF' : '#FF3355' },
                        ]}
                      >
                        {item.tier}
                      </Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </View>
      ))}

      {/* VER PLANOS CTA */}
      <View style={styles.plansBtnOuter}>
        <Animated.View style={[styles.plansGradientSpinner, rotateStyle]}>
          <LinearGradient
            colors={['#FFD700', '#00FF66', '#00D8FF', '#FFD700']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ width: '100%', height: '100%' }}
          />
        </Animated.View>
        <TouchableOpacity
          style={styles.plansBtnInner}
          activeOpacity={0.85}
          onPress={() => {
            props.navigation.closeDrawer();
            router.push('/paywall');
          }}
        >
          <Ionicons name="star" size={18} color="#FFD700" style={{ marginRight: 8 }} />
          <Text style={styles.plansBtnText}>VER PLANOS</Text>
        </TouchableOpacity>
      </View>

      {/* Version Footer */}
      <Text style={[styles.versionText, { color: theme.textSecondary }]}>v1.0.3</Text>
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    marginBottom: 18,
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 3,
  },
  headerSubtitle: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    letterSpacing: 2,
    marginTop: 4,
  },
  sectionBlock: {
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1.8,
    marginBottom: 12,
    marginLeft: 4,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 18,
  },
  tileWrapper: {
    width: '47.5%',
    position: 'relative',
    alignItems: 'center',
  },
  gridItem: {
    width: '100%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 18,
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  itemText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    textAlign: 'center',
    lineHeight: 15,
  },
  tierBadge: {
    position: 'absolute',
    bottom: -9,
    backgroundColor: '#0A0A0D',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 2,
    zIndex: 5,
  },
  tierBadgeText: {
    fontSize: 9,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 1,
  },
  plansBtnOuter: {
    marginTop: 8,
    marginBottom: 14,
    borderRadius: 14,
    overflow: 'hidden',
    padding: 2,
    position: 'relative',
  },
  plansGradientSpinner: {
    position: 'absolute',
    width: '220%',
    height: '500%',
    top: '-200%',
    left: '-60%',
  },
  plansBtnInner: {
    backgroundColor: '#1A1300',
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  plansBtnText: {
    color: '#FFD700',
    fontFamily: 'SpaceGrotesk_700Bold',
    fontSize: 15,
    letterSpacing: 2,
  },
  versionText: {
    textAlign: 'center',
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    opacity: 0.6,
    marginBottom: 6,
  },
});
