import type { StoreProductId, StoreState } from './types';

// TODO: Payment/billing integration placeholder.
// The original Android app used Google Play Billing 8.3.0, Google Mobile Ads 25.6.0,
// and User Messaging Platform (UMP) 4.0.0 via native Java bridge (`window.ClayStore`).
// On the web platform, these native SDKs are unavailable.

declare global {
  interface Window {
    ClayStore?: {
      graphicsFailed?: () => void;
      refreshStore?: () => void;
      buy?: (id: StoreProductId) => void;
      rewarded?: () => void;
      privacyOptions?: () => void;
      levelFinished?: () => void;
    };
    clayPause?: () => void;
    clayBack?: () => boolean;
    clayMonetizationState?: (state: StoreState) => void;
    clayRewardEarned?: () => void;
  }
}

export const INITIAL_STORE_STATE: StoreState = {
  items: {
    premium_weapons: { owned: false, available: false, price: '' },
    premium_outfits: { owned: false, available: false, price: '' },
    remove_ads: { owned: false, available: false, price: '' },
  },
  testAds: true,
  rewardReady: false,
  buying: false,
  status: 'The store is available in the Android app only.',
  privacyRequired: false,
};

export const STORE_PRODUCTS: Array<{
  id: StoreProductId;
  title: string;
  description: string;
}> = [
  {
    id: 'premium_weapons',
    title: '💎 Crystal weapon pack',
    description: 'Crystal Saber & Sun Staff',
  },
  {
    id: 'premium_outfits',
    title: '🎨 Royal outfit pack',
    description: 'Two premium coats and two hats',
  },
  {
    id: 'remove_ads',
    title: '🌟 Remove ads',
    description: 'Remove automatic between-level ads. Optional reward ads remain.',
  },
];

export function requestStoreRefresh(): void {
  // TODO: Connect web payment provider or backend entitlement sync if desired.
  window.ClayStore?.refreshStore?.();
}

export function requestStorePurchase(id: StoreProductId): void {
  // TODO: Implement web checkout flow for product id.
  window.ClayStore?.buy?.(id);
}

export function requestRewardedAd(): void {
  // TODO: Integrate web rewarded ad provider if desired.
  window.ClayStore?.rewarded?.();
}

export function requestPrivacyOptions(): void {
  // TODO: Show web consent management dialog if ads are enabled on web.
  window.ClayStore?.privacyOptions?.();
}

export function notifyLevelFinished(): void {
  window.ClayStore?.levelFinished?.();
}
