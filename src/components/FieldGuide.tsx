import {CAVE_CHARMS,cacheId} from '../game/caveTreasure';
import {useState} from 'react';
import {DIFFICULTIES, difficultyFor, trophyBook} from '../game/fieldGuide';
import type {HudSnapshot, WorldSpec} from '../game/types';
import {REGION_PLANS} from '../game/overworld';

export type TrackQuest = (id: string, region?: WorldSpec['theme']) => void;

export function Compass({hud, onTrack, onSkip}: {hud: HudSnapshot; onTrack: TrackQuest; onSkip: () => void}) {
  const {trail, lesson} = hud;
  if (!trail && !lesson) return null;
  return (
    <div className="field-guide">
      {trail && (
        <div className="trail">
          <svg viewBox="-32 -32 64 64" aria-hidden="true" className="trail-dial">
            <circle r="30" fill="#123e39" stroke="#d69844" strokeWidth="3" />
            <circle r="21" fill="#285c51" stroke="#539075" />
            <path d="M0 -21V21 M-21 0H21" stroke="#539075" strokeDasharray="2 3" />
            {trail.dots.map(({x, y, kind}, i) =>
              kind === 'coin' ? (
                <circle key={i} cx={x} cy={y} r="1.9" fill="#ffd165" />
              ) : (
                <path key={i} transform={`translate(${x},${y})`} d="M0 -3 3 0 0 3 -3 0Z" fill="#ff8272" />
              ),
            )}
            <circle r="3" fill="#fffce3" stroke="#183732" />
            {trail.searching ? (
              <text y="9" textAnchor="middle" fontSize="26" fontWeight="900" fill="#ffdd75" stroke="#123e39">?</text>
            ) : trail.distance > 0.45 ? (
              <path
                transform={`rotate(${trail.angle})`}
                d="M0 -30 7 -17 0 -20 -7 -17Z"
                fill="#ffdd75"
                stroke="#4f3918"
                strokeWidth="1.4"
              />
            ) : (
              <circle r="7" fill="none" stroke="#ffdd75" strokeWidth="2" />
            )}
          </svg>
          <div>
            <strong>
              {trail.label}{!trail.searching && (' · ' + (trail.distance < 0.5 ? 'Here' : Math.round(trail.distance) + ' m'))}
            </strong>
            <select
              aria-label="Track objective"
              value={trail.choice}
              onChange={(e) => {
                e.currentTarget.blur();
                onTrack(e.target.value);
              }}
            >
              <option value="auto">Auto track</option>
              {trail.options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
      {lesson && (
        <div className="lesson" aria-live="polite">
          <div>
            <b>
              Training · {lesson.done}/{lesson.total}
            </b>
            <button onClick={onSkip}>Skip</button>
          </div>
          <strong>{lesson.title}</strong>
          <span>{lesson.detail}</span>
          {['talk', 'coin'].includes(lesson.id) && (
            <button onClick={() => onTrack(lesson.id === 'talk' ? 'cave' : 'coin')}>
              Track {lesson.id === 'talk' ? 'guide' : 'coin'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function TrophyCase({hud, onClaim}: {hud: HudSnapshot; onClaim: (id: string) => void}) {
  const caches=hud.profile.caveCaches;
  const charms=REGION_PLANS.filter(r=>caches.includes(cacheId(r.theme))).map(r=>CAVE_CHARMS[r.theme]);
  const {entries, seals, earned, total, ready} = trophyBook(hud.profile);
  const [showSeals, setShowSeals] = useState(seals.some((s) => s.earned && !s.claimed));
  const available = seals.filter((s) => s.earned && !s.claimed).length;
  const difficulty = difficultyFor(hud.challengeMode, hud.wardrobe.difficulty);
  return (
    <details className="trophy-case">
      <summary>
        <span>
          Trophies · {earned}/{total}
        </span>
        <span aria-live="polite">{ready ? ready + ' to claim' : 'View collection'}</span>
      </summary>
      <small>Cave chests · {caches.length}/112 · Kingdom charms · {charms.length}/12</small>
      {charms.length>0&&<small>{charms.join(' · ')}</small>}
      <div className="book-tabs">
        <button aria-pressed={!showSeals} onClick={() => setShowSeals(false)}>
          Badges {ready > available && '· ' + (ready - available)}
        </button>
        <button aria-pressed={showSeals} onClick={() => setShowSeals(true)}>
          Seals {available > 0 && '· ' + available}
        </button>
      </div>
      <small>
        {hud.profile.coins} coins · {hud.profile.xp} XP
        {hud.menuMode !== 'menu' && ' · ' + DIFFICULTIES[difficulty].name}
      </small>
      {showSeals && (
        <p>Defeat a guardian in each kingdom. Each seal gives 3 crafting materials and 15 XP once.</p>
      )}
      <ul>
        {(showSeals ? seals : entries).map((t) => {
          const full = 'material' in t && (hud.profile.adventure?.materials[t.material] ?? 0) > 9996;
          return (
            <li key={t.id} className={t.earned ? 'earned' : ''}>
              <i aria-hidden="true">{t.earned ? '★' : '◇'}</i>
              <div>
                <strong>{t.name}</strong>
                <small>
                  {'coins' in t
                    ? t.detail + ' · ' + t.progress + '/' + t.goal + ' · +' + t.coins + ' coins'
                    : REGION_PLANS.find((r) => r.theme === t.theme)?.name + ' · +3 ' + t.material}
                </small>
              </div>
              {t.earned && !t.claimed ? (
                <button disabled={full} aria-label={'Claim ' + t.name} onClick={() => onClaim(t.id)}>
                  {full ? 'Bag full' : 'Claim'}
                </button>
              ) : (
                <span>{t.claimed ? 'Claimed' : 'Locked'}</span>
              )}
            </li>
          );
        })}
      </ul>
    </details>
  );
}
