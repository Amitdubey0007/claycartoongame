import {HearthMap} from './HearthMap';
import {Compass,type TrackQuest} from './FieldGuide';
import { useEffect,useMemo,useRef,useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {LEVELS_PER_CHAPTER,STORY_TITLES,TOTAL_LEVELS} from '../game/constants';
import type { HudSnapshot } from '../game/types';
import {OPEN_WORLD_STAGE,REGION_PLANS,WORLD_MIN_X,WORLD_MIN_Z,WORLD_WIDTH,WORLD_DEPTH} from '../game/overworld';
import {ABILITIES,abilityUnlocked} from '../game/discovery';
import {ENVIRONMENT} from '../game/environment';

interface GameHudProps {
  hud: HudSnapshot;
  onSelectStage: (stage: number) => void;
  onOpenShop: () => void;
  onOpenWardrobe: () => void;
  onToggleView: () => void;
  onToggleSound: () => void;
  onReset: () => void;
  onPause: () => void;
  onTouchKey: (key: string, pressed: boolean, trigger?: boolean) => void;
  onJoystickMove: (x: number, z: number) => void;
  onJournal:()=>void;
  onTrack:TrackQuest;
  onSkipTutorial:()=>void;
  onInteract: () => void;
}

export function GameHud({
  hud,
  onSelectStage,
  onOpenShop,
  onOpenWardrobe,
  onToggleView,
  onToggleSound,
  onReset,
  onPause,
  onTouchKey,
  onJoystickMove,
  onInteract,onJournal,onTrack,onSkipTutorial,
}: GameHudProps) {
  const [toolsOpen,setToolsOpen]=useState(false);
  useEffect(()=>setToolsOpen(false),[hud.stage,hud.paused]);
  const [details,setDetails]=useState(false);
  useEffect(()=>setDetails(false),[hud.stage,hud.discovery?.vault]);
  const cave=hud.expedition?.inside&&!hud.discovery?.vault?hud.expedition:undefined;
  const room=cave?.room;
  const nearby=hud.adventure?.mount?'':hud.village?.action||hud.adventure?.action||hud.discovery?.action||hud.expedition?.action;
  const journal=!!hud.journalVisible;
  const joystickRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const joyPointerRef = useRef<number | null>(null);

  useEffect(()=>{
    if(!hud.paused)return;
    const id=joyPointerRef.current,el=joystickRef.current;
    joyPointerRef.current=null;
    if(id!==null&&el?.hasPointerCapture(id))el.releasePointerCapture(id);
    if(knobRef.current)knobRef.current.style.transform='translate(0,0)';
  },[hud.paused]);

  const updateJoystick = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = joystickRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - (r.left + r.width / 2)) / (r.width * 0.38);
    const z = (e.clientY - (r.top + r.height / 2)) / (r.height * 0.38);
    const l = Math.max(1, Math.hypot(x, z));
    const nx = x / l;
    const nz = z / l;
    onJoystickMove(nx, nz);
    if (knobRef.current) {
      knobRef.current.style.transform = `translate(${nx * 31}px,${nz * 31}px)`;
    }
  };

  const resetJoystick = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerId === joyPointerRef.current) {
      joyPointerRef.current = null;
      onJoystickMove(0, 0);
      if (knobRef.current) {
        knobRef.current.style.transform = 'translate(0,0)';
      }
    }
  };

  const bindTouchButton = (key: string) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      onTouchKey(key, true, true);
    },
    onPointerUp: () => onTouchKey(key, false),
    onPointerCancel: () => onTouchKey(key, false),
    onLostPointerCapture: () => onTouchKey(key, false),
  });

  const levelOptions=useMemo(()=>Array.from({length:Math.ceil(hud.stageNames.length/LEVELS_PER_CHAPTER)},(_,chapter)=>
              <optgroup key={chapter} label={`Chapter ${chapter+1} · ${STORY_TITLES[chapter]||''}`}>
                {hud.stageNames.slice(chapter*LEVELS_PER_CHAPTER,(chapter+1)*LEVELS_PER_CHAPTER).map((name,idx)=>{
                  const num=chapter*LEVELS_PER_CHAPTER+idx+1;
                  return <option key={num} value={String(num)}>{hud.completedStages.includes(num)?'✓ ':''}{num} · {name}</option>;
                })}
              </optgroup>),[hud.stageNames,hud.completedStages]);
  const cds=hud.cooldowns;
  const status=(label:string,t=0)=>t>0?t.toFixed(1)+'s':label;
  const coinPct = hud.totalCoins > 0 ? (hud.score / hud.totalCoins) * 100 : 0;
  const mainBoss=hud.hasBoss&&hud.bossAwake&&!hud.bossDefeated;
  const mini=mainBoss?undefined:hud.miniBoss;
  const bossPct = mini?mini.hp/mini.maxHP*100:hud.bossMaxHP > 0 ? (hud.bossHP / hud.bossMaxHP) * 100 : 0;

  return (
    <div className="hud" data-indoor={hud.expedition?.inside||undefined}>
      {hud.discovery?.diving&&<div className="underwater-veil" aria-hidden="true"/>}
      {!hud.paused&&hud.feedback&&<div key={hud.feedback.serial}
        className={'impact-label '+hud.feedback.kind} aria-live="polite">{hud.feedback.label}</div>}
      <div className="top">
        {cave?<section className="cave-panel" aria-label="Cave objective">
          <small>{room?.opened?'Treasure collected':'Secret cave'}</small>
          <strong id="stageName">{cave.title}</strong>
          <p>{cave.text}</p>
          {room&&<div className="cave-bearing">
            <svg viewBox="0 0 32 32" aria-hidden="true" style={{transform:'rotate('+room.angle+'rad)'}}>
              <path d="M16 4 26 26 16 21 6 26Z" fill="currentColor"/>
            </svg>
            <span>{room.label}</span><b>{Math.max(1,Math.round(room.distance))} m</b>
          </div>}
          {!hud.paused&&cave.action&&<button className="expedition-action" onClick={onInteract}><kbd>R</kbd> {cave.action}</button>}
        </section>:<div className="brand">
          <div className="brand-icon">🌱</div>
          <div>
            <h1>Claytopia</h1>
            <div className="subtitle" id="stageName">
              {hud.village?.home?hud.village.area:hud.stageName}
            </div>
            {hud.climateLabel&&<div className="climate-label">{hud.climateLabel}{hud.scaled?' · Auto '+hud.renderTier:''}</div>}
          </div>
        </div>}
        <div className="coinpanel">
          <div className="coinline">
            <b>
              <span className="coin" />
              <span id="count">{hud.score}</span>
              <span style={{ fontSize: 17, color: '#9c8b65' }}>
                {' '}
                / <span id="total">{hud.totalCoins}</span>
              </span>
            </b>
            <span style={{ fontSize: 12, fontWeight: 900 }}>COINS</span>
          </div>
          <div className="track">
            <div id="bar" style={{ width: `${coinPct}%` }} />
          </div>
          <div className="hearts" id="hearts" hidden={!hud.canFight}>
            {'♥'.repeat(Math.max(0, hud.health))}
            {'♡'.repeat(Math.max(0, hud.maxHealth - hud.health))}
          </div>
        </div>
      </div>

      <div
        className="boss-hud"
        id="bossHud"
        hidden={!mainBoss&&!mini}
      >
        <span id="bossName">{mini?mini.name:hud.bossName}</span>
        <div id="bossPhase" className="boss-phase">
          {mini?mini.phase:hud.bossPhase}
        </div>
        <div className="boss-track">
          <div
            className="boss-meter"
            id="bossMeter"
            style={{ width: `${bossPct}%` }}
          />
        </div>
      </div>

      {!cave&&<div className={'objective'+(details?' expanded':'')}>
        <div className="compact-quests">
          <button aria-expanded={details} onClick={()=>setDetails(!details)}>
            {details?'Hide details ▴':hud.village?.home?'Village details ▾':'Quest details ▾'}
          </button>
          {!hud.paused&&!details&&nearby&&<button className="quick-act" onClick={onInteract}>{nearby}</button>}
          {!details&&hud.discovery?.canDive&&<button className="quick-act" onClick={()=>onTouchKey('x',true,true)}>{hud.discovery.diving?'Surface · '+Math.ceil(hud.discovery.air??0)+'s':'Dive'}</button>}
        </div>
        <Compass hud={hud} onTrack={onTrack} onSkip={onSkipTutorial}/>
        {hud.village&&(hud.village.home||hud.village.raid||hud.trail?.choice==='village')&&
          <div className="hearth-note">
            <strong>{hud.village.home?hud.village.area:hud.village.raid?'Kingdom rescue':'Find Hearthvale'}</strong>
            {hud.village.home&&details&&<span>{hud.profile.village.berries} berries · {hud.profile.village.fish} fish · Bond {hud.profile.village.bond}/6 · {hud.profile.village.stars.length}/3 fragments</span>}
            <span>{hud.village.home?hud.village.hint:hud.village.raid||hud.village.hint}</span>
            {!hud.paused&&hud.village.action&&<button className="expedition-action" onClick={onInteract}><kbd>R</kbd> {hud.village.action}</button>}
          </div>}
        {!hud.village?.home&&<div className="quest-details">
        <small>{hud.challengeText||hud.biomeName}</small>
        <div
          id="progress"
          style={{
            fontSize: 12,
            fontWeight: 900,
            color: '#8a6e35',
            marginBottom: 4,
          }}
        >
          {hud.progressCount} / {hud.totalStages} cleared · {hud.profile.coins} coins
        </div>
        <div id="powerStatus" className="power-status">
          {hud.powerStatus}
          {hud.canFight&&(hud.sneaking||hud.detected||hud.comboCount>0)&&<div className="combat-status"><span>{hud.sneaking?(hud.detected?"Sneaking · alerted":"Sneaking · hidden"):hud.detected?"Alerted":""}</span>{hud.comboCount>0&&<strong>{hud.comboReady?"HEAVY FINISHER READY":hud.comboCount+" HIT COMBO"}</strong>}</div>}
        </div>
        <div style={{fontWeight:900,color:"#68492e",marginBottom:4}}>{hud.levelStyle}{hud.missionProgress?" · "+hud.missionProgress:""}</div>
        <span id="goal">{hud.goal}</span>
        {hud.expedition&&<div className="expedition-card">
          <strong>{hud.expedition.title}</strong>
          <span>{hud.expedition.text}</span>
          {!hud.paused&&hud.expedition.action&&<button className="expedition-action" onClick={onInteract}><kbd>R</kbd> {hud.expedition.action}</button>}
        </div>}
        {hud.discovery&&<div className="discovery-card">
          <div className="discovery-heading"><strong>{hud.discovery.title}</strong><button className="journal-toggle" onClick={onJournal} aria-expanded={journal}>Journal {journal?'▴':'▾'}</button></div>
          <span>{hud.discovery.detail}</span>
          {hud.discovery.marker&&hud.openWorld&&<small>Map marker · {Math.round(Math.hypot(hud.discovery.marker.x-(WORLD_MIN_X+hud.openWorld.x*WORLD_WIDTH),hud.discovery.marker.z-(WORLD_MIN_Z+hud.openWorld.z*WORLD_DEPTH)))}m</small>}
          {(!hud.paused&&hud.discovery.action)&&<button className="expedition-action" onClick={onInteract}><kbd>R</kbd> {hud.discovery.action}</button>}
          {hud.discovery.canDive&&<button className="expedition-action dive-command" onClick={()=>onTouchKey('x',true,true)}><kbd>X</kbd> {hud.discovery.diving?'Surface':'Dive'}</button>}
          {hud.discovery.diving&&<div className="air-meter" role="meter" aria-label="Air remaining" aria-valuemin={0} aria-valuemax={hud.discovery.airMax??16} aria-valuenow={hud.discovery.air??0}><span>Air {Math.ceil(hud.discovery.air??0)}s</span><i style={{width:`${100*(hud.discovery.air??0)/(hud.discovery.airMax??16)}%`}}/></div>}
        </div>}
        </div>}
        {!details&&<div className="quick-progress">
          {hud.expedition?.hint&&hud.trail?.choice==='cave'&&<span>{hud.expedition.hint}</span>}
          {hud.challengeMode!=='overworld'&&hud.challengeText&&<span>{hud.challengeText}</span>}
          {hud.missionProgress&&hud.challengeMode!=='overworld'&&<span>{hud.missionProgress}</span>}
          {hud.discovery?.vault&&<span>{hud.discovery.detail}</span>}
          {hud.comboReady&&<span>Heavy finisher ready</span>}
        </div>}
      </div>}

      {journal&&hud.discovery&&<div className="journal-scrim"><aside className="adventure-journal" aria-label="Adventure journal">
        <header><h2>Explorer journal</h2><button onClick={onJournal} aria-label="Close journal">×</button></header>
        <p>{hud.discovery.clue}</p>
        <div className="discovery-totals"><span><b>{hud.discovery.maps}/12</b> maps</span><span><b>{hud.discovery.treasures}/12</b> treasures</span><span><b>{hud.discovery.vaults}/12</b> vaults</span></div>
        <h3>Abilities</h3>
        {ABILITIES.map(a=><div key={a.id} className="ability-row"><div><strong>{a.name}</strong><small>{a.description}</small></div><span className={abilityUnlocked(hud.profile.discovery,a.id)?'ability-on':''}>{abilityUnlocked(hud.profile.discovery,a.id)?'Unlocked':a.requirement+' vaults'}</span></div>)}
      </aside></div>}
      {!cave&&hud.openWorld&&<div className="world-map" aria-label="Open world region map">
        {hud.village?.home?<HearthMap hud={hud} onTrack={onTrack}/>:<>
        <div className="world-map-title"><strong>World map</strong><small>{hud.openWorld.visited.length}/12 discovered</small></div>
        <div className="world-map-grid">
          {REGION_PLANS.map(r=>{
            const current=hud.openWorld!.region===r.theme,visited=hud.openWorld!.visited.includes(r.theme),boss=hud.openWorld!.bosses.includes(r.theme),quest=hud.openWorld!.quests.includes(r.theme);
            return <button key={r.theme} disabled={hud.paused}
              aria-label={'Pin '+r.name} aria-pressed={hud.trail?.choice==='pin'&&hud.trail.label===r.name}
              onClick={()=>onTrack('pin',r.theme)} className={`world-map-region${current?' current':''}${visited?' visited':''}`} style={{background:'#'+ENVIRONMENT[r.theme].top.toString(16).padStart(6,'0')}} title={`${r.name}${boss?' · Guardian defeated':''}${quest?' · Cave complete':''}`}><span>{r.name.split(' ')[0]}</span><small>{boss?'★':''}{quest?'◆':''}</small></button>;
          })}
          {hud.discovery?.marker&&<span className="map-discovery" aria-label="Treasure map destination" style={{left:`${(hud.discovery.marker.x-WORLD_MIN_X)/WORLD_WIDTH*100}%`,top:`${(hud.discovery.marker.z-WORLD_MIN_Z)/WORLD_DEPTH*100}%`}}/>}
          {hud.adventure?.trader&&<span className="map-trader" title="Regional trader" style={{left:`${(hud.adventure.trader.x-WORLD_MIN_X)/WORLD_WIDTH*100}%`,top:`${(hud.adventure.trader.z-WORLD_MIN_Z)/WORLD_DEPTH*100}%`}}/>}
          {hud.adventure?.marker&&<span className="map-adventure" title='World event destination' style={{left:`${(hud.adventure.marker.x-WORLD_MIN_X)/WORLD_WIDTH*100}%`,top:`${(hud.adventure.marker.z-WORLD_MIN_Z)/WORLD_DEPTH*100}%`}}/>}
          {hud.trail&&!hud.trail.searching&&hud.trail.x>=WORLD_MIN_X&&<span className="map-target" title={hud.trail.label} style={{left:`${(hud.trail.x-WORLD_MIN_X)/WORLD_WIDTH*100}%`,top:`${(hud.trail.z-WORLD_MIN_Z)/WORLD_DEPTH*100}%`}}/>}
          <span className="map-player" aria-label="Your position" style={{left:`${Math.max(0,Math.min(100,hud.openWorld.x*100))}%`,top:`${Math.max(0,Math.min(100,hud.openWorld.z*100))}%`}}/>
        </div>
        <small className="world-map-legend">Tap to pin · ★ guardian · ◆ cave · ◎ target</small></>}
      {hud.adventure&&!hud.overlayVisible&&!hud.adventurePanel&&<div className="adventure-quick">
        <div className="adventure-quick-buttons">{hud.village&&<button aria-pressed={hud.trail?.choice==='village'} onClick={()=>onTrack(hud.trail?.choice==='village'?'auto':'village')}>Village</button>}<button onClick={()=>onTouchKey('i',true,true)} disabled={!!hud.adventure.mount}><kbd>I</kbd> Pack</button><button onClick={()=>onTouchKey('m',true,true)}><kbd>M</kbd> {hud.adventure.mount?'Dismount':'Ride'}</button></div>
        {hud.adventure.mount?<div className="mount-status"><strong>{hud.adventure.mount} · {hud.adventure.altitude.toFixed(1)}m altitude</strong><div>{hud.adventure.mount!=='beetle'&&<><button {...bindTouchButton(' ')}>↑ Fly</button><button {...bindTouchButton('z')}>↓ Land</button></>}</div></div>:<>{hud.adventure.action&&<button className="adventure-near" onClick={onInteract}><kbd>R</kbd> {hud.adventure.action}</button>}{hud.adventure.event&&!hud.village?.home&&<div className="world-event"><strong>{hud.adventure.event.title} · {hud.adventure.event.remaining}s</strong><small>{hud.adventure.event.detail} ({hud.adventure.event.count}/3) · {hud.adventure.marker&&Math.round(Math.hypot(hud.adventure.marker.x-(WORLD_MIN_X+hud.openWorld!.x*WORLD_WIDTH),hud.adventure.marker.z-(WORLD_MIN_Z+hud.openWorld!.z*WORLD_DEPTH)))}m</small></div>}</>}
      </div>}
      </div>}
      <div
        className={`toast${hud.toastVisible ? ' show' : ''}`}
        id="toast"
        role="status"
      >
        {hud.toastMessage}
      </div>

      {!!cds&&cds.counter>0&&!hud.paused&&<div className="counter-ready">
        COUNTER +2 <span style={{transform:'scaleX('+Math.min(1,cds.counter/1.6)+')'}}/>
      </div>}
      <div className="bottom">
        <div className="controls">
          <span className="mouseHint">
            <kbd>Drag</kbd> Camera
          </span>
          <span>
            <kbd>W</kbd>
            <kbd>A</kbd>
            <kbd>S</kbd>
            <kbd>D</kbd> Move
          </span>
          <span>
            <kbd>SPACE</kbd> Double jump
          </span>
          <span>
            <kbd>SHIFT</kbd> Run
          </span>
          {(hud.expedition||hud.discovery)&&<span><kbd>R</kbd> Interact</span>}{hud.discovery?.canDive&&<span><kbd>X</kbd> Dive / surface</span>}
          {hud.canFight&&<span><kbd>C</kbd> Sneak · <kbd>F F G</kbd> Combo</span>}
          <span id="attackHint" hidden={!hud.canFight}>
            <kbd>F</kbd> Hit <kbd>G</kbd> Heavy
          </span>
          <span hidden={!hud.canFight}><kbd>E</kbd> {status('Skill',cds?.skill)} <kbd>CTRL</kbd> {status('Block · tap before hit to parry',cds?.guard)}</span>
          <span id="dodgeHint" hidden={!hud.canFight}>
            <kbd>Q</kbd> <span id="dodgeReady">{hud.dodgeReadyText}</span>
          </span>
        </div>

        <div className="touch">
          <div
            ref={joystickRef}
            id="joystick"
            className="joystick"
            aria-label="Movement joystick"
            onPointerDown={(e) => {
              e.preventDefault();
              if(hud.paused||joyPointerRef.current!==null)return;
              joyPointerRef.current = e.pointerId;
              e.currentTarget.setPointerCapture(e.pointerId);
              updateJoystick(e);
            }}
            onPointerMove={(e) => {
              if (e.pointerId === joyPointerRef.current) updateJoystick(e);
            }}
            onPointerUp={resetJoystick}
            onPointerCancel={resetJoystick}
            onLostPointerCapture={resetJoystick}
          >
            <div ref={knobRef} id="joystickKnob" className="joystick-knob" />
          </div>
        </div>

        <div className="buttons">
          <button type="button" className="circle tool-toggle" aria-expanded={toolsOpen} aria-controls="play-tools" onClick={()=>setToolsOpen(!toolsOpen)}>
            {toolsOpen?'Close':'Tools'}
          </button>
          <div className="play-tools" id="play-tools" data-open={toolsOpen}
            onClick={e=>{if((e.target as Element).closest('button'))setToolsOpen(false);}}>
          <select
            className="circle island-button"
            id="islandSwitch"
            aria-label="Choose level"
            value={String(hud.stage)}
            onChange={(e) => {e.currentTarget.blur();setToolsOpen(false);onSelectStage(Number(e.target.value));}}
          >
            <option value={String(OPEN_WORLD_STAGE)}>Open world · 12 regions</option>
            {hud.stage===TOTAL_LEVELS+1&&<option value={String(hud.stage)}>Survival arena</option>}
            {levelOptions}

          </select>
          <button
            className="circle"
            id="shopOpen"
            title="Clay shop"
            aria-label="Clay shop"
            onClick={onOpenShop}
          >
            🛍
          </button>
          <button
            className="circle"
            id="customize"
            title="Customize explorer"
            aria-label="Customize explorer"
            onClick={onOpenWardrobe}
          >
            ✦
          </button>
          <button
            className="circle"
            id="view"
            title="Toggle third-person / overview (V)"
            aria-label="Toggle camera view"
            onClick={onToggleView}
          >
            {hud.wideView ? '⌕' : '◉'}
          </button>
          <button
            className="circle"
            id="sound"
            title="Toggle sound"
            aria-label="Toggle sound"
            aria-pressed={hud.muted}
            onClick={onToggleSound}
          >
            {hud.muted ? '♩' : '♪'}
          </button>
          <button
            className="circle"
            id="reset"
            title="Restart"
            aria-label="Restart"
            onClick={onReset}
          >
            ↻
          </button>
          </div>
          <button
            className="circle"
            id="pause"
            title="Pause"
            aria-label="Pause"
            onClick={onPause}
          >
            Ⅱ
          </button>
        </div>

        <div className={'touchJump touch'+(hud.canFight?' fighting':'')}>
          <button
            className="attack sprint-touch"
            aria-label="Sprint"
            {...bindTouchButton('shift')}
          ><svg className="action-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6l6 6-6 6M13 6l6 6-6 6"/></svg>
            RUN
          </button>
          <button
            className={'attack dodge-touch'+(cds?.dodge?' cooling':'')}
            id="touchDodge"
            hidden={!hud.canFight}
            aria-label="Dodge"
            {...bindTouchButton('q')}
          ><svg className="action-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11a8 8 0 1 1 2 7M3 5v7h7"/></svg>
            {status('DODGE',cds?.dodge)}
          </button>
          <button
            className={'attack'+(cds?.counter?' primed':'')}
            id="touchAttack"
            hidden={!hud.canFight}
            aria-label="Attack"
            {...bindTouchButton('f')}
          ><svg className="action-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l6-6m-4-3 7 7M9 12l8-9h4v4l-9 8"/></svg>
            HIT
          </button>
          <div className="extra-touch">
            <button className="attack" hidden={!hud.canFight} aria-label="Heavy attack" {...bindTouchButton('g')}><svg className="action-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l10-10M7 7l6-5 9 9-5 6z"/></svg>HEAVY</button>
            <button className={'attack skill-touch'+(cds?.skill?' cooling':'')} hidden={!hud.canFight} aria-label="Special power"  {...bindTouchButton('e')}><svg className="action-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2 4 14h7l-1 8 10-13h-7z"/></svg>{status('SKILL',cds?.skill)}</button>
            <button className={'attack guard-touch'+(cds?.guard?' cooling':'')} hidden={!hud.canFight} aria-label="Block"  {...bindTouchButton('control')}><svg className="action-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 5v6q0 7 8 11 8-4 8-11V5z"/></svg>{status('BLOCK',cds?.guard)}</button>
            <button className={"attack sneak-touch"+(hud.sneaking?" active":"")} hidden={!hud.canFight} aria-label="Toggle sneak" aria-pressed={hud.sneaking} {...bindTouchButton('c')}><svg className="action-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12Q12 0 22 12 12 24 2 12M4 20 20 4"/></svg>SNEAK</button>
          </div>
          <button className="jump" aria-label="Jump" {...bindTouchButton(' ')}><svg className="action-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l8-8 8 8M12 6v14"/></svg>

            <small>JUMP</small>
          </button>
        </div>
      </div>
    </div>
  );
}
