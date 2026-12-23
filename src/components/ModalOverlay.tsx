import type { HudSnapshot } from '../game/types';

interface ModalOverlayProps {
  hud: HudSnapshot;
  onResume: () => void;
  onOpenWardrobe: () => void;
  onOpenShop: () => void;
  onSecondary: () => void;
}

export function ModalOverlay({
  hud,
  onResume,
  onOpenWardrobe,
  onOpenShop,
  onSecondary,
}: ModalOverlayProps) {
  return (
    <div
      id="overlay"
      className={`overlay${hud.overlayVisible ? '' : ' hidden'}`}
    >
      <div className="modal">
        <span className="emoji" id="modalIcon">
          {hud.modalIcon}
        </span>
        <h2 id="modalTitle">{hud.modalTitle}</h2>
        <p id="modalText">{hud.modalText}</p>
        <button className="primary" id="resume" onClick={onResume}>
          {hud.resumeLabel}
        </button>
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
        <button className="secondary" id="newGame" onClick={onSecondary}>
          {hud.newGameLabel}
        </button>
      </div>
    </div>
  );
}
