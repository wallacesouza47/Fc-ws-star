import { CardRarity, Club, PlayerDef, UTChemStyleId } from '../game/types';
import { getPlayerAppearance } from '../game/playerAppearance';
import { RARITY_LABEL } from '../game/ut';
import { ClubCrest } from './ClubCrest';

interface PlayerCardProps {
  player: PlayerDef;
  club: Club;
  rarity?: CardRarity;
  chemStyle?: UTChemStyleId;
  compact?: boolean;
  selected?: boolean;
  onClick?: () => void;
  footerLabel?: string;
  show3DBadge?: boolean;
}

const CHEM_LABEL: Record<UTChemStyleId, { label: string; color: string }> = {
  basico: { label: 'BÁS', color: '#CBD5E1' },
  cacador: { label: 'CAÇADOR', color: '#FACC15' },
  sombra: { label: 'SOMBRA', color: '#60A5FA' },
  maestro: { label: 'MAESTRO', color: '#C8FF00' },
  ancora: { label: 'ÂNCORA', color: '#A78BFA' },
  falcao: { label: 'FALCÃO', color: '#FB923C' },
  luva: { label: 'LUVA', color: '#E2E8F0' },
};

const RARITY_STYLES: Record<
  CardRarity,
  { bg: string; accent: string; sub: string; text: string; ring: string; glow: string }
> = {
  bronze: {
    bg: 'linear-gradient(155deg, #5B3E28 0%, #20150E 54%, #422B1B 100%)',
    accent: '#E7AB73',
    sub: '#D0AE8D',
    text: '#FFF5EB',
    ring: 'rgba(231,171,115,0.58)',
    glow: 'rgba(231,171,115,0.2)',
  },
  prata: {
    bg: 'linear-gradient(155deg, #525F70 0%, #191F27 54%, #3B4554 100%)',
    accent: '#F0F5FA',
    sub: '#B8C4D4',
    text: '#FFFFFF',
    ring: 'rgba(226,232,240,0.55)',
    glow: 'rgba(226,232,240,0.18)',
  },
  ouro: {
    bg: 'linear-gradient(155deg, #7A601B 0%, #231B08 52%, #594412 100%)',
    accent: '#FDE047',
    sub: '#F2E4A8',
    text: '#FFFBEB',
    ring: 'rgba(253,224,71,0.68)',
    glow: 'rgba(250,204,21,0.24)',
  },
  especial: {
    bg: 'linear-gradient(155deg, #243D14 0%, #09110B 50%, #1B3012 100%)',
    accent: '#C8FF00',
    sub: '#C3E682',
    text: '#FFFFFF',
    ring: 'rgba(200,255,0,0.72)',
    glow: 'rgba(200,255,0,0.28)',
  },
  icone: {
    bg: 'linear-gradient(155deg, #FAF7EF 0%, #D2C4A2 56%, #FFFDF8 100%)',
    accent: '#63480A',
    sub: '#72581E',
    text: '#1B160C',
    ring: 'rgba(212,175,55,0.92)',
    glow: 'rgba(212,175,55,0.34)',
  },
  toty: {
    bg: 'linear-gradient(155deg, #164491 0%, #06132B 50%, #1D54B2 100%)',
    accent: '#F5C542',
    sub: '#BCD7FF',
    text: '#FFFFFF',
    ring: 'rgba(245,197,66,0.92)',
    glow: 'rgba(59,130,246,0.4)',
  },
};

export function PlayerCard({
  player,
  club,
  rarity,
  chemStyle,
  compact = false,
  selected = false,
  onClick,
  footerLabel,
  show3DBadge = false,
}: PlayerCardProps) {
  const effectiveRarity: CardRarity =
    rarity ?? (player.ovr >= 90 ? 'especial' : player.ovr >= 83 ? 'ouro' : player.ovr >= 78 ? 'prata' : 'bronze');
  const style = RARITY_STYLES[effectiveRarity];
  const isLight = effectiveRarity === 'icone';
  const isGK = player.position === 'GOL';
  const jerseyMain = effectiveRarity === 'icone' ? '#F4EFE1' : isGK ? club.kit.gk : club.kit.primary;
  const jerseySec = effectiveRarity === 'icone' ? '#C9A227' : isGK ? '#0F172A' : club.kit.secondary;
  const trimCol = effectiveRarity === 'icone' ? '#B38D20' : club.kit.trim;
  const numColor = effectiveRarity === 'icone' ? '#1B160C' : isGK ? '#0B0E11' : club.kit.text;

  const look = getPlayerAppearance(
    player.name,
    player.id,
    player.hair,
    player.position,
    player.ovr,
    effectiveRarity
  );
  const gradId = `pcard_${player.id.replace(/[^a-zA-Z0-9]/g, '')}_${compact ? 's' : 'l'}`;
  const chemInfo = chemStyle && chemStyle !== 'basico' ? CHEM_LABEL[chemStyle] : null;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative fc-card-cut text-left overflow-hidden transition-transform duration-200 focus-visible:outline-2 focus-visible:outline-[#C8FF00] ${
        selected ? 'scale-[1.03]' : 'hover:scale-[1.035]'
      } ${compact ? 'w-32 p-2.5' : 'w-56 p-4'}`}
      style={{
        background: style.bg,
        boxShadow: selected
          ? `inset 0 0 0 2px #C8FF00, 0 10px 26px ${style.glow}`
          : `inset 0 0 0 1.5px ${style.ring}, 0 10px 24px ${style.glow}`,
      }}
    >
      {/* Subtle geometric FIFA foil texture */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage: `radial-gradient(circle at 80% 18%, ${style.accent}55 0%, transparent 52%), linear-gradient(125deg, transparent 24%, ${style.accent}44 46%, transparent 64%)`,
        }}
      />
      {/* Interactive diagonal foil sweep on hover */}
      <div
        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-25 transition-opacity duration-300"
        style={{
          background: `linear-gradient(115deg, transparent 30%, #FFFFFF 50%, transparent 70%)`,
        }}
      />

      {/* Top metallic edge */}
      <div
        className="relative h-0.5 w-full mb-2 opacity-95"
        style={{ background: `linear-gradient(90deg, ${style.accent}, transparent)` }}
      />

      <div className="relative flex items-start justify-between gap-1">
        <div className="flex flex-col items-start z-10">
          <div
            className={`font-display font-extrabold italic leading-none font-mono-num ${compact ? 'text-2xl' : 'text-5xl'}`}
            style={{ color: style.accent }}
          >
            {player.ovr}
          </div>
          <div
            className={`font-display font-extrabold tracking-wide leading-tight ${compact ? 'text-xs' : 'text-base'}`}
            style={{ color: style.text }}
          >
            {player.position}
          </div>
          {!compact && (
            <>
              <div
                className="mt-1 px-1.5 py-0.5 text-[9px] font-display font-bold tracking-[0.14em] uppercase"
                style={{
                  color: isLight ? '#1B160C' : style.accent,
                  border: `1px solid ${style.ring}`,
                }}
              >
                {RARITY_LABEL[effectiveRarity]}
              </div>
              <div className="mt-2">
                <ClubCrest club={club} size={28} />
              </div>
              {chemInfo && (
                <div
                  className="mt-1.5 text-[8px] font-mono-num font-bold tracking-wider uppercase"
                  style={{ color: chemInfo.color }}
                >
                  ★ {chemInfo.label}
                </div>
              )}
            </>
          )}
        </div>

        {/* Studio Rim-Lit Realistic Athletic Portrait */}
        <div className={`relative flex flex-col items-end ${compact ? 'pt-0.5' : 'pt-0.5 -mr-1'}`}>
          {show3DBadge && !compact && (
            <span className="absolute -top-0.5 right-1 z-20 px-1.5 py-0.5 text-[9px] font-mono-num font-bold bg-[#0B0E11] text-[#C8FF00] border border-[#C8FF00]/65">
              3D
            </span>
          )}
          <svg
            width={compact ? 54 : 112}
            height={compact ? 58 : 116}
            viewBox="0 0 112 116"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`${gradId}_skin`} x1="36" y1="10" x2="78" y2="60" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor={player.skin} stopOpacity="1" />
                <stop offset="72%" stopColor={player.skin} stopOpacity="1" />
                <stop offset="100%" stopColor="#1B120C" stopOpacity="0.45" />
              </linearGradient>
              <radialGradient id={`${gradId}_rim`} cx="0.82" cy="0.32" r="0.65">
                <stop offset="0%" stopColor={style.accent} stopOpacity="0.42" />
                <stop offset="100%" stopColor={style.accent} stopOpacity="0" />
              </radialGradient>
              <linearGradient id={`${gradId}_kit`} x1="16" y1="62" x2="96" y2="112" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.18" />
                <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.36" />
              </linearGradient>
            </defs>

            {/* Studio back rim halo */}
            <circle cx="56" cy="40" r="36" fill={`url(#${gradId}_rim)`} />

            {/* Sculpted Shoulders & Athletic Torso */}
            <path
              d="M12 78 C16 68, 28 63, 41 61 H71 C84 63, 96 68, 100 78 L106 116 H6 Z"
              fill={jerseyMain}
            />
            {/* Kit Pattern */}
            {effectiveRarity !== 'icone' && !isGK && club.kit.pattern === 'stripes' && (
              <>
                <rect x="33" y="61" width="9" height="55" fill={jerseySec} />
                <rect x="52" y="61" width="8" height="55" fill={jerseySec} />
                <rect x="70" y="61" width="9" height="55" fill={jerseySec} />
              </>
            )}
            {effectiveRarity !== 'icone' && !isGK && club.kit.pattern === 'halves' && (
              <path d="M56 61 H71 C84 63, 96 68, 100 78 L106 116 H56 Z" fill={jerseySec} />
            )}
            {effectiveRarity !== 'icone' && !isGK && club.kit.pattern === 'sash' && (
              <polygon points="22,116 70,61 84,61 38,116" fill={jerseySec} />
            )}
            {effectiveRarity !== 'icone' && !isGK && club.kit.pattern === 'hoops' && (
              <>
                <rect x="12" y="80" width="88" height="8" fill={jerseySec} />
                <rect x="9" y="98" width="94" height="8" fill={jerseySec} />
              </>
            )}
            {effectiveRarity === 'icone' && (
              <>
                <rect x="16" y="76" width="80" height="5" fill="#C9A227" />
                <rect x="10" y="106" width="92" height="5" fill="#C9A227" />
              </>
            )}
            {/* Fabric crease shading & shoulder seam */}
            <path
              d="M12 78 C16 68, 28 63, 41 61 H71 C84 63, 96 68, 100 78 L106 116 H6 Z"
              fill={`url(#${gradId}_kit)`}
              stroke={effectiveRarity === 'icone' ? '#C9A227' : 'rgba(255,255,255,0.22)'}
              strokeWidth="1.2"
            />
            <path d="M27 65 L35 90" stroke="rgba(0,0,0,0.22)" strokeWidth="1.5" />
            <path d="M85 65 L77 90" stroke="rgba(0,0,0,0.22)" strokeWidth="1.5" />

            {/* V-Neck Collar & Skin */}
            <path d="M43 60 L56 76 L69 60 Z" fill={trimCol} />
            <path d="M46 58 L56 71 L66 58 Z" fill={player.skin} />

            {/* Embroidered small chest crest & subtle number */}
            <polygon points="73,77 79,79 78,86 73,89 68,86 67,79" fill={jerseySec} stroke={trimCol} strokeWidth="1" />
            <text
              x="40"
              y="95"
              textAnchor="middle"
              fill={numColor}
              fontFamily="'Barlow Condensed', sans-serif"
              fontWeight="800"
              fontSize="16"
              opacity="0.92"
            >
              {player.number}
            </text>

            {/* Muscular Neck with tendon shadow */}
            <path d="M46 46 H66 L68 62 C62 66, 50 66, 44 62 Z" fill={player.skin} />
            <path d="M46 46 H66 L66 53 C60 58, 52 58, 46 53 Z" fill="rgba(0,0,0,0.26)" />

            {/* Sculpted Ears */}
            <ellipse cx="37.5" cy="34" rx="3" ry="5.5" fill={player.skin} />
            <ellipse cx="74.5" cy="34" rx="3" ry="5.5" fill={player.skin} />
            <ellipse cx="37.8" cy="34.2" rx="1.2" ry="3" fill="rgba(0,0,0,0.25)" />
            <ellipse cx="74.2" cy="34.2" rx="1.2" ry="3" fill="rgba(0,0,0,0.25)" />

            {/* Back long hair volume (flow / braids) */}
            {look.hairStyle === 'flow' && (
              <path d="M35 28 C33 44, 34 55, 38 60 H74 C78 55, 79 44, 77 28 Z" fill={look.hairColor} />
            )}
            {look.hairStyle === 'braids' && (
              <path d="M36 26 C34 40, 35 48, 39 51 H73 C77 48, 78 40, 76 26 Z" fill={look.hairColor} />
            )}

            {/* Sculpted Jawline & Head Shape */}
            <path
              d="M38 28 C38 14, 74 14, 74 28 C74 39, 71 48, 63 53 C59 55.5, 53 55.5, 49 53 C41 48, 38 39, 38 28 Z"
              fill={player.skin}
            />
            {/* Studio shadow on right side of face */}
            <path
              d="M56 17 C67 17, 74 22, 74 28 C74 39, 71 48, 63 53 C60 54.5, 58 55, 56 55 Z"
              fill="rgba(0,0,0,0.16)"
            />

            {/* Subtle Cheekbone blush */}
            <ellipse cx="46" cy="39" rx="5" ry="2.8" fill="rgba(186,82,74,0.18)" />
            <ellipse cx="66" cy="39" rx="5" ry="2.8" fill="rgba(186,82,74,0.18)" />

            {/* Facial Hair (Full / Stubble / Goatee) */}
            {look.beardStyle === 'full' && (
              <path
                d="M39 36 C40 48, 48 55, 56 55 C64 55, 72 48, 73 36 L70 39 C68 47, 63 50, 56 50 C49 50, 44 47, 42 39 Z"
                fill={look.hairColor}
                opacity="0.72"
              />
            )}
            {look.beardStyle === 'stubble' && (
              <path
                d="M40 38 C41 48, 48 54, 56 54 C64 54, 71 48, 72 38 L69 40 C67 47, 62 50, 56 50 C50 50, 45 47, 43 40 Z"
                fill={look.hairColor}
                opacity="0.32"
              />
            )}
            {look.beardStyle === 'goatee' && (
              <path
                d="M49 46 C51 53, 61 53, 63 46 L60 47 C58 50, 54 50, 52 47 Z"
                fill={look.hairColor}
                opacity="0.65"
              />
            )}

            {/* Eyebrows */}
            <path d="M43 29.5 Q47.5 27.2 52 29" stroke={look.hairColor} strokeWidth="2.1" strokeLinecap="round" fill="none" />
            <path d="M60 29 Q64.5 27.2 69 29.5" stroke={look.hairColor} strokeWidth="2.1" strokeLinecap="round" fill="none" />

            {/* Realistic Almond Eyes (sclera + iris + catchlight) */}
            <path d="M44 33 Q47.8 30.2 51.6 33 Q47.8 35.4 44 33 Z" fill="#F1EDE8" />
            <circle cx="47.8" cy="33" r="1.85" fill={look.irisColor} />
            <circle cx="47.8" cy="33" r="0.9" fill="#090707" />
            <circle cx="47.2" cy="32.3" r="0.55" fill="#FFFFFF" />
            <path d="M43.8 33 Q47.8 30.2 51.8 33" stroke="#18120E" strokeWidth="1" fill="none" />

            <path d="M60.4 33 Q64.2 30.2 68 33 Q64.2 35.4 60.4 33 Z" fill="#F1EDE8" />
            <circle cx="64.2" cy="33" r="1.85" fill={look.irisColor} />
            <circle cx="64.2" cy="33" r="0.9" fill="#090707" />
            <circle cx="63.6" cy="32.3" r="0.55" fill="#FFFFFF" />
            <path d="M60.2 33 Q64.2 30.2 68.2 33" stroke="#18120E" strokeWidth="1" fill="none" />

            {/* Sculpted Nose bridge + shadow */}
            <path d="M56 32 L54.6 40.5 L57.5 41.2" stroke="rgba(0,0,0,0.34)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <ellipse cx="53.8" cy="41.4" rx="1.2" ry="0.7" fill="rgba(0,0,0,0.35)" />
            <ellipse cx="58.2" cy="41.4" rx="1.2" ry="0.7" fill="rgba(0,0,0,0.35)" />

            {/* Natural Lips */}
            {look.beardStyle !== 'none' && (
              <path d="M49.5 44.6 Q56 42.6 62.5 44.6" stroke={look.hairColor} strokeWidth="1.6" strokeLinecap="round" opacity="0.58" fill="none" />
            )}
            <path d="M50 46.2 Q56 45 62 46.2 Q56 49.4 50 46.2 Z" fill="rgba(168,88,82,0.72)" />
            <path d="M50 46.2 Q56 47.2 62 46.2" stroke="rgba(40,18,16,0.52)" strokeWidth="0.9" fill="none" />

            {/* 6 Real-Life Hairstyles */}
            {look.hairStyle === 'buzz' && (
              <path d="M38 28 C38 14, 74 14, 74 28 C69 20, 43 20, 38 28 Z" fill={look.hairColor} opacity="0.9" />
            )}
            {look.hairStyle === 'crop' && (
              <path d="M37 29 C36 11, 76 11, 75 29 C71 21, 61 17, 56 18 C48 16, 42 20, 37 29 Z" fill={look.hairColor} />
            )}
            {look.hairStyle === 'slick' && (
              <path d="M37 28 C37 10, 77 10, 75 28 C70 18, 52 14, 37 28 Z" fill={look.hairColor} />
            )}
            {look.hairStyle === 'curls' && (
              <g fill={look.hairColor}>
                <circle cx="42" cy="21" r="6" />
                <circle cx="49" cy="17" r="6.5" />
                <circle cx="57" cy="16" r="6.5" />
                <circle cx="65" cy="18" r="6.2" />
                <circle cx="71" cy="23" r="5.5" />
                <circle cx="39" cy="26" r="4.8" />
              </g>
            )}
            {look.hairStyle === 'braids' && (
              <g fill={look.hairColor}>
                <path d="M38 26 C38 12, 74 12, 74 26 C68 18, 44 18, 38 26 Z" />
                <rect x="36" y="23" width="4" height="16" rx="2" />
                <rect x="72" y="23" width="4" height="16" rx="2" />
              </g>
            )}
            {look.hairStyle === 'flow' && (
              <path d="M36 28 C34 10, 78 10, 76 28 C70 19, 42 19, 36 28 Z" fill={look.hairColor} />
            )}

            {/* Athletic Headband */}
            {look.hasHeadband && (
              <path d="M38.5 23 Q56 19.5 73.5 23" stroke={trimCol} strokeWidth="2.6" fill="none" />
            )}
          </svg>
        </div>
      </div>

      <div
        className={`relative mt-1 pt-2 ${compact ? 'text-center' : ''}`}
        style={{ borderTop: `1px solid ${isLight ? 'rgba(27,22,12,0.22)' : 'rgba(255,255,255,0.18)'}` }}
      >
        <div
          className={`font-display font-extrabold italic tracking-wide truncate uppercase text-center ${
            compact ? 'text-sm' : 'text-xl'
          }`}
          style={{ color: style.text }}
        >
          {compact ? player.shortName : player.name}
        </div>
        {!compact && (
          <div className="mt-2 grid grid-cols-3 gap-x-3 gap-y-1.5 text-xs">
            {[
              ['VEL', player.stats.vel],
              ['FIN', player.stats.fin],
              ['PAS', player.stats.pas],
              ['DRI', player.stats.dri],
              ['DEF', player.stats.def],
              ['FIS', player.stats.fis],
            ].map(([label, val]) => (
              <div
                key={String(label)}
                className="flex items-center justify-between pb-0.5"
                style={{ borderBottom: `1px solid ${isLight ? 'rgba(27,22,12,0.14)' : 'rgba(255,255,255,0.08)'}` }}
              >
                <span className="font-semibold text-[11px]" style={{ color: style.sub }}>
                  {label}
                </span>
                <span className="font-mono-num font-extrabold" style={{ color: style.text }}>
                  {val}
                </span>
              </div>
            ))}
          </div>
        )}
        {footerLabel && (
          <div
            className="mt-2 text-center font-mono-num text-[11px] font-bold"
            style={{ color: style.accent }}
          >
            {footerLabel}
          </div>
        )}
      </div>
    </button>
  );
}
