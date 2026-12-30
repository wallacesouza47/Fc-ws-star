import { Club, UTCard } from '../game/types';
import { RARITY_LABEL } from '../game/ut';
import { ClubCrest } from './ClubCrest';
import { Player3DViewer } from './Player3DViewer';

interface WalkoutFigureProps {
  card: UTCard;
  club: Club;
  accentColor: string;
  onSkip: () => void;
}

export function WalkoutFigure({ card, club, accentColor, onSkip }: WalkoutFigureProps) {
  return (
    <div className="relative w-full max-w-5xl h-[560px] flex flex-col overflow-hidden border border-white/15 bg-[#05080C]">
      {/* Real 3D WebGL Player Walkout Tunnel */}
      <div className="absolute inset-0">
        <Player3DViewer
          card={card}
          club={club}
          accentColor={accentColor}
          mode="walkout"
          anim="walk"
          interactive={false}
          autoRotate={false}
        />
      </div>

      {/* Subtle top-left FIFA-style Walkout Badge (no backdrop-blur over WebGL) */}
      <div className="relative z-20 p-5 flex items-start justify-between pointer-events-none">
        <div className="flex items-center gap-3.5 bg-[#0B0E11]/88 border border-white/15 px-4 py-2.5">
          <div className="text-center pr-3 border-r border-white/15">
            <div
              className="font-display text-4xl font-extrabold italic leading-none font-mono-num"
              style={{ color: accentColor }}
            >
              {card.ovr}
            </div>
            <div className="font-display text-xs font-bold tracking-wider text-white">
              {card.position}
            </div>
          </div>
          <ClubCrest club={club} size={36} />
          <div>
            <div
              className="text-[10px] font-display font-bold tracking-[0.22em] uppercase"
              style={{ color: accentColor }}
            >
              Walkout 3D · {RARITY_LABEL[card.rarity]}
            </div>
            <div className="font-display text-2xl font-extrabold italic text-white leading-none mt-0.5">
              {card.shortName}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onSkip}
          className="pointer-events-auto px-4 py-2 text-xs font-bold bg-[#0B0E11]/90 border border-white/25 text-[#E2E8F0] hover:text-[#0B0E11] hover:bg-[#C8FF00] hover:border-[#C8FF00] transition-colors"
        >
          Ver cartas
        </button>
      </div>

      {/* Bottom FIFA UT Nameplate Strip (clean solid/rgba surface, zero occlusion of player) */}
      <div className="relative z-20 mt-auto pb-5 px-6 flex flex-col items-center pointer-events-none">
        <div
          className="h-0.5 w-48 mb-2"
          style={{ background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)` }}
        />
        <div className="font-display text-4xl sm:text-5xl font-extrabold italic tracking-wide text-white leading-none">
          {card.name}
        </div>
        <div className="mt-1.5 flex items-center gap-4 font-mono-num text-xs font-semibold text-[#CBD5E1] bg-[#0B0E11]/85 px-4 py-1 border border-white/10">
          <span>{card.clubName}</span>
          <span style={{ color: accentColor }}>VEL {card.stats.vel}</span>
          <span style={{ color: accentColor }}>FIN {card.stats.fin}</span>
          <span style={{ color: accentColor }}>PAS {card.stats.pas}</span>
          <span style={{ color: accentColor }}>DRI {card.stats.dri}</span>
        </div>
      </div>
    </div>
  );
}
