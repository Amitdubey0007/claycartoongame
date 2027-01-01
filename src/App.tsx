import {AdventurePanel} from './components/AdventurePanel';
import {loadStudioAssets} from './game/studioArt';
import { useEffect, useRef, useState } from 'react';
import {StoryOverlay} from './components/StoryOverlay';
import { GameHud } from './components/GameHud';
import { ModalOverlay } from './components/ModalOverlay';
import { ShopModal } from './components/ShopModal';
import { WardrobeModal } from './components/WardrobeModal';
import { DEFAULT_WARDROBE, WEAPON_INFO, TOTAL_LEVELS } from './game/constants';
import { defaultProfile } from './game/progress';
import { ClaytopiaEngine } from './game/engine';
import { INITIAL_STORE_STATE } from './game/store';
import type { HudSnapshot, StoreState, WardrobeState } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  stage: 1,
  stageName: 'Golden Sprout Meadow',
  biomeName:'Mushroom woodland',
  score: 0,
  totalCoins: 18,
  health: 3,
  maxHealth:3,
  profile:defaultProfile(),
  challengeMode:'story',
  challengeText:'',
  canFight: false,
  hasBoss: false,
  bossAwake: false,
  bossDefeated: false,
  bossName: 'Mushroom King',
  bossPhase: 'Approaching',
  sneaking:false,detected:false,comboCount:0,comboReady:false,
  bossHP: 5,
  bossMaxHP: 5,
  levelStyle:'Classic adventure',
  missionProgress:'',
  goal: 'Collect every golden coin to open the garden gate.',
  progressCount: 0,
  totalStages: TOTAL_LEVELS,
  completedStages: [],
  stageNames: ['Golden Sprout Meadow'],
  powerStatus: '',
  dodgeReadyText: 'Dodge',
  wideView: false,
  muted: false,
  menuMode: 'menu',
  paused: true,
  won: false,
  modalIcon: '🌱',
  modalTitle: 'Claytopia Adventure',
  modalText:
    'Restore the Shattered Heart across ten chapters and 100 clay levels.',
  resumeLabel: 'Start campaign',
  newGameLabel: 'Free play',
  overlayVisible: true,
  wardrobeVisible: false,
  shopVisible: false,
  toastMessage: '',
  toastVisible: false,
  wardrobe: DEFAULT_WARDROBE,
  weaponLabel: WEAPON_INFO.sword.name,
  errorMessage: '',
};

export function App() {
  const worldRef = useRef<HTMLElement | null>(null);
  const engineRef = useRef<ClaytopiaEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [storeState, setStoreState] = useState<StoreState>(INITIAL_STORE_STATE);
  const [fatalError, setFatalError] = useState('');
  const [loadingArt,setLoadingArt]=useState(true);

  useEffect(() => {
    const container = worldRef.current;
    if (!container) return;

    let instance: ClaytopiaEngine | null = null;
    let cancelled=false;
    // StrictMode discards the first effect before this microtask runs.
    void Promise.resolve().then(async()=>{
      if(cancelled)return;
      const assets=await loadStudioAssets();
      if(cancelled)return;
      try {
        instance = new ClaytopiaEngine(container, {
          onHudChange: (snapshot) => setHud(snapshot),
          onStoreChange: (state) => setStoreState(state),
          onError: setFatalError,
          onLoading: setLoadingArt,
        },assets);
        engineRef.current = instance;
      } catch (error) {
        console.error('Game startup failed',error);
        setFatalError(
          'This game needs WebGL. Enable hardware acceleration or try another browser.',
        );
      } finally {
        setLoadingArt(false);
      }
    }).catch(error=>{
      if(cancelled)return;
      console.error('Studio asset preparation failed',error);
      setFatalError('Model loading failed. Try compatibility mode.');
      setLoadingArt(false);
    });

    return () => {
      cancelled=true;
      instance?.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleWardrobeChange = <K extends keyof WardrobeState>(
    key: K,
    value: WardrobeState[K],
  ) => {
    engineRef.current?.updateWardrobe(key, value);
  };

  const errorText = fatalError || hud.errorMessage;
  const isCompat = new URLSearchParams(window.location.search).get('compat') === '1';

  return (
    <>
      <main id="world" ref={worldRef} aria-label="Claytopia 3D game" />
      {hud.saveWarning&&<div role="status" className="save-warning">{hud.saveWarning}</div>}
      {loadingArt&&<div role="status" aria-live="polite" style={{position:'fixed',inset:0,zIndex:10000,display:'grid',placeItems:'center',background:'#203a34',color:'#fff4d7',fontWeight:700,fontSize:'1.2rem'}}>Loading Claytopia studio models…</div>}
      {hud.finale&&<section className={'result-shot '+hud.finale} aria-label="Cinematic">
        <div role="status"><small>{hud.stageName}</small>
        <strong>{hud.finale==='victory'?'Trail complete':hud.finale==='retry'?'Back to the trail':'Journey ended'}</strong></div>
        <button onClick={()=>engineRef.current?.endFinale()}>Skip ›</button>
      </section>}
      {!hud.storyScene&&!hud.finale&&<GameHud
        hud={hud}
        onSelectStage={(s) => engineRef.current?.selectStageFromDropdown(s)}
        onOpenShop={() => engineRef.current?.openShop()}
        onOpenWardrobe={() => engineRef.current?.showWardrobe()}
        onToggleView={() => engineRef.current?.toggleView()}
        onToggleSound={() => engineRef.current?.toggleSound()}
        onReset={() => engineRef.current?.restartCurrentLevel()}
        onPause={() => engineRef.current?.pause()}
        onTouchKey={(k, pressed, trigger) =>
          engineRef.current?.setTouchKey(k, pressed, trigger)
        }
        onJoystickMove={(x, z) => engineRef.current?.setJoystickVector(x, z)}
        onInteract={() => engineRef.current?.interact()}
        onTrack={(id,region)=>engineRef.current?.trackQuest(id,region)}
        onSkipTutorial={()=>engineRef.current?.tutorial(false)}
        onJournal={()=>engineRef.current?.toggleJournal()}
      />}
      {!loadingArt&&hud.overlayVisible&&!hud.storyScene&&!hud.finale&&<ModalOverlay
        hud={hud}
        onResume={() => engineRef.current?.handleResumeAction()}
        onOpenWardrobe={() => engineRef.current?.showWardrobe()}
        onOpenShop={() => engineRef.current?.openShop()}
        onSecondary={() => engineRef.current?.handleSecondaryModalAction()}
        onChallenge={(mode)=>engineRef.current?.startChallenge(mode)}
        onClaimDaily={()=>engineRef.current?.claimDaily()}
        onClaimTrophy={id=>engineRef.current?.collectTrophy(id)}
        onClaimMission={()=>engineRef.current?.claimMission()}
      />}
      {hud.storyScene&&<StoryOverlay scene={hud.storyScene} onNext={()=>engineRef.current?.advanceStory()} onSkip={()=>engineRef.current?.advanceStory(true)}/>}
      {hud.adventurePanel&&<AdventurePanel hud={hud} onClose={()=>engineRef.current?.toggleAdventure()} onCommand={(kind,id)=>engineRef.current?.adventureCommand(kind,id)}/>}
      {hud.wardrobeVisible&&<WardrobeModal
        visible={hud.wardrobeVisible}
        wardrobe={hud.wardrobe}
        profile={hud.profile}
        weaponLabel={hud.weaponLabel}
        storeState={storeState}
        onClose={() => engineRef.current?.hideWardrobe()}
        onTutorial={replay=>engineRef.current?.tutorial(replay)}
        onChange={handleWardrobeChange}
      />}
      {hud.shopVisible&&<ShopModal
        visible={hud.shopVisible}
        storeState={storeState}
        won={hud.won}
        menuMode={hud.menuMode}
        onClose={() => engineRef.current?.closeShop()}
      />}
      <div id="error" className="error">
        {errorText ? (
          <div>
            <p>{errorText}</p>
            {isCompat?<button className="primary" onClick={()=>window.location.reload()}>Reload game</button>:(
              <button
                className="primary"
                onClick={() => {
                  const url = new URL(window.location.href);
                  url.searchParams.set('compat', '1');
                  window.location.href = url.toString();
                }}
              >
                Retry compatibility mode
              </button>
            )}
          </div>
        ) : null}
      </div>
    </>
  );
}

export default App;
