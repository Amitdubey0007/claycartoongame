import {legendary} from '../game/village';
import {DIFFICULTIES,type Difficulty} from '../game/fieldGuide';
import {isForgeWeapon} from '../game/adventure';
import {
  COAT_OPTIONS,
  HAT_OPTIONS,
  WEAPON_OPTIONS,
} from '../game/constants';
import { HEROES,PETS } from '../game/progress';
import type {
  ExplorerProfile, HeroId,PetId,
  AccessoryId,
  CoatId,
  GraphicsQuality,LightingMode,
  HatId,
  StoreState,
  WardrobeState,
  WeaponId,
} from '../game/types';

interface WardrobeModalProps {
  visible: boolean;
  wardrobe: WardrobeState;
  profile:ExplorerProfile;
  weaponLabel: string;
  storeState: StoreState;
  onClose: () => void;
  onTutorial:(replay:boolean)=>void;
  onChange: <K extends keyof WardrobeState>(
    key: K,
    value: WardrobeState[K],
  ) => void;
}

export function WardrobeModal({
  visible,
  wardrobe,
  profile,
  weaponLabel,
  storeState,
  onClose,onTutorial,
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
            <h2>Explorer wardrobe</h2>
            <p>Choose your hero, pet, outfit and graphics.</p>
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
        <div className="explorer-summary">Available explorer coins: <b>{profile.coins}</b></div>
        <div className="settings-grid">
          <label>Hero
            <select aria-label="Hero" value={wardrobe.hero} onChange={e=>onChange('hero',e.target.value as HeroId)}>
              {HEROES.map(h=><option key={h.id} value={h.id} disabled={!profile.heroes.includes(h.id)&&profile.coins<h.cost}>{h.name}{profile.heroes.includes(h.id)?'':' · '+h.cost+' coins'}</option>)}
            </select>
            <small>{HEROES.find(h=>h.id===wardrobe.hero)?.detail}</small>
          </label>
          <label>Companion
            <select aria-label="Companion" value={wardrobe.pet} onChange={e=>onChange('pet',e.target.value as PetId)}>
              {PETS.map(h=><option key={h.id} value={h.id} disabled={!profile.pets.includes(h.id)&&profile.coins<h.cost}>{h.name}{profile.pets.includes(h.id)?'':' · '+h.cost+' coins'}</option>)}
            </select>
            <small>{PETS.find(h=>h.id===wardrobe.pet)?.detail}</small>
          </label>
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
                  disabled={!hasPack(opt.pack)||legendary(opt.value)&&!profile.village.legends.includes(opt.value)||isForgeWeapon(opt.value)&&!profile.adventure?.forged.includes(opt.value)}
                >
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          <label>Combat difficulty
            <select aria-label="Combat difficulty" value={wardrobe.difficulty}
              onChange={e=>onChange('difficulty',e.target.value as Difficulty)}>
              {Object.entries(DIFFICULTIES).map(([id,v])=><option key={id} value={id}>{v.name}</option>)}
            </select>
            <small>{Math.round(DIFFICULTIES[wardrobe.difficulty].parry*1000)} ms parry · {DIFFICULTIES[wardrobe.difficulty].grace}s protection after a hit. Challenges use Standard.</small>
          </label>
          <label>Combat vibration
            <select aria-label="Combat vibration" value={wardrobe.haptics?'on':'off'} onChange={e=>onChange('haptics',e.target.value==='on')}>
              <option value="off">Off</option><option value="on">On</option>
            </select>
            <small>Short pulses on supported devices.</small>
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
              <option value="high">High · cinematic</option>
            </select>
          </label>
          <label>
            Performance
            <select aria-label="Adaptive graphics" value={wardrobe.adaptive?'auto':'fixed'}
              onChange={e=>onChange('adaptive',e.target.value==='auto')}>
              <option value="auto">Adaptive · smoother play</option>
              <option value="fixed">Fixed · keep chosen quality</option>
            </select>
            <small>Adaptive lowers detail during slow frames and restores it when play is smooth.</small>
          </label>
          <label className="effects-volume">
            Master sound · {wardrobe.muted?'Off':wardrobe.volume+'%'}
            <input type="range" aria-label="Sound effects volume" value={wardrobe.muted?0:wardrobe.volume}
              min={0} max={100} step={5} onChange={e=>onChange('volume',Number(e.target.value))}/>
          </label>
          {(['music','ambience','speech'] as const).map(key=><label className="effects-volume" key={key}>
            {{music:'Music',ambience:'Environment',speech:'Dialogue voices'}[key]} · {wardrobe[key]}%
            <input type="range" aria-label={key+' volume'} value={wardrobe[key]} min={0} max={100} step={5}
              onChange={e=>onChange(key,Number(e.target.value))}/>
            {key==='speech'&&<small>Uses English voices on this device. Subtitles stay on.</small>}
          </label>)}
          <label>
            World lighting
            <select value={wardrobe.lighting} onChange={e=>onChange('lighting',e.target.value as LightingMode)}>
              <option value="cycle">Automatic day &amp; night</option>
              <option value="day">Daylight</option>
              <option value="dusk">Golden hour</option>
              <option value="night">Moonlight</option>
            </select>
          </label>
        </div>
        <div className="training-settings">
          <span>Training · {profile.guide.skipped?'Skipped':profile.guide.done.length+'/6 actions'}</span>
          <button onClick={()=>onTutorial(true)}>Replay</button>
          {!profile.guide.skipped&&<button onClick={()=>onTutorial(false)}>Skip</button>}
        </div>
        <div className="weapon-info">
          Equipped: <b id="weaponLabel">{weaponLabel}</b>
        </div>
      </div>
    </div>
  );
}
