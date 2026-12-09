import { Platform } from 'react-native';
import Purchases, { CustomerInfo, PurchasesPackage } from 'react-native-purchases';

let isConfigured = false;

export function getRevenueCatApiKey(): string {
  if (Platform.OS === 'android') {
    return (
      process.env.EXPO_PUBLIC_RC_ANDROID_KEY ||
      process.env.EXPO_PUBLIC_RC_API_KEY ||
      ''
    ).trim();
  }
  if (Platform.OS === 'ios') {
    return (
      process.env.EXPO_PUBLIC_RC_IOS_KEY ||
      process.env.EXPO_PUBLIC_RC_API_KEY ||
      ''
    ).trim();
  }
  return '';
}

export function isRevenueCatConfigured(): boolean {
  return isConfigured;
}

export function hasActiveProEntitlement(customerInfo: CustomerInfo | null | undefined): boolean {
  if (!customerInfo?.entitlements?.active) return false;
  const activeKeys = Object.keys(customerInfo.entitlements.active);
  if (activeKeys.length === 0) return false;
  // Suporta entitlement chamado 'pro', 'premium', 'vip' ou qualquer entitlement ativo no projeto
  return (
    typeof customerInfo.entitlements.active['pro'] !== 'undefined' ||
    typeof customerInfo.entitlements.active['premium'] !== 'undefined' ||
    activeKeys.length > 0
  );
}

export function initRevenueCat(appUserID?: string): boolean {
  if (isConfigured) return true;
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') return false;

  const apiKey = getRevenueCatApiKey();
  if (!apiKey || apiKey.length < 10) {
    return false;
  }

  try {
    Purchases.setLogLevel(Purchases.LOG_LEVEL.WARN);
    if (appUserID) {
      Purchases.configure({ apiKey, appUserID });
    } else {
      Purchases.configure({ apiKey });
    }
    isConfigured = true;
    return true;
  } catch (err) {
    console.warn('RevenueCat configure error:', err);
    return false;
  }
}

export async function syncRevenueCatUser(uid: string | null): Promise<boolean> {
  if (!isConfigured) {
    const ok = initRevenueCat(uid || undefined);
    if (!ok) return false;
  }

  try {
    if (uid) {
      const { customerInfo } = await Purchases.logIn(uid);
      return hasActiveProEntitlement(customerInfo);
    } else {
      const isAnon = await Purchases.isAnonymous();
      if (!isAnon) {
        await Purchases.logOut();
      }
      return false;
    }
  } catch (err) {
    console.warn('RevenueCat sync user error:', err);
    return false;
  }
}

export async function checkActiveSubscription(): Promise<boolean> {
  if (!isConfigured && !initRevenueCat()) return false;
  try {
    const customerInfo = await Purchases.getCustomerInfo();
    return hasActiveProEntitlement(customerInfo);
  } catch (err) {
    console.warn('RevenueCat getCustomerInfo error:', err);
    return false;
  }
}

export async function getAvailablePackages(): Promise<PurchasesPackage[]> {
  if (!isConfigured && !initRevenueCat()) return [];
  try {
    const offerings = await Purchases.getOfferings();
    if (offerings.current && offerings.current.availablePackages.length > 0) {
      return offerings.current.availablePackages;
    }
    // Fallback: se o offering principal tiver outro identificador no RevenueCat
    const allOfferings = Object.values(offerings.all || {});
    for (const offering of allOfferings) {
      if (offering.availablePackages && offering.availablePackages.length > 0) {
        return offering.availablePackages;
      }
    }
    return [];
  } catch (err) {
    console.warn('RevenueCat getOfferings error:', err);
    return [];
  }
}

export async function purchaseSubscriptionPackage(
  pkg: PurchasesPackage
): Promise<{ active: boolean; customerInfo: CustomerInfo }> {
  if (!isConfigured && !initRevenueCat()) {
    throw new Error('RevenueCat não configurado neste build.');
  }
  const { customerInfo } = await Purchases.purchasePackage(pkg);
  return {
    active: hasActiveProEntitlement(customerInfo),
    customerInfo,
  };
}

export async function restoreUserPurchases(): Promise<{
  active: boolean;
  customerInfo: CustomerInfo;
}> {
  if (!isConfigured && !initRevenueCat()) {
    throw new Error('RevenueCat não configurado neste build.');
  }
  const customerInfo = await Purchases.restorePurchases();
  return {
    active: hasActiveProEntitlement(customerInfo),
    customerInfo,
  };
}

export function subscribeCustomerInfoUpdates(
  onProStatusChange: (isPro: boolean) => void
): () => void {
  if (!isConfigured && !initRevenueCat()) return () => {};
  const listener = (customerInfo: CustomerInfo) => {
    onProStatusChange(hasActiveProEntitlement(customerInfo));
  };
  Purchases.addCustomerInfoUpdateListener(listener);
  return () => {
    try {
      Purchases.removeCustomerInfoUpdateListener(listener);
    } catch {}
  };
}
