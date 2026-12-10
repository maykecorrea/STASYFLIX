import { Drawer } from 'expo-router/drawer';
import React from 'react';
import { Colors } from '@/constants/theme';
import { useAppContext } from '@/src/contexts/AppContext';
import { CustomDrawerContent } from '@/components/CustomDrawerContent';
import { Ionicons } from '@expo/vector-icons';
import { View, TouchableOpacity } from 'react-native';
import { DrawerToggleButton } from '@react-navigation/drawer';

export default function DrawerLayout() {
  const { activePalette: theme, t } = useAppContext();

  return (
    <Drawer
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: theme.background },
        headerTintColor: theme.tint,
        headerTitleStyle: { fontFamily: 'SpaceGrotesk_700Bold', letterSpacing: 2 },
        headerShadowVisible: false,
        drawerStyle: { width: '80%' }, // Drawer ocupa 80%, deixando espaço lateral para fechar
        drawerType: 'front',
        swipeEnabled: true,
        swipeEdgeWidth: 100, // Maior área lateral para puxar o menu
        headerLeft: () => <DrawerToggleButton tintColor={theme.tint} />
      }}>
      
      <Drawer.Screen
        name="index"
        options={{
          title: 'STASHFLIX',
          drawerLabel: t('nav_vault'),
        }}
      />
      <Drawer.Screen
        name="anti-invasion"
        options={{
          title: t('hdr_anti_invasion'),
          drawerLabel: t('nav_protection'),
          drawerIcon: ({ color, size }) => <Ionicons name="shield-half" size={size} color={color} />
        }}
      />
      <Drawer.Screen
        name="trash"
        options={{
          title: t('hdr_trash'),
          drawerLabel: t('nav_trash'),
        }}
      />
      <Drawer.Screen
        name="settings"
        options={{
          title: t('hdr_settings'),
          drawerLabel: t('hdr_settings'),
        }}
      />
      <Drawer.Screen
        name="appearance"
        options={{
          title: t('hdr_appearance'),
          drawerLabel: t('nav_appearance'),
        }}
      />
      <Drawer.Screen
        name="account"
        options={{
          title: t('hdr_account'),
          drawerLabel: t('nav_account'),
        }}
      />

      <Drawer.Screen
        name="help"
        options={{
          title: t('hdr_help'),
          drawerLabel: t('nav_help'),
        }}
      />
      <Drawer.Screen
        name="icon-camouflage"
        options={{
          title: t('hdr_icon_camo'),
          drawerLabel: t('nav_icon_camo'),
        }}
      />
      <Drawer.Screen
        name="decoy"
        options={{
          title: t('hdr_decoy'),
          drawerLabel: t('nav_decoy'),
        }}
      />
      <Drawer.Screen
        name="language"
        options={{
          title: t('hdr_language'),
          drawerLabel: t('nav_language'),
        }}
      />
    </Drawer>
  );
}
