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

export type RevenueCatPlanTier = 'ULTRA' | 'PRO' | null;

export function getActivePlanTier(customerInfo: CustomerInfo | null | undefined): RevenueCatPlanTier {
  if (!customerInfo?.entitlements?.active) return null;
  const activeKeys = Object.keys(customerInfo.entitlements.active);
  if (activeKeys.length === 0) return null;

  const lowerKeys = activeKeys.map((k) => k.toLowerCase());
  const activeProducts = (customerInfo.activeSubscriptions || []).map((s) => s.toLowerCase());

  if (
    lowerKeys.some((k) => k.includes('ultra')) ||
    activeProducts.some((p) => p.includes('ultra'))
  ) {
    return 'ULTRA';
  }
  return 'PRO';
}

export function hasActiveProEntitlement(customerInfo: CustomerInfo | null | undefined): boolean {
  return getActivePlanTier(customerInfo) !== null;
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

export async function syncRevenueCatUser(uid: string | null): Promise<RevenueCatPlanTier> {
  if (!isConfigured) {
    const ok = initRevenueCat(uid || undefined);
    if (!ok) return null;
  }

  try {
    if (uid) {
      const { customerInfo } = await Purchases.logIn(uid);
      return getActivePlanTier(customerInfo);
    } else {
      const isAnon = await Purchases.isAnonymous();
      if (!isAnon) {
        await Purchases.logOut();
      }
      return null;
    }
  } catch (err) {
    console.warn('RevenueCat sync user error:', err);
    return null;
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

export async function getActiveCustomerInfo(): Promise<CustomerInfo | null> {
  if (!isConfigured && !initRevenueCat()) return null;
  try {
    return await Purchases.getCustomerInfo();
  } catch {
    return null;
  }
}

export async function getAvailablePackages(): Promise<PurchasesPackage[]> {
  if (!isConfigured && !initRevenueCat()) return [];
  try {
    const offerings = await Purchases.getOfferings();
    const collected: PurchasesPackage[] = [];
    const seenIds = new Set<string>();

    const addPkgs = (pkgs?: PurchasesPackage[]) => {
      if (!pkgs) return;
      for (const pkg of pkgs) {
        const key = `${pkg.identifier}_${pkg.product.identifier}`;
        if (!seenIds.has(key)) {
          seenIds.add(key);
          collected.push(pkg);
        }
      }
    };

    if (offerings.current) {
      addPkgs(offerings.current.availablePackages);
    }
    const allOfferings = Object.values(offerings.all || {});
    for (const offering of allOfferings) {
      addPkgs(offering.availablePackages);
    }
    return collected;
  } catch (err) {
    console.warn('RevenueCat getOfferings error:', err);
    return [];
  }
}

export async function purchaseSubscriptionPackage(
  pkg: PurchasesPackage
): Promise<{ active: boolean; tier: RevenueCatPlanTier; customerInfo: CustomerInfo }> {
  if (!isConfigured && !initRevenueCat()) {
    throw new Error('RevenueCat não configurado neste build.');
  }
  const { customerInfo } = await Purchases.purchasePackage(pkg);
  const tier = getActivePlanTier(customerInfo);
  return {
    active: tier !== null,
    tier,
    customerInfo,
  };
}

export async function restoreUserPurchases(): Promise<{
  active: boolean;
  tier: RevenueCatPlanTier;
  customerInfo: CustomerInfo;
}> {
  if (!isConfigured && !initRevenueCat()) {
    throw new Error('RevenueCat não configurado neste build.');
  }
  const customerInfo = await Purchases.restorePurchases();
  const tier = getActivePlanTier(customerInfo);
  return {
    active: tier !== null,
    tier,
    customerInfo,
  };
}

export function subscribeCustomerInfoUpdates(
  onPlanTierChange: (tier: RevenueCatPlanTier) => void
): () => void {
  if (!isConfigured && !initRevenueCat()) return () => {};
  const listener = (customerInfo: CustomerInfo) => {
    onPlanTierChange(getActivePlanTier(customerInfo));
  };
  Purchases.addCustomerInfoUpdateListener(listener);
  return () => {
    try {
      Purchases.removeCustomerInfoUpdateListener(listener);
    } catch {}
  };
}
