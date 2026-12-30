import { Coins, Sparkles, Sun, Users, Monitor, Layers } from 'lucide-react';
import { stadiumAudio } from '../game/audio';
import { PitchPattern, UTStadiumState, UTState } from '../game/types';
import {
  STADIUM_CAPACITY_BY_LEVEL,
  STADIUM_UPGRADE_COSTS,
  createDefaultStadium,
  getStadiumCoinBonusPct,
} from '../game/ut';

interface UTStadiumTabProps {
  ut: UTState;
  onUpdateUT: (updater: (prev: UTState) => UTState) => void;
  onNotify: (msg: string) => void;
}

const LED_COLORS = [
  { label: 'Volt FC', hex: '#C8FF00' },
  { label: 'Azul Celeste', hex: '#38BDF8' },
  { label: 'Ouro Real', hex: '#FACC15' },
  { label: 'Rubro', hex: '#EF4444' },
  { label: 'Esmeralda', hex: '#10B981' },
  { label: 'Branco', hex: '#F8FAFC' },
];

const SEAT_COLORS = [
  { label: 'Azul', hex: '#1D4ED8' },
  { label: 'Verde', hex: '#15803D' },
  { label: 'Vermelho', hex: '#B91C1C' },
  { label: 'Grafite', hex: '#334155' },
  { label: 'Dourado', hex: '#CA8A04' },
  { label: 'Branco', hex: '#CBD5E1' },
];

const PATTERNS: Array<{ id: PitchPattern; label: string }> = [
  { id: 'stripes', label: 'Listras' },
  { id: 'checkers', label: 'Xadrez' },
  { id: 'classic', label: 'Clássico' },
];

function fmtCoins(n: number): string {
  return n.toLocaleString('pt-BR');
}

export function UTStadiumTab({ ut, onUpdateUT, onNotify }: UTStadiumTabProps) {
  const stadium: UTStadiumState = ut.stadium ?? createDefaultStadium();
  const capacity = STADIUM_CAPACITY_BY_LEVEL[stadium.standsLevel] ?? 8000;
  const coinBonus = getStadiumCoinBonusPct(stadium);

  const patchStadium = (partial: Partial<UTStadiumState>) => {
    onUpdateUT((prev) => ({
      ...prev,
      stadium: { ...(prev.stadium ?? createDefaultStadium()), ...partial },
    }));
  };

  const upgradeField = (
    field: 'standsLevel' | 'turfLevel' | 'lightsLevel' | 'boardsLevel',
    label: string
  ) => {
    const curLvl = stadium[field];
    if (curLvl >= 4) return;
    const cost = STADIUM_UPGRADE_COSTS[curLvl];
    if (ut.coins < cost) {
      onNotify(`Moedas insuficientes para evoluir ${label}.`);
      return;
    }
    stadiumAudio.playGoalRoar();
    onUpdateUT((prev) => {
      const cur = prev.stadium ?? createDefaultStadium();
      return {
        ...prev,
        coins: prev.coins - cost,
        stadium: { ...cur, [field]: cur[field] + 1 },
      };
    });
    onNotify(`${label} evoluído para o Nível ${curLvl + 1}!`);
  };

  const upgradeCards: Array<{
    key: 'standsLevel' | 'turfLevel' | 'lightsLevel' | 'boardsLevel';
    label: string;
    desc: string;
    icon: typeof Users;
    level: number;
  }> = [
    {
      key: 'standsLevel',
      label: 'Arquibancada',
      desc: `Capacidade atual: ${capacity.toLocaleString('pt-BR')} torcedores`,
      icon: Users,
      level: stadium.standsLevel,
    },
    {
      key: 'turfLevel',
      label: 'Gramado',
      desc: stadium.turfLevel === 1 ? 'Grama simples' : stadium.turfLevel === 2 ? 'Corte profissional' : stadium.turfLevel === 3 ? 'Drenagem de elite' : 'Tapete FIFA World',
      icon: Layers,
      level: stadium.turfLevel,
    },
    {
      key: 'lightsLevel',
      label: 'Refletores',
      desc: stadium.lightsLevel === 1 ? 'Postes básicos' : stadium.lightsLevel === 2 ? 'Iluminação dupla' : stadium.lightsLevel === 3 ? 'Anel LED noturno' : 'Show de luzes',
      icon: Sun,
      level: stadium.lightsLevel,
    },
    {
      key: 'boardsLevel',
      label: 'Placas LED',
      desc: stadium.boardsLevel === 1 ? 'Lona estática' : stadium.boardsLevel === 2 ? 'LED lateral' : stadium.boardsLevel === 3 ? 'Painéis dinâmicos' : 'Cinturão 360°',
      icon: Monitor,
      level: stadium.boardsLevel,
    },
  ];

  // Dynamic grass colors based on turf level
  const grassA = stadium.turfLevel >= 4 ? '#1E823C' : stadium.turfLevel === 3 ? '#1C7837' : stadium.turfLevel === 2 ? '#1B6B33' : '#285F32';
  const grassB = stadium.turfLevel >= 4 ? '#197033' : stadium.turfLevel === 3 ? '#18662F' : stadium.turfLevel === 2 ? '#175E2D' : '#24572D';

  const seatRows = stadium.standsLevel + 1;

  return (
    <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Live Stadium Preview */}
      <div className="lg:col-span-7 bg-[#121820] border border-white/10 p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex-1">
            <label htmlFor="stadium-name" className="block text-[11px] text-[#94A0B0] mb-1">
              Nome da sua arena
            </label>
            <input
              id="stadium-name"
              type="text"
              maxLength={28}
              value={stadium.name}
              onChange={(e) => patchStadium({ name: e.target.value })}
              className="w-full bg-[#0B0E11] border border-white/15 px-3 py-1.5 font-display text-2xl font-bold text-white focus:border-[#C8FF00] focus:outline-none"
            />
          </div>
          <div className="text-right font-mono-num shrink-0">
            <div className="text-[11px] text-[#94A0B0]">Bônus em partidas</div>
            <div className="text-xl font-bold text-[#C8FF00]">+{coinBonus}% moedas</div>
          </div>
        </div>

        {/* Interactive SVG Stadium Builder Preview */}
        <div className="relative overflow-hidden border border-white/12 bg-[#070A0E]">
          <svg viewBox="0 0 640 380" className="w-full h-auto block" aria-label="Prévia do seu estádio">
            {/* Concrete bowl */}
            <rect x="0" y="0" width="640" height="380" fill="#0B0F15" />

            {/* Outer stands rings scaling with standsLevel */}
            {Array.from({ length: seatRows }).map((_, r) => {
              const pad = 16 + (4 - seatRows + r) * 14;
              return (
                <rect
                  key={r}
                  x={pad}
                  y={pad * 0.72}
                  width={640 - pad * 2}
                  height={380 - pad * 1.44}
                  rx="24"
                  fill={r % 2 === 0 ? stadium.seatColor : '#131A24'}
                  opacity={0.92}
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="1.5"
                />
              );
            })}

            {/* Crowd specks proportional to standsLevel */}
            {Array.from({ length: stadium.standsLevel * 42 }).map((_, i) => {
              const side = i % 4;
              const t = ((i * 37) % 100) / 100;
              const depth = ((i * 19) % (seatRows * 8));
              const x = side === 0 ? 70 + t * 500 : side === 1 ? 70 + t * 500 : side === 2 ? 24 + depth : 616 - depth;
              const y = side === 0 ? 18 + depth * 0.7 : side === 1 ? 362 - depth * 0.7 : 52 + t * 276;
              return (
                <circle
                  key={i}
                  cx={x}
                  cy={y}
                  r={2.2}
                  fill={i % 3 === 0 ? stadium.accentColor : i % 2 === 0 ? '#FFFFFF' : '#E2E8F0'}
                  opacity={0.85}
                />
              );
            })}

            {/* LED Perimeter Boards */}
            <rect
              x="92"
              y="62"
              width="456"
              height="256"
              fill="none"
              stroke={stadium.boardsLevel >= 2 ? stadium.accentColor : '#334155'}
              strokeWidth={stadium.boardsLevel >= 4 ? 7 : stadium.boardsLevel >= 2 ? 4.5 : 2.5}
              opacity={stadium.boardsLevel >= 3 ? 0.95 : 0.7}
            />

            {/* Pitch Base */}
            <rect x="104" y="74" width="432" height="232" fill={grassA} />

            {/* Pitch Mowing Pattern */}
            {stadium.pitchPattern === 'stripes' &&
              Array.from({ length: 12 }).map((_, i) =>
                i % 2 === 0 ? (
                  <rect key={i} x={104 + i * 36} y={74} width={36} height={232} fill={grassB} />
                ) : null
              )}
            {stadium.pitchPattern === 'checkers' &&
              Array.from({ length: 12 }).map((_, c) =>
                Array.from({ length: 6 }).map((_, r) =>
                  (c + r) % 2 === 0 ? (
                    <rect
                      key={`${c}_${r}`}
                      x={104 + c * 36}
                      y={74 + r * 38.6}
                      width={36}
                      height={38.8}
                      fill={grassB}
                    />
                  ) : null
                )
              )}

            {/* Regulation white lines */}
            <g stroke="rgba(255,255,255,0.85)" strokeWidth="2" fill="none">
              <rect x="104" y="74" width="432" height="232" />
              <line x1="320" y1="74" x2="320" y2="306" />
              <circle cx="320" cy="190" r="32" />
              <rect x="104" y="132" width="66" height="116" />
              <rect x="470" y="132" width="66" height="116" />
            </g>

            {/* Center pitch crest text */}
            <text
              x="320"
              y="194"
              textAnchor="middle"
              fill="rgba(255,255,255,0.34)"
              fontFamily="'Barlow Condensed', sans-serif"
              fontWeight="800"
              fontSize="13"
              letterSpacing="2"
            >
              {stadium.name.toUpperCase()}
            </text>

            {/* Floodlight beams scaling with lightsLevel */}
            {[
              [40, 28],
              [600, 28],
              [40, 352],
              [600, 352],
            ].map(([cx, cy], idx) => (
              <g key={idx}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={stadium.lightsLevel * 44}
                  fill={stadium.accentColor}
                  opacity={0.04 + stadium.lightsLevel * 0.03}
                />
                <circle cx={cx} cy={cy} r={3 + stadium.lightsLevel} fill="#FFFFFF" opacity={0.9} />
              </g>
            ))}
          </svg>
        </div>

        {/* Customization Controls */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-white/10 pt-4">
          <div>
            <div className="text-[11px] font-medium text-[#94A0B0] mb-2">Cor do LED e luzes</div>
            <div className="flex flex-wrap gap-2">
              {LED_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.label}
                  onClick={() => patchStadium({ accentColor: c.hex })}
                  className={`h-7 w-7 border-2 transition-transform ${
                    stadium.accentColor === c.hex ? 'border-white scale-110' : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-[#94A0B0] mb-2">Cor das arquibancadas</div>
            <div className="flex flex-wrap gap-2">
              {SEAT_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.label}
                  onClick={() => patchStadium({ seatColor: c.hex })}
                  className={`h-7 w-7 border-2 transition-transform ${
                    stadium.seatColor === c.hex ? 'border-white scale-110' : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-[#94A0B0] mb-2">Padrão do gramado</div>
            <div className="flex gap-1.5">
              {PATTERNS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => patchStadium({ pitchPattern: p.id })}
                  className={`flex-1 py-1.5 text-xs font-semibold border ${
                    stadium.pitchPattern === p.id
                      ? 'bg-[#C8FF00] text-[#0B0E11] border-[#C8FF00]'
                      : 'bg-[#0B0E11] text-[#CBD5E1] border-white/10'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Upgrade Modules */}
      <div className="lg:col-span-5 space-y-3">
        <div className="bg-[#121820] border border-white/10 p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-[#C8FF00] font-medium">Sua arena evolui nas partidas</div>
            <div className="text-xs text-[#94A0B0] mt-0.5">
              Cada melhoria aumenta o visual no campo e rende +5% de moedas no Squad Battles.
            </div>
          </div>
          <Sparkles size={18} className="text-[#C8FF00] shrink-0 ml-3" />
        </div>

        {upgradeCards.map((u) => {
          const Icon = u.icon;
          const isMax = u.level >= 4;
          const cost = isMax ? 0 : STADIUM_UPGRADE_COSTS[u.level];
          const canAfford = !isMax && ut.coins >= cost;
          return (
            <div key={u.key} className="bg-[#121820] border border-white/10 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 bg-[#1A222C] border border-white/10 flex items-center justify-center text-[#C8FF00] shrink-0">
                    <Icon size={18} />
                  </div>
                  <div>
                    <div className="font-display text-xl font-bold text-white leading-none">
                      {u.label}
                    </div>
                    <div className="text-xs text-[#94A0B0] mt-1">{u.desc}</div>
                  </div>
                </div>
                <span className="font-mono-num text-xs font-bold text-[#C8FF00] shrink-0">
                  NV {u.level}/4
                </span>
              </div>

              <div className="mt-3 grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((lv) => (
                  <div
                    key={lv}
                    className="h-1.5"
                    style={{ backgroundColor: lv <= u.level ? stadium.accentColor : '#1F2937' }}
                  />
                ))}
              </div>

              <div className="mt-3">
                {isMax ? (
                  <div className="w-full py-2 text-center text-xs font-semibold text-[#C8FF00] border border-[#C8FF00]/30">
                    Nível máximo alcançado
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => upgradeField(u.key, u.label)}
                    className={`w-full py-2.5 text-xs font-display text-base font-extrabold tracking-wide flex items-center justify-center gap-1.5 transition-colors ${
                      canAfford
                        ? 'bg-[#C8FF00] text-[#0B0E11] hover:bg-[#D8FF45]'
                        : 'bg-[#1A212B] text-[#64748B] cursor-not-allowed'
                    }`}
                  >
                    <Coins size={14} /> Evoluir · {fmtCoins(cost)}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
