import {TrophyCase} from './FieldGuide';
import {today} from '../game/progress';
import type { ChallengeMode,HudSnapshot } from '../game/types';

interface ModalOverlayProps {
  hud: HudSnapshot;
  onResume: () => void;
  onOpenWardrobe: () => void;
  onOpenShop: () => void;
  onSecondary: () => void;
  onChallenge:(mode:ChallengeMode)=>void;
  onClaimDaily:()=>void;
  onClaimTrophy:(id:string)=>void;
  onClaimMission:()=>void;
}

export function ModalOverlay({
  hud,
  onResume,
  onOpenWardrobe,
  onOpenShop,
  onSecondary,
  onChallenge,onClaimDaily,onClaimMission,onClaimTrophy,
}: ModalOverlayProps) {
  return (
    <div
      id="overlay"
      className={`overlay${hud.overlayVisible ? '' : ' hidden'}`}
    >
      <div className={`modal${hud.menuMode==='menu' ? ' expanded-menu' : ''}`}>
        <span className="emoji" id="modalIcon">
          {hud.modalIcon}
        </span>
        <h2 id="modalTitle">{hud.modalTitle}</h2>
        <p id="modalText">{hud.modalText}</p>
        {hud.menuMode==='menu' && <div className="explorer-summary">
          <span><b>{hud.profile.coins}</b> explorer coins</span><span>Rank <b>{1+Math.floor(hud.profile.xp/100)}</b></span>
          <span><b>{hud.progressCount}/{hud.totalStages}</b> complete</span>
        </div>}
        {hud.menuMode==='menu'&&<button className="primary open-world-start" onClick={()=>onChallenge('overworld')}>Explore open world<span>12 connected kingdoms · no level gates</span></button>}
        <button className="primary" id="resume" onClick={onResume}>
          {hud.resumeLabel}
        </button>
        {hud.menuMode!=='intro'&&<>
          {hud.lastSeal&&hud.menuMode!=='menu'&&<div className="seal-notice">Guardian seal · {hud.lastSeal}</div>}
          <TrophyCase key={hud.menuMode} hud={hud} onClaim={onClaimTrophy}/>
        </>}
        <button
          className="secondary"
          id="menuCustomize"
          onClick={onOpenWardrobe}
        >
          Wardrobe &amp; settings
        </button>
        <button className="secondary" id="menuShop" onClick={onOpenShop}>
          Clay shop &amp; rewards
        </button>
        {hud.menuMode==='menu' && <>
          <div className="menu-challenges">
            <h3>Challenge modes</h3>
            <div className="challenge-grid">
              {[['trial','Time trial','100 seconds'],['treasure','Treasure hunt','Find 3 emeralds'],['bossRush','Boss rush','10 guardians'],['survival','Survival','Enemy waves'],['endless','Endless','Level streak']].map(([id,title,detail])=><button key={id} className="challenge-card" onClick={()=>onChallenge(id as ChallengeMode)}><b>{title}</b><small>{detail}</small></button>)}
            </div>
          </div>
          <div className="daily-panel">
            <div><b>Explorer journal</b><small>Daily mission: {Math.min(hud.profile.dailyCoins,15)}/15 coins · {Math.min(hud.profile.dailyKills,5)}/5 enemies</small><small>Each campaign coin and enemy pays once per day (UTC). Replays still count toward level goals.</small></div>
            <button className="secondary" disabled={hud.profile.dailyRewardDate===today()} onClick={onClaimDaily}>{hud.profile.dailyRewardDate===today()?'Daily reward claimed':'Claim daily +20'}</button>
            <button className="secondary" disabled={hud.profile.missionClaimDate===today()||hud.profile.dailyCoins<15||hud.profile.dailyKills<5} onClick={onClaimMission}>{hud.profile.missionClaimDate===today()?'Mission claimed':'Claim mission +40'}</button>
            <small>Best: Survival {hud.profile.bestSurvival} · Boss rush {hud.profile.bestBossRush}/10 · Endless {hud.profile.bestEndless}</small>
          </div>
        </>}
        <button className="secondary" id="newGame" onClick={onSecondary}>
          {hud.newGameLabel}
        </button>
      </div>
    </div>
  );
}
