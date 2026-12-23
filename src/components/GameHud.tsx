import { useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { HudSnapshot } from '../game/types';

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
}: GameHudProps) {
  const joystickRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const joyPointerRef = useRef<number | null>(null);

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

  const coinPct = hud.totalCoins > 0 ? (hud.score / hud.totalCoins) * 100 : 0;
  const bossPct = hud.bossMaxHP > 0 ? (hud.bossHP / hud.bossMaxHP) * 100 : 0;

  return (
    <div className="hud">
      <div className="top">
        <div className="brand">
          <div className="brand-icon">🌱</div>
          <div>
            <h1>Claytopia</h1>
            <div className="subtitle" id="stageName">
              {hud.stageName}
            </div>
          </div>
        </div>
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
            {'♡'.repeat(Math.max(0, 3 - hud.health))}
          </div>
        </div>
      </div>

      <div
        className="boss-hud"
        id="bossHud"
        hidden={!hud.hasBoss || !hud.bossAwake || hud.bossDefeated}
      >
        <span id="bossName">{hud.bossName}</span>
        <div id="bossPhase" className="boss-phase">
          {hud.bossPhase}
        </div>
        <div className="boss-track">
          <div
            className="boss-meter"
            id="bossMeter"
            style={{ width: `${bossPct}%` }}
          />
        </div>
      </div>

      <div className="objective">
        <small>Island quest</small>
        <div
          id="progress"
          style={{
            fontSize: 12,
            fontWeight: 900,
            color: '#8a6e35',
            marginBottom: 4,
          }}
        >
          {hud.progressCount} / {hud.totalStages} cleared
        </div>
        <div id="powerStatus" className="power-status">
          {hud.powerStatus}
        </div>
        <span id="goal">{hud.goal}</span>
      </div>

      <div
        className={`toast${hud.toastVisible ? ' show' : ''}`}
        id="toast"
        role="status"
      >
        {hud.toastMessage}
      </div>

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
            <kbd>SPACE</kbd> Jump
          </span>
          <span>
            <kbd>SHIFT</kbd> Run
          </span>
          <span id="attackHint" hidden={!hud.canFight}>
            <kbd>F</kbd> Attack
          </span>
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
          <select
            className="circle island-button"
            id="islandSwitch"
            aria-label="Choose level"
            value={String(hud.stage)}
            onChange={(e) => onSelectStage(Number(e.target.value))}
          >
            {hud.stageNames.map((name, idx) => {
              const num = idx + 1;
              const done = hud.completedStages.includes(num);
              return (
                <option key={num} value={String(num)}>
                  {done ? '✓ ' : ''}
                  {num} · {name}
                </option>
              );
            })}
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

        <div className="touchJump touch">
          <button
            className="attack sprint-touch"
            aria-label="Sprint"
            {...bindTouchButton('shift')}
          >
            RUN
          </button>
          <button
            className="attack dodge-touch"
            id="touchDodge"
            hidden={!hud.canFight}
            aria-label="Dodge"
            {...bindTouchButton('q')}
          >
            DODGE
          </button>
          <button
            className="attack"
            id="touchAttack"
            hidden={!hud.canFight}
            aria-label="Attack"
            {...bindTouchButton('f')}
          >
            HIT
          </button>
          <button className="jump" aria-label="Jump" {...bindTouchButton(' ')}>
            ↑
            <br />
            <small>JUMP</small>
          </button>
        </div>
      </div>
    </div>
  );
}
