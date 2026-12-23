import {
  COAT_OPTIONS,
  HAT_OPTIONS,
  WEAPON_OPTIONS,
} from '../game/constants';
import type {
  AccessoryId,
  CoatId,
  GraphicsQuality,
  HatId,
  StoreState,
  WardrobeState,
  WeaponId,
} from '../game/types';

interface WardrobeModalProps {
  visible: boolean;
  wardrobe: WardrobeState;
  weaponLabel: string;
  storeState: StoreState;
  onClose: () => void;
  onChange: <K extends keyof WardrobeState>(
    key: K,
    value: WardrobeState[K],
  ) => void;
}

export function WardrobeModal({
  visible,
  wardrobe,
  weaponLabel,
  storeState,
  onClose,
  onChange,
}: WardrobeModalProps) {
  const hasPack = (pack?: 'premium_weapons' | 'premium_outfits' | 'remove_ads') =>
    !pack || !!storeState.items?.[pack]?.owned;

  return (
    <div
      className={`overlay wardrobe-overlay${visible ? '' : ' hidden'}`}
      id="wardrobePanel"
    >
      <div className="modal wardrobe">
        <div className="wardrobe-top">
          <div>
            <h2>Customize Pip</h2>
            <p>Choose your outfit, equipment and graphics.</p>
          </div>
          <button
            className="circle"
            id="wardrobeClose"
            aria-label="Close"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        <div className="settings-grid">
          <label>
            Coat
            <select
              id="opt-coat"
              value={wardrobe.coat}
              onChange={(e) => onChange('coat', e.target.value as CoatId)}
            >
              {COAT_OPTIONS.map((opt) => (
                <option
                  key={opt.value}
                  value={opt.value}
                  disabled={!hasPack(opt.pack)}
                >
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Hat
            <select
              id="opt-hat"
              value={wardrobe.hat}
              onChange={(e) => onChange('hat', e.target.value as HatId)}
            >
              {HAT_OPTIONS.map((opt) => (
                <option
                  key={opt.value}
                  value={opt.value}
                  disabled={!hasPack(opt.pack)}
                >
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Accessory
            <select
              id="opt-accessory"
              value={wardrobe.accessory}
              onChange={(e) =>
                onChange('accessory', e.target.value as AccessoryId)
              }
            >
              <option value="scarf">Red scarf</option>
              <option value="goggles">Explorer goggles</option>
              <option value="none">None</option>
            </select>
          </label>
          <label>
            Weapon
            <select
              id="opt-weapon"
              value={wardrobe.weapon}
              onChange={(e) => onChange('weapon', e.target.value as WeaponId)}
            >
              {WEAPON_OPTIONS.map((opt) => (
                <option
                  key={opt.value}
                  value={opt.value}
                  disabled={!hasPack(opt.pack)}
                >
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Graphics
            <select
              id="opt-graphics"
              value={wardrobe.graphics}
              onChange={(e) =>
                onChange('graphics', e.target.value as GraphicsQuality)
              }
            >
              <option value="low">Low · faster</option>
              <option value="medium">Medium · balanced</option>
              <option value="high">High · detailed</option>
            </select>
          </label>
        </div>
        <div className="weapon-info">
          Equipped: <b id="weaponLabel">{weaponLabel}</b>
        </div>
      </div>
    </div>
  );
}
