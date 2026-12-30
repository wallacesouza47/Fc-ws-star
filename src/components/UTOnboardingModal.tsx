import { useState } from 'react';
import { Check, ChevronRight, Sparkles, Trophy } from 'lucide-react';
import { getClubById } from '../game/data';
import { stadiumAudio } from '../game/audio';
import { Club, ClubKit, CrestStyle, UTLeagueId } from '../game/types';
import { CreateLeagueClubOptions, UT_LEAGUES } from '../game/ut';
import { ClubCrest } from './ClubCrest';

interface UTOnboardingModalProps {
  canClose?: boolean;
  onClose?: () => void;
  onComplete: (opts: CreateLeagueClubOptions) => void;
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

const COLOR_PRESETS = [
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
  '#004170',
];

export function UTOnboardingModal({ canClose = false, onClose, onComplete }: UTOnboardingModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [league, setLeague] = useState<UTLeagueId>('Brasileirão Série A');
  const [clubName, setClubName] = useState('Meu Clube FC');
  const [clubShort, setClubShort] = useState('MCF');
  const [stadiumName, setStadiumName] = useState('Arena FC 27');
  const [crestStyle, setCrestStyle] = useState<CrestStyle>('shield');
  const [kit, setKit] = useState<ClubKit>({
    primary: '#006437',
    secondary: '#FFFFFF',
    trim: '#C8FF00',
    shorts: '#FFFFFF',
    socks: '#006437',
    text: '#FFFFFF',
    gk: '#FACC15',
    pattern: 'stripes',
  });

  const handleSelectLeague = (nextLeague: UTLeagueId) => {
    stadiumAudio.playUIClick();
    setLeague(nextLeague);
    const def = UT_LEAGUES.find((l) => l.id === nextLeague);
    if (def) {
      const refClub = getClubById(def.defaultKitClubId);
      setKit({ ...refClub.kit });
      setCrestStyle(refClub.crestStyle);
    }
  };

  const previewClub: Club = {
    id: 'preview_ut',
    name: clubName.trim() || 'Meu Clube FC',
    shortName: (clubShort.trim() || 'UT').toUpperCase().slice(0, 3),
    city: league,
    league,
    ovr: 72,
    att: 73,
    mid: 71,
    def: 70,
    defaultFormation: '4-3-3',
    crestStyle,
    kit,
    players: [],
  };

  const handleFinish = () => {
    const def = UT_LEAGUES.find((l) => l.id === league) ?? UT_LEAGUES[0];
    stadiumAudio.playGoalRoar();
    onComplete({
      clubName: clubName.trim() || 'Meu Clube FC',
      clubShort: (clubShort.trim() || 'UT').toUpperCase().slice(0, 3),
      league,
      kitClubId: def.defaultKitClubId,
      crestStyle,
      customKit: { ...kit },
      stadiumName: stadiumName.trim() || 'Arena FC 27',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06080B]/95 backdrop-blur-md p-4 overflow-y-auto">
      <div className="w-full max-w-4xl bg-[#11161D] border border-white/15 p-6 sm:p-8 my-auto animate-fc-in">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <div className="text-xs font-semibold text-[#C8FF00] flex items-center gap-1.5">
              <Sparkles size={13} /> Começar do Zero · Passo {step} de 2
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white mt-0.5 leading-none">
              {step === 1 ? 'Escolha sua Liga inicial' : 'Personalize seu Clube'}
            </h2>
            <p className="text-xs sm:text-sm text-[#A6B0BE] mt-1.5">
              {step === 1
                ? 'Você começa do zero com 4.500 moedas + 3 pacotes iniciais fracos (2 Bronze Inicial + 1 Prata Básico) e dificuldade padrão Médio.'
                : 'Defina nome, sigla, escudo, uniforme e estádio — tudo aparece ao vivo nas partidas.'}
            </p>
          </div>
          {canClose && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-semibold border border-white/15 text-[#CBD5E1] hover:text-white"
            >
              Fechar
            </button>
          )}
        </div>

        {step === 1 ? (
          <div className="mt-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {UT_LEAGUES.map((l) => {
                const selected = league === l.id;
                const refClub = getClubById(l.defaultKitClubId);
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => handleSelectLeague(l.id)}
                    className={`p-4 border text-left transition-all flex items-start justify-between gap-3 ${
                      selected
                        ? 'bg-[#192313] border-[#C8FF00]'
                        : 'bg-[#161C24] border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 text-[#0B0E11]"
                          style={{ backgroundColor: l.accent }}
                        >
                          {l.shortLabel}
                        </span>
                        <span className="text-[11px] text-[#9BA6B5]">{l.country}</span>
                      </div>
                      <div className="font-display text-2xl font-extrabold text-white mt-1.5 leading-tight truncate">
                        {l.id}
                      </div>
                      <div className="text-[11px] text-[#94A0B0] mt-1 truncate">
                        {l.featuredClubs}
                      </div>
                      <div className="mt-2.5 flex items-center gap-1.5 text-[10px] font-semibold">
                        <span className="text-[#D99B66]">2× Bronze Inicial</span>
                        <span className="text-[#64748B]">+</span>
                        <span className="text-[#CBD5E1]">1× Prata Básico</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-2 shrink-0">
                      <ClubCrest club={refClub} size={36} />
                      {selected && (
                        <span className="h-5 w-5 bg-[#C8FF00] text-[#0B0E11] flex items-center justify-center">
                          <Check size={13} strokeWidth={3} />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
              <div className="flex items-center gap-2 text-xs text-[#CBD5E1]">
                <Trophy size={16} className="text-[#C8FF00]" />
                <span>
                  Começo realista: <strong className="text-[#D99B66]">2 Bronze Inicial</strong> +{' '}
                  <strong className="text-[#E2E8F0]">1 Prata Básico</strong> +{' '}
                  <strong className="text-[#C8FF00]">4.500 moedas</strong> · Padrão:{' '}
                  <strong className="text-white">Médio</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  stadiumAudio.playUIClick();
                  setStep(2);
                }}
                className="fc-slant inline-flex items-center gap-2 px-7 py-3 bg-[#C8FF00] text-[#0B0E11] font-display text-xl font-extrabold hover:bg-[#D8FF45]"
              >
                Personalizar clube <ChevronRight size={18} />
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Live Crest & Kit Preview */}
            <div className="lg:col-span-4 bg-[#0B0E11] border border-white/10 p-5 flex flex-col items-center text-center">
              <ClubCrest club={previewClub} size={86} />
              <div className="font-display text-2xl font-extrabold text-white mt-3 leading-none">
                {previewClub.name}
              </div>
              <div className="text-xs text-[#C8FF00] mt-1 font-mono-num">
                {previewClub.shortName} · {league}
              </div>

              <svg viewBox="0 0 120 120" className="w-32 h-32 mt-4" aria-label="Prévia do uniforme">
                <defs>
                  <clipPath id="onboard_shirt">
                    <path d="M36 16 L46 10 H74 L84 16 L108 36 L94 52 L82 44 V104 H38 V44 L26 52 L12 36 Z" />
                  </clipPath>
                </defs>
                <g clipPath="url(#onboard_shirt)">
                  <rect x="0" y="0" width="120" height="120" fill={kit.primary} />
                  {kit.pattern === 'stripes' && (
                    <>
                      <rect x="44" y="0" width="8" height="120" fill={kit.secondary} />
                      <rect x="68" y="0" width="8" height="120" fill={kit.secondary} />
                    </>
                  )}
                  {kit.pattern === 'hoops' && (
                    <>
                      <rect x="0" y="34" width="120" height="14" fill={kit.secondary} />
                      <rect x="0" y="64" width="120" height="14" fill={kit.secondary} />
                    </>
                  )}
                  {kit.pattern === 'halves' && (
                    <rect x="60" y="0" width="60" height="120" fill={kit.secondary} />
                  )}
                  {kit.pattern === 'sash' && (
                    <path d="M12 108 L104 12 L116 24 L24 120 Z" fill={kit.secondary} />
                  )}
                </g>
                <path
                  d="M36 16 L46 10 H74 L84 16 L108 36 L94 52 L82 44 V104 H38 V44 L26 52 L12 36 Z"
                  fill="none"
                  stroke={kit.trim}
                  strokeWidth="2.5"
                />
                <text
                  x="60"
                  y="72"
                  textAnchor="middle"
                  fill={kit.text}
                  fontFamily="'Barlow Condensed', sans-serif"
                  fontWeight="800"
                  fontSize="30"
                >
                  10
                </text>
              </svg>

              <div className="text-[11px] text-[#94A0B0] mt-2">
                Estádio: <span className="text-white font-semibold">{stadiumName || 'Arena FC 27'}</span>
              </div>
            </div>

            {/* Identity & Kit Controls */}
            <div className="lg:col-span-8 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-[#94A0B0] mb-1">Nome do clube</label>
                  <input
                    type="text"
                    maxLength={24}
                    value={clubName}
                    onChange={(e) => setClubName(e.target.value)}
                    className="w-full bg-[#0B0E11] border border-white/15 px-3 py-2 text-sm font-semibold text-white focus:border-[#C8FF00] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#94A0B0] mb-1">Sigla (3 letras)</label>
                  <input
                    type="text"
                    maxLength={3}
                    value={clubShort}
                    onChange={(e) => setClubShort(e.target.value.toUpperCase())}
                    className="w-full bg-[#0B0E11] border border-white/15 px-3 py-2 text-sm font-mono-num font-bold text-white uppercase focus:border-[#C8FF00] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-[#94A0B0] mb-1">Nome do seu estádio</label>
                <input
                  type="text"
                  maxLength={28}
                  value={stadiumName}
                  onChange={(e) => setStadiumName(e.target.value)}
                  className="w-full bg-[#0B0E11] border border-white/15 px-3 py-2 text-sm font-semibold text-white focus:border-[#C8FF00] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-[11px] text-[#94A0B0] mb-1.5">Formato do escudo</div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {CREST_STYLES.map((cs) => (
                      <button
                        key={cs.id}
                        type="button"
                        onClick={() => setCrestStyle(cs.id)}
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
                  <div className="text-[11px] text-[#94A0B0] mb-1.5">Desenho do uniforme</div>
                  <div className="grid grid-cols-5 gap-1">
                    {KIT_PATTERNS.map((kp) => (
                      <button
                        key={kp.id}
                        type="button"
                        onClick={() => setKit((k) => ({ ...k, pattern: kp.id }))}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <div className="text-[11px] text-[#94A0B0] mb-1.5">Cor principal</div>
                  <div className="flex flex-wrap gap-1.5">
                    {COLOR_PRESETS.map((hex) => (
                      <button
                        key={`p_${hex}`}
                        type="button"
                        onClick={() =>
                          setKit((k) => ({
                            ...k,
                            primary: hex,
                            socks: hex,
                            text: hex === '#FFFFFF' || hex === '#C8FF00' || hex === '#FCD116' ? '#0B0E11' : '#FFFFFF',
                          }))
                        }
                        className={`h-6 w-6 border-2 ${kit.primary === hex ? 'border-[#C8FF00] scale-110' : 'border-white/20'}`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] text-[#94A0B0] mb-1.5">Cor secundária</div>
                  <div className="flex flex-wrap gap-1.5">
                    {COLOR_PRESETS.map((hex) => (
                      <button
                        key={`s_${hex}`}
                        type="button"
                        onClick={() => setKit((k) => ({ ...k, secondary: hex, trim: hex }))}
                        className={`h-6 w-6 border-2 ${kit.secondary === hex ? 'border-[#C8FF00] scale-110' : 'border-white/20'}`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2.5 text-sm font-semibold border border-white/15 text-[#CBD5E1] hover:text-white"
                >
                  Voltar à liga
                </button>
                <button
                  type="button"
                  onClick={handleFinish}
                  className="fc-slant inline-flex items-center gap-2 px-7 py-3 bg-[#C8FF00] text-[#0B0E11] font-display text-xl font-extrabold hover:bg-[#D8FF45]"
                >
                  <Sparkles size={18} /> Criar clube e abrir prêmio
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
