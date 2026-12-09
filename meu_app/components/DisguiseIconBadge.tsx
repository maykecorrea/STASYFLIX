import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export interface DisguiseOption {
  id: string;
  label: string;
  displayName: string;
  description: string;
  isFree: boolean;
  syncFacade?: 'none' | 'calculator' | 'browser';
}

export const DISGUISE_OPTIONS: DisguiseOption[] = [
  {
    id: 'default',
    label: 'StashFlix',
    displayName: 'StashFlix',
    description: 'Ícone original e discreto do cofre',
    isFree: true,
    syncFacade: 'none',
  },
  {
    id: 'calculator',
    label: 'Calculadora',
    displayName: 'Calculadora',
    description: 'Disfarce completo: ícone e nome de Calculadora',
    isFree: false,
    syncFacade: 'calculator',
  },
  {
    id: 'browser_generic',
    label: 'Navegador',
    displayName: 'Navegador',
    description: 'Disfarce completo: ícone e nome de Navegador Web',
    isFree: false,
    syncFacade: 'browser',
  },
  {
    id: 'weather',
    label: 'Clima',
    displayName: 'Clima',
    description: 'Disfarce completo: ícone e nome de Previsão do Tempo',
    isFree: false,
  },
  {
    id: 'browser_safari',
    label: 'Safari',
    displayName: 'Safari',
    description: 'Disfarce completo estilo navegador Safari',
    isFree: false,
    syncFacade: 'browser',
  },
  {
    id: 'browser_search',
    label: 'Google',
    displayName: 'Google',
    description: 'Disfarce completo de buscador de pesquisas Google',
    isFree: false,
    syncFacade: 'browser',
  },
];

interface DisguiseIconBadgeProps {
  iconId: string;
  size?: number;
  selected?: boolean;
  showUltraDiamond?: boolean;
  showActiveCheck?: boolean;
  showActivePill?: boolean;
}

export function DisguiseIconBadge({
  iconId,
  size = 58,
  selected = false,
  showUltraDiamond = false,
  showActiveCheck = false,
  showActivePill = false,
}: DisguiseIconBadgeProps) {
  const radius = Math.round(size * 0.24);

  const renderArtwork = () => {
    switch (iconId) {
      case 'calculator':
        return (
          <View style={[styles.calcBox, { width: size, height: size, borderRadius: radius }]}>
            <View style={styles.calcDisplay}>
              <View style={styles.calcBar} />
            </View>
            <View style={styles.calcGrid}>
              {[
                ['#FF9500', '#636366', '#636366', '#FF9500'],
                ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FF9500'],
                ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FF9500'],
                ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FF9500'],
              ].map((row, rIdx) => (
                <View key={rIdx} style={styles.calcRow}>
                  {row.map((bg, cIdx) => (
                    <View key={cIdx} style={[styles.calcKey, { backgroundColor: bg }]} />
                  ))}
                </View>
              ))}
            </View>
          </View>
        );

      case 'browser_generic':
        return (
          <LinearGradient
            colors={['#0052D4', '#0082C8', '#00B4DB']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.centerTile, { width: size, height: size, borderRadius: radius }]}
          >
            <Ionicons name="globe-outline" size={Math.round(size * 0.62)} color="#FFFFFF" />
          </LinearGradient>
        );

      case 'weather':
        return (
          <LinearGradient
            colors={['#56CCF2', '#2F80ED']}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={[styles.centerTile, { width: size, height: size, borderRadius: radius }]}
          >
            <View style={{ position: 'relative', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons
                name="sunny"
                size={Math.round(size * 0.42)}
                color="#FFD60A"
                style={{ position: 'absolute', top: -Math.round(size * 0.14), right: -Math.round(size * 0.1) }}
              />
              <Ionicons
                name="cloud"
                size={Math.round(size * 0.5)}
                color="#FFFFFF"
                style={{ marginTop: Math.round(size * 0.1) }}
              />
            </View>
          </LinearGradient>
        );

      case 'browser_safari':
        return (
          <LinearGradient
            colors={['#F8FAFC', '#E2E8F0']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.centerTile,
              { width: size, height: size, borderRadius: radius, borderWidth: 1, borderColor: '#CBD5E1' },
            ]}
          >
            <View
              style={{
                width: Math.round(size * 0.74),
                height: Math.round(size * 0.74),
                borderRadius: Math.round(size * 0.37),
                backgroundColor: '#FFFFFF',
                borderWidth: 1.5,
                borderColor: '#CBD5E1',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="compass" size={Math.round(size * 0.56)} color="#EF4444" />
            </View>
          </LinearGradient>
        );

      case 'browser_search':
        return (
          <LinearGradient
            colors={['#7C3AED', '#4F46E5']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.centerTile, { width: size, height: size, borderRadius: radius }]}
          >
            <Ionicons name="search" size={Math.round(size * 0.56)} color="#E0E7FF" />
          </LinearGradient>
        );

      case 'default':
      default:
        return (
          <View
            style={[
              styles.centerTile,
              {
                width: size,
                height: size,
                borderRadius: radius,
                backgroundColor: '#FFFFFF',
                borderWidth: selected ? 2.5 : 1,
                borderColor: selected ? '#FF0033' : '#E5E7EB',
              },
            ]}
          >
            <Image
              source={require('@/assets/images/logo.png')}
              style={{ width: Math.round(size * 0.8), height: Math.round(size * 0.8) }}
              resizeMode="contain"
            />
            {showActivePill && (
              <View style={styles.activePill}>
                <Text style={styles.activePillText}>ATIVO</Text>
              </View>
            )}
          </View>
        );
    }
  };

  return (
    <View
      style={[
        styles.wrapper,
        {
          width: size,
          height: size,
          borderRadius: radius,
        },
        selected && iconId !== 'default' && { borderWidth: 2.5, borderColor: '#FF0033' },
      ]}
    >
      {renderArtwork()}

      {showUltraDiamond && iconId !== 'default' && (
        <View style={styles.diamondBadge}>
          <Ionicons name="diamond" size={10} color="#00E5FF" />
        </View>
      )}

      {showActiveCheck && selected && (
        <View style={styles.activeCheckBadge}>
          <Ionicons name="checkmark" size={12} color="#FFFFFF" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerTile: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  calcBox: {
    backgroundColor: '#3A3A3C',
    padding: 5,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  calcDisplay: {
    height: '22%',
    backgroundColor: '#2C2C2E',
    borderRadius: 3,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: 3,
  },
  calcBar: {
    width: '45%',
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#8E8E93',
  },
  calcGrid: {
    flex: 1,
    justifyContent: 'space-between',
    marginTop: 4,
    gap: 2,
  },
  calcRow: {
    flex: 1,
    flexDirection: 'row',
    gap: 2,
  },
  calcKey: {
    flex: 1,
    borderRadius: 2,
  },
  diamondBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#0A0F14',
    borderWidth: 1,
    borderColor: '#00E5FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeCheckBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FF0033',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activePill: {
    position: 'absolute',
    bottom: 3,
    backgroundColor: '#FF0033',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  activePillText: {
    color: '#FFFFFF',
    fontSize: 7,
    fontFamily: 'SpaceGrotesk_700Bold',
    letterSpacing: 0.6,
  },
});
