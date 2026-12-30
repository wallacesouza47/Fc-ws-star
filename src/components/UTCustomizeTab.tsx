import { useState } from 'react';
import { ArrowUpCircle, Check, Coins, Palette, Shield, UserPen } from 'lucide-react';
import { getClubById } from '../game/data';
import { stadiumAudio } from '../game/audio';
import {
  Club,
  ClubKit,
  CrestStyle,
  PositionCode,
  UTCard,
  UTLeagueId,
  UTState,
} from '../game/types';
import { RARITY_LABEL, UT_LEAGUES, evolveCard, getEvolutionCost } from '../game/ut';
import { ClubCrest } from './ClubCrest';

interface UTCustomizeTabProps {
  ut: UTState;
  onUpdateUT: (updater: (prev: UTState) => UTState) => void;
  onNotify: (msg: string) => void;
  onOpenStadium: () => void;
}

const CREST_STYLES: Array<{ id: CrestStyle; label: string }> = [
  { id: 'shield', label: 'Escudo' },
  { id: 'circle', label: 'Círculo' },
  { id: 'diamond', label: 'Diamante' },
  { id: 'chevron', label: 'Chevron' },
];

const KIT_PATTERNS: Array<{ id: ClubKit['pattern']; label: string }> = [
  { id: 'solid', label: 'Liso' },
  { id: 'stripes', label: 'Listras' },
  { id: 'hoops', label: 'Horizontal' },
  { id: 'halves', label: 'Metades' },
  { id: 'sash', label: 'Faixa' },
];

const POSITIONS: PositionCode[] = ['GOL', 'ZAG', 'LAT', 'VOL', 'MEI', 'PON', 'ATA'];

const COLOR_SWATCHES = [
  '#C8FF00',
  '#FFFFFF',
  '#0B0E11',
  '#C8102E',
  '#006437',
  '#1D4ED8',
  '#6CABDD',
  '#FCD116',
  '#7C3AED',
  '#EA580C',
  '#D4AF37',
  '#EC4899',
  '#0D9488',
  '#004170',
];

const SKIN_SWATCHES = ['#F2D5BC', '#E8C5A6', '#DFB48E', '#C8986E', '#A87752', '#7A4F33', '#5C3A24'];
const HAIR_SWATCHES = ['#12100E', '#2B1F16', '#5E432C', '#B89758', '#D4B673', '#991B1B', '#E2E8F0'];

export function UTCustomizeTab({
  ut,
  onUpdateUT,
  onNotify,
  onOpenStadium,
}: UTCustomizeTabProps) {
  const baseKit = getClubById(ut.kitClubId).kit;
  const kit: ClubKit = ut.customKit ? { ...ut.customKit } : { ...baseKit };
  const crestStyle: CrestStyle = ut.crestStyle ?? 'diamond';
  const clubShort = ut.clubShort ?? 'UT';
  const homeLeague: UTLeagueId = ut.homeLeague ?? 'Brasileirão Série A';

  const [selectedCardUid, setSelectedCardUid] = useState<string>(
    () => ut.lineupUids[9] ?? ut.clubCards[0]?.uid ?? ''
  );

  const selectedCard: UTCard | undefined =
    ut.clubCards.find((c) => c.uid === selectedCardUid) ?? ut.clubCards[0];

  const patchClub = (partial: Partial<UTState>) => {
    onUpdateUT((prev) => ({ ...prev, ...partial }));
  };

  const patchKit = (partial: Partial<ClubKit>) => {
    onUpdateUT((prev) => {
      const cur = prev.customKit ?? { ...getClubById(prev.kitClubId).kit };
      return { ...prev, customKit: { ...cur, ...partial } };
    });
  };

  const patchPlayer = (uid: string, partial: Partial<UTCard>) => {
    onUpdateUT((prev) => ({
      ...prev,
      clubCards: prev.clubCards.map((c) => (c.uid === uid ? { ...c, ...partial } : c)),
    }));
  };

  const handleEvolvePlayer = (card: UTCard) => {
    const cost = getEvolutionCost(card);
    if (cost <= 0 || ut.coins < cost) {
      onNotify('Moedas insuficientes para evoluir este jogador.');
      return;
    }
    const evolved = evolveCard(card);
    stadiumAudio.playGoalRoar();
    onUpdateUT((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      clubCards: prev.clubCards.map((c) => (c.uid === card.uid ? evolved : c)),
    }));
    onNotify(`${evolved.shortName} evoluiu para OVR ${evolved.ovr} (${RARITY_LABEL[evolved.rarity]})!`);
  };

  const previewClub: Club = {
    id: 'ut_preview',
    name: ut.clubName,
    shortName: (clubShort || 'UT').toUpperCase().slice(0, 3),
    city: homeLeague,
    league: homeLeague,
    ovr: 85,
    att: 85,
    mid: 85,
    def: 85,
    defaultFormation: ut.formation,
    crestStyle,
    kit,
    players: [],
  };

  return (
    <div className="mt-6 space-y-6">
      {/* Row 1: Club Identity + Full Kit Creator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Live Preview */}
        <div className="lg:col-span-4 bg-[#121820] border border-white/10 p-5 flex flex-col items-center text-center">
          <div className="text-xs font-semibold text-[#C8FF00] mb-3">Prévia ao vivo nas partidas</div>
          <ClubCrest club={previewClub} size={88} />
          <div className="font-display text-3xl font-extrabold text-white mt-3 leading-none">
            {ut.clubName}
          </div>
          <div className="text-xs text-[#9BA6B5] mt-1 font-mono-num">
            {previewClub.shortName} · {homeLeague}
          </div>

          <svg viewBox="0 0 120 132" className="w-36 h-40 mt-4" aria-label="Prévia do uniforme completo">
            <defs>
              <clipPath id="cust_shirt">
                <path d="M36 14 L46 8 H74 L84 14 L108 34 L94 50 L82 42 V94 H38 V42 L26 50 L12 34 Z" />
              </clipPath>
            </defs>
            <g clipPath="url(#cust_shirt)">
              <rect x="0" y="0" width="120" height="100" fill={kit.primary} />
              {kit.pattern === 'stripes' && (
                <>
                  <rect x="44" y="0" width="8" height="100" fill={kit.secondary} />
                  <rect x="68" y="0" width="8" height="100" fill={kit.secondary} />
                </>
              )}
              {kit.pattern === 'hoops' && (
                <>
                  <rect x="0" y="30" width="120" height="13" fill={kit.secondary} />
                  <rect x="0" y="56" width="120" height="13" fill={kit.secondary} />
                </>
              )}
              {kit.pattern === 'halves' && (
                <rect x="60" y="0" width="60" height="100" fill={kit.secondary} />
              )}
              {kit.pattern === 'sash' && (
                <path d="M12 98 L104 8 L116 20 L24 110 Z" fill={kit.secondary} />
              )}
            </g>
            <path
              d="M36 14 L46 8 H74 L84 14 L108 34 L94 50 L82 42 V94 H38 V42 L26 50 L12 34 Z"
              fill="none"
              stroke={kit.trim}
              strokeWidth="2.5"
            />
            <text
              x="60"
              y="66"
              textAnchor="middle"
              fill={kit.text}
              fontFamily="'Barlow Condensed', sans-serif"
              fontWeight="800"
              fontSize="28"
            >
              {selectedCard?.number ?? 10}
            </text>
            {/* Shorts */}
            <rect x="40" y="98" width="19" height="18" fill={kit.shorts} stroke="rgba(255,255,255,0.2)" />
            <rect x="61" y="98" width="19" height="18" fill={kit.shorts} stroke="rgba(255,255,255,0.2)" />
            {/* Socks */}
            <rect x="44" y="119" width="11" height="10" fill={kit.socks} />
            <rect x="65" y="119" width="11" height="10" fill={kit.socks} />
          </svg>

          <button
            type="button"
            onClick={onOpenStadium}
            className="mt-4 w-full py-2 text-xs font-semibold border border-white/15 text-[#CBD5E1] hover:border-[#C8FF00] hover:text-[#C8FF00]"
          >
            Ir para personalização do Estádio
          </button>
        </div>

        {/* Club + Kit Controls */}
        <div className="lg:col-span-8 bg-[#121820] border border-white/10 p-5 space-y-5">
          <div className="flex items-center gap-2 border-b border-white/10 pb-3">
            <Shield size={18} className="text-[#C8FF00]" />
            <h3 className="font-display text-2xl font-extrabold text-white">
              Identidade do Clube e Uniforme
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-5">
              <label className="block text-[11px] text-[#94A0B0] mb-1">Nome do clube</label>
              <input
                type="text"
                maxLength={24}
                value={ut.clubName}
                onChange={(e) => patchClub({ clubName: e.target.value })}
                className="w-full bg-[#0B0E11] border border-white/15 px-3 py-2 text-sm font-semibold text-white focus:border-[#C8FF00] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] text-[#94A0B0] mb-1">Sigla</label>
              <input
                type="text"
                maxLength={3}
                value={clubShort}
                onChange={(e) => patchClub({ clubShort: e.target.value.toUpperCase() })}
                className="w-full bg-[#0B0E11] border border-white/15 px-3 py-2 text-sm font-mono-num font-bold text-white uppercase focus:border-[#C8FF00] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-5">
              <label className="block text-[11px] text-[#94A0B0] mb-1">Liga do clube</label>
              <select
                value={homeLeague}
                onChange={(e) => patchClub({ homeLeague: e.target.value as UTLeagueId })}
                className="w-full bg-[#0B0E11] border border-white/15 px-3 py-2 text-sm font-semibold text-white focus:border-[#C8FF00] focus:outline-none"
              >
                {UT_LEAGUES.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.id}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="text-[11px] text-[#94A0B0] mb-1.5">Formato do escudo</div>
              <div className="grid grid-cols-4 gap-1.5">
                {CREST_STYLES.map((cs) => (
                  <button
                    key={cs.id}
                    type="button"
                    onClick={() => patchClub({ crestStyle: cs.id })}
                    className={`py-2 text-xs font-semibold border ${
                      crestStyle === cs.id
                        ? 'bg-[#C8FF00] text-[#0B0E11] border-[#C8FF00]'
                        : 'bg-[#0B0E11] text-[#CBD5E1] border-white/10'
                    }`}
                  >
                    {cs.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[11px] text-[#94A0B0] mb-1.5">Desenho da camisa</div>
              <div className="grid grid-cols-5 gap-1">
                {KIT_PATTERNS.map((kp) => (
                  <button
                    key={kp.id}
                    type="button"
                    onClick={() => patchKit({ pattern: kp.id })}
                    className={`py-2 text-[11px] font-semibold border ${
                      kit.pattern === kp.id
                        ? 'bg-[#C8FF00] text-[#0B0E11] border-[#C8FF00]'
                        : 'bg-[#0B0E11] text-[#CBD5E1] border-white/10'
                    }`}
                  >
                    {kp.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* All Kit Color Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2 border-t border-white/10">
            {(
              [
                ['primary', 'Camisa principal'],
                ['secondary', 'Cor secundária'],
                ['trim', 'Borda / detalhe'],
                ['shorts', 'Calção'],
                ['socks', 'Meião'],
                ['text', 'Cor do número'],
              ] as Array<[keyof ClubKit, string]>
            ).map(([field, label]) => (
              <div key={field}>
                <div className="text-[11px] text-[#94A0B0] mb-1.5 flex items-center gap-1.5">
                  <Palette size={12} /> {label}
                </div>
                <div className="flex flex-wrap gap-1.5 items-center">
                  {COLOR_SWATCHES.slice(0, 10).map((hex) => (
                    <button
                      key={`${field}_${hex}`}
                      type="button"
                      onClick={() => patchKit({ [field]: hex })}
                      className={`h-5 w-5 border ${
                        kit[field] === hex ? 'border-[#C8FF00] scale-115' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    value={String(kit[field])}
                    onChange={(e) => patchKit({ [field]: e.target.value })}
                    className="h-5 w-7 bg-transparent border border-white/20 cursor-pointer"
                    title={`Escolher cor personalizada (${label})`}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                stadiumAudio.playUIClick();
                onNotify('Visual do clube e uniforme salvos!');
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#C8FF00] text-[#0B0E11] font-display text-base font-extrabold hover:bg-[#D8FF45]"
            >
              <Check size={15} /> Visual salvo automaticamente
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Individual Player Customization */}
      <div className="bg-[#121820] border border-white/10 p-5">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <UserPen size={18} className="text-[#C8FF00]" />
            <h3 className="font-display text-2xl font-extrabold text-white">
              Personalizar Jogadores do Elenco
            </h3>
          </div>
          <span className="text-xs text-[#94A0B0]">
            Edite nome, camisa, posição e aparência de qualquer jogador
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Player list */}
          <div className="lg:col-span-5 max-h-80 overflow-y-auto space-y-1.5 pr-1">
            {ut.clubCards
              .slice()
              .sort((a, b) => b.ovr - a.ovr)
              .map((c) => {
                const active = selectedCard?.uid === c.uid;
                return (
                  <button
                    key={c.uid}
                    type="button"
                    onClick={() => setSelectedCardUid(c.uid)}
                    className={`w-full flex items-center justify-between px-3 py-2 border text-left transition-colors ${
                      active
                        ? 'bg-[#192313] border-[#C8FF00]'
                        : 'bg-[#0B0E11] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono-num text-base font-extrabold text-[#C8FF00] w-7">
                        {c.ovr}
                      </span>
                      <div className="min-w-0">
                        <div className="font-display text-base font-bold text-white truncate leading-tight">
                          {c.name}
                        </div>
                        <div className="text-[11px] text-[#94A0B0]">
                          #{c.number} · {c.position} · {RARITY_LABEL[c.rarity]}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] text-[#C8FF00] font-semibold shrink-0">Editar</span>
                  </button>
                );
              })}
          </div>

          {/* Player editor */}
          {selectedCard && (
            <div className="lg:col-span-7 bg-[#0B0E11] border border-white/10 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-[#C8FF00] font-semibold">
                    {RARITY_LABEL[selectedCard.rarity]} · OVR {selectedCard.ovr}
                  </div>
                  <div className="font-display text-2xl font-extrabold text-white leading-none">
                    {selectedCard.name}
                  </div>
                </div>
                <div
                  className="h-10 w-10 rounded-full flex items-center justify-center border-2 border-white/30"
                  style={{ backgroundColor: selectedCard.skin }}
                  title="Cor de pele atual"
                >
                  <div
                    className="h-4 w-8 -mt-5 rounded-t-full"
                    style={{ backgroundColor: selectedCard.hair }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-5">
                  <label className="block text-[11px] text-[#94A0B0] mb-1">Nome completo</label>
                  <input
                    type="text"
                    maxLength={24}
                    value={selectedCard.name}
                    onChange={(e) => patchPlayer(selectedCard.uid, { name: e.target.value })}
                    className="w-full bg-[#121820] border border-white/15 px-3 py-2 text-sm text-white focus:border-[#C8FF00] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[11px] text-[#94A0B0] mb-1">Nome na camisa</label>
                  <input
                    type="text"
                    maxLength={12}
                    value={selectedCard.shortName}
                    onChange={(e) =>
                      patchPlayer(selectedCard.uid, { shortName: e.target.value.toUpperCase() })
                    }
                    className="w-full bg-[#121820] border border-white/15 px-3 py-2 text-sm font-bold text-white uppercase focus:border-[#C8FF00] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-[#94A0B0] mb-1">Camisa</label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={selectedCard.number}
                    onChange={(e) =>
                      patchPlayer(selectedCard.uid, {
                        number: Math.max(1, Math.min(99, Number(e.target.value) || 1)),
                      })
                    }
                    className="w-full bg-[#121820] border border-white/15 px-3 py-2 text-sm font-mono-num font-bold text-white focus:border-[#C8FF00] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-[#94A0B0] mb-1">Posição</label>
                  <select
                    value={selectedCard.position}
                    onChange={(e) =>
                      patchPlayer(selectedCard.uid, { position: e.target.value as PositionCode })
                    }
                    className="w-full bg-[#121820] border border-white/15 px-2 py-2 text-sm font-bold text-white focus:border-[#C8FF00] focus:outline-none"
                  >
                    {POSITIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-[11px] text-[#94A0B0] mb-1.5">Tom de pele</div>
                  <div className="flex flex-wrap gap-2">
                    {SKIN_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => patchPlayer(selectedCard.uid, { skin: hex })}
                        className={`h-6 w-6 rounded-full border-2 ${
                          selectedCard.skin === hex ? 'border-[#C8FF00] scale-115' : 'border-white/25'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#94A0B0] mb-1.5">Cor do cabelo</div>
                  <div className="flex flex-wrap gap-2">
                    {HAIR_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => patchPlayer(selectedCard.uid, { hair: hex })}
                        className={`h-6 w-6 rounded-full border-2 ${
                          selectedCard.hair === hex ? 'border-[#C8FF00] scale-115' : 'border-white/25'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Player Training / Evolution */}
              <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#C8FF00] flex items-center gap-1.5">
                    <ArrowUpCircle size={14} /> Treino & Evolução (Bronze → Especial)
                  </div>
                  <div className="text-[11px] text-[#94A0B0] mt-0.5 font-mono-num">
                    VEL {selectedCard.stats.vel} · FIN {selectedCard.stats.fin} · PAS {selectedCard.stats.pas} · DRI {selectedCard.stats.dri} · DEF {selectedCard.stats.def} · FIS {selectedCard.stats.fis}
                  </div>
                </div>
                {selectedCard.ovr >= 99 ? (
                  <span className="text-xs font-bold text-[#C8FF00] shrink-0">OVR máximo (99)</span>
                ) : (
                  <button
                    type="button"
                    disabled={ut.coins < getEvolutionCost(selectedCard)}
                    onClick={() => handleEvolvePlayer(selectedCard)}
                    className={`px-4 py-2 font-display text-base font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                      ut.coins >= getEvolutionCost(selectedCard)
                        ? 'bg-[#C8FF00] text-[#0B0E11] hover:bg-[#D8FF45]'
                        : 'bg-[#1A212B] text-[#64748B] cursor-not-allowed'
                    }`}
                  >
                    <Coins size={14} /> Evoluir (+{selectedCard.ovr < 80 ? 3 : 2} OVR) ·{' '}
                    {getEvolutionCost(selectedCard).toLocaleString('pt-BR')}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
