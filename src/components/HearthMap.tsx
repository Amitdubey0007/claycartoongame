import {WORLD_MIN_X, WORLD_MIN_Z, WORLD_WIDTH, WORLD_DEPTH} from '../game/overworld';
import {stations, SKY} from '../game/villageWorld';
import type {HudSnapshot} from '../game/types';
import type {TrackQuest} from './FieldGuide';

export function HearthMap({hud, onTrack}: {hud: HudSnapshot; onTrack: TrackQuest}) {
  const world = hud.openWorld!,
    s = hud.profile.village;
  const x = world.x * WORLD_WIDTH + WORLD_MIN_X,
    z = world.z * WORLD_DEPTH + WORLD_MIN_Z;
  const flying = x < -98.5;
  const left = (x: number) => Math.max(3, Math.min(97, (flying ? (x + 133) / 36 : (x + 99) / 28) * 100)) + '%';
  const top = (z: number) => Math.max(4, Math.min(96, ((z + 12) / 24) * 100)) + '%';
  return (
    <>
      <div className="world-map-title">
        <strong>{flying ? 'Sky islands' : 'Hearthvale'}</strong>
        <small>{flying ? s.stars.length + '/3 fragments' : s.buildings.length + '/4 built'}</small>
      </div>
      <div className={'hearth-map' + (flying ? ' islands' : '')} aria-label="Local map">
        {flying
          ? SKY.map((q, i) => (
              <span key={q.name} title={q.name} style={{left: left(q.x), top: top(q.z)}}>
                {s.stars.includes(i) ? '✓' : i + 1}
              </span>
            ))
          : stations.map(({id, label}, i) => (
              <button
                key={id}
                disabled={hud.paused}
                aria-pressed={hud.trail?.choice === id}
                onClick={() => onTrack(id)}
                aria-label={'Track ' + label}
                className={'station station-' + i}
              >
                {label}
              </button>
            ))}
        <b className="map-player" aria-label="Your position" style={{left: left(x), top: top(z)}} />
      </div>
      <small className="world-map-legend">
        {flying ? 'Fly east to return home' : 'Tap a place to guide your compass'}
      </small>
    </>
  );
}
