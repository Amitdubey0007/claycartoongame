import {
  canShape,
  dragonHeight,
  dragonNames,
  dragonStage,
  feedCost,
  LEGENDS,
  petMove,
  PLANS,
  plots,
  supplies,
  weapons,
} from '../game/village';
import type {HudSnapshot} from '../game/types';

export function VillagePanel({
  hud,
  onCommand,
}: {
  hud: HudSnapshot;
  onCommand: (action: string, id: string) => void;
}) {
  const v = hud.village;
  if (!v) return null;
  const s = hud.profile.village,
    stage = dragonStage(s.bond),
    saved = s.rescued.includes(hud.profile.openWorld.region);
  const pet = petMove(hud.wardrobe.pet, s.bond);
  const forge = (
    <section>
      <h3>
        Star forge · {s.stars.length}/3 fragments · {s.opals.length} opals
      </h3>
      {!v.atForge && (
        <p className="adventure-hint">
          Collect fragments on the western islands. Defeat a mini-boss for one opal per kingdom. Shape weapons
          at the northwest forge in Hearthvale.
        </p>
      )}
      {weapons.map((id) => {
        const item = LEGENDS[id],
          owned = s.legends.includes(id),
          equipped = hud.wardrobe.weapon === id;
        return (
          <div className="adventure-item" key={id}>
            <div>
              <strong>{item.name}</strong>
              <small>{item.detail}</small>
              <small>{owned ? 'Forged' : item.cost}</small>
            </div>
            <button
              disabled={owned ? equipped : !v.atForge || !canShape(s, id)}
              onClick={() => onCommand(owned ? 'equip' : 'shape', id)}
            >
              {owned ? (equipped ? 'Equipped' : 'Equip') : 'Shape'}
            </button>
          </div>
        );
      })}
    </section>
  );
  return (
    <div className="hearth-journal">
      {v.atForge && forge}
      <div className="hearth-banner">
        <div>
          <small>WHISPERWOOD · WEST BRIDGE</small>
          <h3>Hearthvale</h3>
        </div>
        <button onClick={() => onCommand('track', 'village')}>Track village</button>
        <span>{s.buildings.length}/4 built</span>
        <span>{s.berries} berries</span>
        <span>{s.fish} fish</span>
      </div>
      <p className="adventure-hint">
        {s.parcel
          ? 'Face a flag from the central path and press R or tap Build.'
          : 'Take the orange parcel by the bridge for your first building supplies.'}{' '}
        Gather more supplies in the kingdoms or buy them from traders.
      </p>
      <div className="hearth-plans">
        {plots.map((id, i) => (
          <div className={s.buildings.includes(id) ? 'built' : ''} key={id}>
            <strong>
              {s.buildings.includes(id) ? '✓ ' : ''}
              {PLANS[id].name}
            </strong>
            <small>
              {['North', 'Northeast', 'Northwest', 'Southwest'][i]} ·{' '}
              {s.buildings.includes(id) ? 'Built' : supplies(id)}
            </small>
            <small>{PLANS[id].benefit}</small>
          </div>
        ))}
      </div>
      <h3>Sunwing · {s.bond}/6 bond</h3>
      <div className="adventure-item">
        <div>
          <strong>
            {dragonNames[stage]} {stage > 0 && ' · ' + dragonHeight[stage] + ' m'}
          </strong>
          <small>{s.bond === 6 ? 'Fully grown' : 'Next · ' + feedCost(s)}</small>
          <progress aria-label="Dragon bond" max="6" value={s.bond} />
        </div>
        {s.stars.length < 3 && (
          <button onClick={() => onCommand('track', 'sky')}>
            {stage > s.stars.length ? 'Track island' : 'Find dragon'}
          </button>
        )}
      </div>
      <p className="adventure-hint">
        Plant in the southeast beds and harvest after 35 seconds. Cast from the north shore of the pond and reel
        when the float turns gold. Feed Sunwing beside the roost. Each evolution lets your dragon fly higher
        west of the bridge. Hold Space to climb, then press M over an island to land.
      </p>
      <h3>Kingdom rescues · {s.rescued.length}/12</h3>
      <div className="adventure-item">
        <div>
          <strong>
            {hud.biomeName} · {v.standing}
          </strong>
          <small>Trader materials · {v.price} coins each</small>
          <small>
            {saved
              ? 'Villager safe in Hearthvale'
              : v.raid || 'Find the cage. Repel two waves and free the villager.'}
          </small>
        </div>
        {!saved && <button onClick={() => onCommand('track', 'rescue')}>Track rescue</button>}
      </div>
      <p className="adventure-hint">
        Finish the local cave quest, rescue a villager and defeat the guardian to earn Champion standing. Each
        kingdom keeps its own reputation.
      </p>
      <div className="adventure-item">
        <div>
          <strong>{v.pet || 'No companion equipped'}</strong>
          <small>
            {pet
              ? pet.power +
                ' damage within ' +
                pet.reach +
                ' m every ' +
                pet.cool +
                's. Pets hold fire while sneaking.'
              : 'Choose a companion in Wardrobe for help fighting guards and raiders.'}
          </small>
        </div>
      </div>
      {!v.atForge && forge}
    </div>
  );
}
