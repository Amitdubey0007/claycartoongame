import {
  STORE_PRODUCTS,
  requestPrivacyOptions,
  requestRewardedAd,
  requestStorePurchase,
  requestStoreRefresh,
} from '../game/store';
import type { MenuMode, StoreState } from '../game/types';

interface ShopModalProps {
  visible: boolean;
  storeState: StoreState;
  won: boolean;
  menuMode: MenuMode;
  onClose: () => void;
}

export function ShopModal({
  visible,
  storeState,
  won,
  menuMode,
  onClose,
}: ShopModalProps) {
  const notice = storeState.testAds
    ? 'TEST ADS • No ad earnings. Purchases use Google Play.'
    : 'Prices and purchases provided by Google Play.';

  return (
    <div
      className={`overlay wardrobe-overlay${visible ? '' : ' hidden'}`}
      id="shopPanel"
    >
      <div className="modal store-modal">
        <div className="wardrobe-top">
          <div>
            <h2>Clay shop</h2>
            <p>Make Pip your own.</p>
          </div>
          <button
            className="circle"
            id="shopClose"
            aria-label="Close shop"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        <div className="store-notice" id="storeNotice">
          {notice}
        </div>
        <div className="store-grid">
          {STORE_PRODUCTS.map((product) => {
            const item = storeState.items?.[product.id];
            const owned = !!item?.owned;
            const available = !!item?.available;
            const label = owned
              ? 'Owned'
              : available
                ? item?.price || 'Buy'
                : 'Unavailable';
            return (
              <article key={product.id} className="store-item">
                <b>{product.title}</b>
                <p>{product.description}</p>
                <button
                  id={`buy-${product.id}`}
                  disabled={owned || !available || !!storeState.buying}
                  onClick={() => requestStorePurchase(product.id)}
                >
                  {label}
                </button>
              </article>
            );
          })}
        </div>
        <div className="store-actions">
          <button
            className="primary"
            id="watchReward"
            disabled={
              !storeState.rewardReady ||
              won ||
              menuMode === 'menu' ||
              menuMode === 'intro'
            }
            onClick={requestRewardedAd}
          >
            Watch ad · restore heart + shield
          </button>
          <button
            className="secondary"
            id="restoreShop"
            onClick={requestStoreRefresh}
          >
            Refresh / restore purchases
          </button>
          <button
            className="secondary"
            id="privacyShop"
            hidden={!storeState.privacyRequired}
            onClick={requestPrivacyOptions}
          >
            Privacy choices
          </button>
        </div>
        <p className="store-state" id="storeStatus" role="status">
          {storeState.status}
        </p>
      </div>
    </div>
  );
}
