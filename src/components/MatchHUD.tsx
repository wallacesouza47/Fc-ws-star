import { Volume2, VolumeX, Pause, Play, RotateCcw, Home, Shield } from 'lucide-react';
import { BroadcastHUDState, Club, FormationId, Mentality } from '../game/types';
import { ClubCrest } from './ClubCrest';

interface MatchHUDProps {
  hud: BroadcastHUDState;
  homeClub: Club;
  awayClub: Club;
  muted: boolean;
  showControls: boolean;
  homeFormation: FormationId;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onChangeFormation: (f: FormationId) => void;
  onChangeMentality: (m: Mentality) => void;
  onStartSecondHalf: () => void;
  onRestart: () => void;
  onQuit: () => void;
  onTouchInput: (partial: Record<string, number | boolean>) => void;
  isCopaMatch?: boolean;
  onContinueCopa?: () => void;
  isUTMatch?: boolean;
  utCoinsEarned?: number | null;
  campaignResultLabel?: string | null;
  stadiumName?: string;
  onContinueUT?: () => void;
}

const FORMATIONS: FormationId[] = ['4-3-3', '4-4-2', '4-2-3-1', '3-5-2', '5-3-2'];

export function MatchHUD({
  hud,
  homeClub,
  awayClub,
  muted,
  showControls,
  homeFormation,
  onToggleMute,
  onTogglePause,
  onChangeFormation,
  onChangeMentality,
  onStartSecondHalf,
  onRestart,
  onQuit,
  onTouchInput,
  isCopaMatch = false,
  onContinueCopa,
  isUTMatch = false,
  utCoinsEarned = null,
  campaignResultLabel = null,
  stadiumName,
  onContinueUT,
}: MatchHUDProps) {
  const totalPoss = hud.stats.homePossessionFrames + hud.stats.awayPossessionFrames || 1;
  const homePoss = Math.round((hud.stats.homePossessionFrames / totalPoss) * 100);
  const awayPoss = 100 - homePoss;

  // Compute Craque da Partida from match goal log (or highest OVR player on winning side)
  const motmLabel = (() => {
    if (hud.goals.length > 0) {
      const counts: Record<string, number> = {};
      for (const g of hud.goals) {
        const key = `${g.scorer} (${g.team === 'home' ? homeClub.shortName : awayClub.shortName})`;
        counts[key] = (counts[key] ?? 0) + 1;
      }
      const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
      return `${best[0]} · ${best[1]} gol${best[1] > 1 ? 's' : ''}`;
    }
    const pool = hud.homeScore >= hud.awayScore ? homeClub.players : awayClub.players;
    const star = [...pool].sort((a, b) => b.ovr - a.ovr)[0];
    return star ? `${star.name} (${star.ovr})` : null;
  })();

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5 select-none">
      {/* TOP BAR: FC 27 Broadcast Scorebug (left) + Quick controls (right) */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto flex flex-col gap-1.5">
          {/* EA FC Ultimate Team stacked broadcast scorebug */}
          <div className="flex flex-col shadow-2xl border border-white/12 overflow-hidden bg-[#0A0E12]/94 min-w-[148px]">
            <div className="flex items-stretch">
              <div className="bg-[#22C55E] px-2 flex items-center justify-center">
                <span className="font-display text-base font-extrabold italic leading-none text-[#06120B]">
                  FC
                </span>
              </div>
              <div className="flex-1 divide-y divide-white/10">
                <div className="flex items-center justify-between gap-3 px-2.5 py-0.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="block w-1.5 h-3.5"
                      style={{ backgroundColor: homeClub.kit.primary }}
                    />
                    <span className="font-display text-sm font-extrabold tracking-wide text-white leading-none">
                      {homeClub.shortName}
                    </span>
                  </div>
                  <span className="font-mono-num text-base font-extrabold text-[#C8FF00] leading-none w-5 text-right">
                    {hud.homeScore}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 px-2.5 py-0.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="block w-1.5 h-3.5"
                      style={{ backgroundColor: awayClub.kit.primary }}
                    />
                    <span className="font-display text-sm font-extrabold tracking-wide text-white leading-none">
                      {awayClub.shortName}
                    </span>
                  </div>
                  <span className="font-mono-num text-base font-extrabold text-white leading-none w-5 text-right">
                    {hud.awayScore}
                  </span>
                </div>
              </div>
            </div>
            <div className="bg-[#11171F] border-t border-white/10 px-2.5 py-0.5 flex items-center justify-between text-[11px] font-mono-num">
              <span className="text-[#86EFAC] font-bold">
                {isUTMatch ? 'FUT' : isCopaMatch ? 'COPA' : 'LIVE'}
              </span>
              <span className="font-bold text-[#F4F6F8]">
                {hud.phase === 'SHOOTOUT' ? 'PÊN' : hud.displayClock}
              </span>
            </div>
          </div>

          {/* Penalty shootout counter row */}
          {hud.phase === 'SHOOTOUT' && (
            <div className="bg-[#0B0E11]/90 border border-[#C8FF00]/40 px-3 py-1 flex items-center gap-3 text-xs font-mono-num">
              <span className="text-[#C8FF00] font-semibold">PÊNALTIS</span>
              <span className="text-white font-bold">
                {homeClub.shortName} {hud.homePens} × {hud.awayPens} {awayClub.shortName}
              </span>
              <span className="text-[#94A0B0]">
                · {hud.penTurn === 'home' ? 'SUA COBRANÇA' : 'DEFENDA!'}
              </span>
            </div>
          )}

          {/* Subtle live possession / set-piece row */}
          <div className="flex items-center gap-2">
            {hud.phase === 'PLAYING' && (
              <div className="text-[10px] font-mono-num font-bold text-[#CBD5E1] bg-[#0B0E11]/78 px-2 py-0.5 border border-white/10">
                POSSE <span className="text-[#C8FF00]">{homePoss}%</span> · {awayPoss}%
              </div>
            )}
            {hud.setPieceLabel && hud.phase !== 'SHOOTOUT' && (
              <div className="text-xs font-display font-bold tracking-wider text-[#C8FF00] bg-[#0B0E11]/85 px-2.5 py-0.5 border border-[#C8FF00]/30">
                {hud.setPieceLabel}
              </div>
            )}
          </div>
        </div>

        {/* Right utility actions + subtle FUT broadcast watermark */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          {isUTMatch && (
            <div className="hidden md:flex items-center justify-center px-2.5 h-9 border border-white/25 text-xs font-display font-extrabold italic tracking-widest text-white/65 bg-[#0B0E11]/35">
              FUT
            </div>
          )}
          {/* Mentality toggle */}
          <div className="hidden sm:flex items-center bg-[#0B0E11]/88 border border-white/10 p-0.5">
            {(['DEF', 'BAL', 'OFE'] as Mentality[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onChangeMentality(m)}
                className={`px-2 py-1 text-[11px] font-display font-bold tracking-wider transition-colors whitespace-nowrap shrink-0 ${
                  hud.mentality === m
                    ? 'bg-[#C8FF00] text-[#0B0E11]'
                    : 'text-[#9BA6B5] hover:text-white'
                }`}
                title={`Mentalidade ${m}`}
              >
                {m}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            className="h-9 w-9 flex items-center justify-center bg-[#0B0E11]/88 border border-white/10 text-[#D1D7DF] hover:text-white hover:border-white/30 transition-colors"
            aria-label={muted ? 'Ativar áudio' : 'Silenciar áudio'}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <button
            type="button"
            onClick={onTogglePause}
            className="h-9 w-9 flex items-center justify-center bg-[#0B0E11]/88 border border-white/10 text-[#D1D7DF] hover:text-white hover:border-white/30 transition-colors"
            aria-label="Pausar partida"
          >
            <Pause size={16} />
          </button>
        </div>
      </div>

      {/* CENTER: Goal / Kickoff / Event Toast Broadcast Wipe */}
      <div className="flex flex-col items-center justify-center gap-3">
        {hud.bannerText && hud.phase !== 'HALFTIME' && hud.phase !== 'FULLTIME' && (
          <div className="animate-fc-goal bg-[#0B0E11]/94 border-y-2 border-[#C8FF00] px-10 py-3.5 shadow-2xl text-center">
            <div className="font-display text-4xl sm:text-5xl font-extrabold tracking-wide text-[#C8FF00] leading-none">
              {hud.bannerText}
            </div>
            {hud.bannerSub && (
              <div className="mt-1 font-sans text-sm sm:text-base font-semibold tracking-wide text-white">
                {hud.bannerSub}
              </div>
            )}
          </div>
        )}

        {hud.toastText && !hud.bannerText && (
          <div className="bg-[#0B0E11]/88 border border-white/15 px-4 py-1 text-xs font-display font-bold tracking-widest text-[#C8FF00]">
            {hud.toastText}
          </div>
        )}
      </div>

      {/* BOTTOM BAR: Active player indicator (left) + Compact key hints (right) */}
      <div className="flex items-end justify-between gap-4">
        {/* Active controlled player */}
        <div className="bg-[#0B0E11]/88 border border-white/10 px-3 py-2 min-w-[148px]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="font-mono-num text-xs font-bold text-[#C8FF00]">
                #{hud.activePlayerNumber}
              </span>
              <span className="font-display text-base font-bold tracking-wide text-white whitespace-nowrap">
                {hud.activePlayerName}
              </span>
            </div>
          </div>
          <div className="mt-1.5 h-1 w-full bg-white/10 overflow-hidden">
            <div
              className="h-full transition-all duration-100"
              style={{
                width: `${Math.round(hud.activePlayerStamina * 100)}%`,
                backgroundColor: hud.activePlayerStamina > 0.35 ? '#C8FF00' : '#EF4444',
              }}
            />
          </div>
        </div>

        {/* Desktop compact key hints (zero-clutter) */}
        {showControls && (
          <div className="hidden lg:flex items-center gap-4 bg-[#0B0E11]/82 border border-white/10 px-3.5 py-2 text-[11px] text-[#B8C2D0]">
            <span className="whitespace-nowrap">
              <kbd className="font-mono-num text-white font-bold mr-1">WASD</kbd> Mover
            </span>
            <span className="whitespace-nowrap">
              <kbd className="font-mono-num text-white font-bold mr-1">Shift</kbd> Correr
            </span>
            <span className="whitespace-nowrap">
              <kbd className="font-mono-num text-[#C8FF00] font-bold mr-1">J</kbd> {hud.hasBall ? 'Passe' : 'Desarme'}
            </span>
            <span className="whitespace-nowrap">
              <kbd className="font-mono-num text-[#C8FF00] font-bold mr-1">K/Espaço</kbd> {hud.hasBall ? 'Chute' : 'Carrinho'}
            </span>
            <span className="whitespace-nowrap">
              <kbd className="font-mono-num text-white font-bold mr-1">L</kbd> {hud.hasBall ? 'Enfiada' : 'Trocar'}
            </span>
            <span className="whitespace-nowrap">
              <kbd className="font-mono-num text-white font-bold mr-1">I</kbd> Cruzamento
            </span>
            <span className="whitespace-nowrap">
              <kbd className="font-mono-num text-white font-bold mr-1">U</kbd> Drible/Colocado
            </span>
          </div>
        )}

        {/* Mobile Touch Controls */}
        <div className="pointer-events-auto flex lg:hidden items-center gap-2">
          <button
            type="button"
            onTouchStart={() => onTouchInput({ pass: true })}
            onTouchEnd={() => onTouchInput({ pass: false })}
            className="h-12 w-12 bg-[#0B0E11]/88 border border-white/20 text-white font-display font-bold text-xs active:bg-[#C8FF00] active:text-[#0B0E11]"
          >
            {hud.hasBall ? 'PAS' : 'MARC'}
          </button>
          <button
            type="button"
            onTouchStart={() => onTouchInput({ through: true })}
            onTouchEnd={() => onTouchInput({ through: false })}
            className="h-12 w-12 bg-[#0B0E11]/88 border border-white/20 text-white font-display font-bold text-xs active:bg-[#C8FF00] active:text-[#0B0E11]"
          >
            {hud.hasBall ? 'ENF' : 'TROC'}
          </button>
          <button
            type="button"
            onTouchStart={() => onTouchInput({ shoot: true })}
            onTouchEnd={() => onTouchInput({ shoot: false })}
            className="h-14 w-14 bg-[#C8FF00] text-[#0B0E11] font-display font-extrabold text-sm active:scale-95"
          >
            {hud.hasBall ? 'CHUT' : 'CARR'}
          </button>
        </div>
      </div>

      {/* PAUSE OVERLAY */}
      {hud.phase === 'PAUSED' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#07090C]/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-[#11161D] border border-white/12 p-6 sm:p-8 shadow-2xl animate-fc-in">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h2 className="font-display text-3xl font-extrabold tracking-wide text-white">
                  Partida pausada
                </h2>
                <p className="text-xs text-[#94A0B0] mt-0.5 font-mono-num">
                  {homeClub.name} {hud.homeScore} × {hud.awayScore} {awayClub.name} · {hud.displayClock}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <ClubCrest club={homeClub} size={34} />
                <ClubCrest club={awayClub} size={34} />
              </div>
            </div>

            <div className="mt-5">
              <div className="text-xs font-semibold text-[#94A0B0] mb-2 flex items-center gap-1.5">
                <Shield size={14} /> Formação do time
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {FORMATIONS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => onChangeFormation(f)}
                    className={`py-2 text-xs font-mono-num font-bold border transition-colors ${
                      homeFormation === f
                        ? 'bg-[#C8FF00] text-[#0B0E11] border-[#C8FF00]'
                        : 'bg-[#171E28] text-[#D1D7DF] border-white/10 hover:border-white/30'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-[#B8C2D0] border-t border-white/10 pt-4">
              <div><strong className="text-white">WASD / Setas</strong> Mover</div>
              <div><strong className="text-white">Shift</strong> Correr</div>
              <div><strong className="text-[#C8FF00]">J / Enter</strong> Passe</div>
              <div><strong className="text-[#C8FF00]">K / Espaço</strong> Chute / Carrinho</div>
              <div><strong className="text-white">L / Q</strong> Enfiada / Trocar</div>
              <div><strong className="text-white">I / U</strong> Cruzamento / Drible</div>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={onTogglePause}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-4 bg-[#C8FF00] text-[#0B0E11] font-display text-lg font-extrabold tracking-wide hover:bg-[#D8FF45] transition-colors"
              >
                <Play size={18} fill="currentColor" /> Continuar
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="flex items-center justify-center gap-2 py-3 px-4 bg-[#1B222C] text-white border border-white/12 font-display text-lg font-bold tracking-wide hover:bg-[#252E3C] transition-colors"
              >
                <RotateCcw size={16} /> Reiniciar
              </button>
              <button
                type="button"
                onClick={onQuit}
                className="flex items-center justify-center gap-2 py-3 px-4 bg-[#1B222C] text-[#D1D7DF] border border-white/12 font-display text-lg font-bold tracking-wide hover:text-white hover:bg-[#252E3C] transition-colors"
              >
                <Home size={16} /> Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HALFTIME & FULLTIME BROADCAST STATS SHEET */}
      {(hud.phase === 'HALFTIME' || hud.phase === 'FULLTIME') && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#07090C]/86 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl bg-[#11161D] border border-white/12 p-6 sm:p-8 shadow-2xl animate-fc-in">
            <div className="text-center text-xs font-semibold tracking-wider text-[#C8FF00]">
              {hud.phase === 'HALFTIME' ? 'Intervalo' : 'Fim de jogo'}
              {stadiumName ? ` · ${stadiumName}` : ''}
            </div>

            {/* Scoreboard header */}
            <div className="mt-3 flex items-center justify-center gap-5 sm:gap-8 pb-5 border-b border-white/10">
              <div className="flex items-center gap-3">
                <ClubCrest club={homeClub} size={52} />
                <div className="text-left">
                  <div className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-none">
                    {homeClub.name}
                  </div>
                  <div className="text-xs text-[#94A0B0] mt-1">{homeClub.shortName}</div>
                </div>
              </div>

              <div className="text-center">
                <div className="font-mono-num text-4xl sm:text-5xl font-bold text-white leading-none">
                  <span className="text-[#C8FF00]">{hud.homeScore}</span>
                  <span className="mx-2 text-[#4B5563]">×</span>
                  <span>{hud.awayScore}</span>
                </div>
                {(hud.homePens > 0 || hud.awayPens > 0) && (
                  <div className="font-mono-num text-xs text-[#C8FF00] mt-1">
                    Pênaltis: {hud.homePens} × {hud.awayPens}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-none">
                    {awayClub.name}
                  </div>
                  <div className="text-xs text-[#94A0B0] mt-1">{awayClub.shortName}</div>
                </div>
                <ClubCrest club={awayClub} size={52} />
              </div>
            </div>

            {/* Goal scorers */}
            {hud.goals.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-[#CBD5E1] border-b border-white/10 pb-3">
                {hud.goals.map((g, i) => (
                  <span key={`${g.minute}_${i}`} className="font-mono-num">
                    <span className={g.team === 'home' ? 'text-[#C8FF00]' : 'text-white'}>
                      {g.scorer}
                    </span>{' '}
                    {g.minute}'{g.isPenalty ? ' (P)' : ''}
                  </span>
                ))}
              </div>
            )}

            {/* Stats table */}
            <div className="mt-5 space-y-2.5 text-sm">
              {[
                { label: 'Posse de bola', h: `${homePoss}%`, a: `${awayPoss}%`, ratio: homePoss / 100 },
                {
                  label: 'Finalizações (No gol)',
                  h: `${hud.stats.homeShots} (${hud.stats.homeOnTarget})`,
                  a: `${hud.stats.awayShots} (${hud.stats.awayOnTarget})`,
                  ratio: (hud.stats.homeShots || 0.5) / ((hud.stats.homeShots + hud.stats.awayShots) || 1),
                },
                {
                  label: 'Gols esperados (xG)',
                  h: hud.stats.homeXG.toFixed(2),
                  a: hud.stats.awayXG.toFixed(2),
                  ratio: (hud.stats.homeXG || 0.5) / ((hud.stats.homeXG + hud.stats.awayXG) || 1),
                },
                {
                  label: 'Passes tentados',
                  h: String(hud.stats.homePasses),
                  a: String(hud.stats.awayPasses),
                  ratio: (hud.stats.homePasses || 0.5) / ((hud.stats.homePasses + hud.stats.awayPasses) || 1),
                },
                {
                  label: 'Desarmes',
                  h: String(hud.stats.homeTackles),
                  a: String(hud.stats.awayTackles),
                  ratio: (hud.stats.homeTackles || 0.5) / ((hud.stats.homeTackles + hud.stats.awayTackles) || 1),
                },
                {
                  label: 'Escanteios · Faltas',
                  h: `${hud.stats.homeCorners} · ${hud.stats.homeFouls}`,
                  a: `${hud.stats.awayCorners} · ${hud.stats.awayFouls}`,
                  ratio: 0.5,
                },
              ].map((row) => (
                <div key={row.label}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-mono-num font-bold text-[#C8FF00] w-20 text-left">{row.h}</span>
                    <span className="text-[#94A0B0] font-medium">{row.label}</span>
                    <span className="font-mono-num font-bold text-white w-20 text-right">{row.a}</span>
                  </div>
                  <div className="h-1.5 w-full bg-[#1F2937] flex overflow-hidden">
                    <div
                      className="h-full bg-[#C8FF00]"
                      style={{ width: `${Math.max(8, Math.min(92, row.ratio * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Man of the Match & UT Coins Reward */}
            {hud.phase === 'FULLTIME' && motmLabel && (
              <div className="mt-5 bg-[#121820] border border-white/10 px-4 py-2.5 flex items-center justify-between text-xs">
                <span className="text-[#9BA6B5] font-medium">Craque da partida</span>
                <span className="font-display text-base font-bold text-white">{motmLabel}</span>
              </div>
            )}
            {hud.phase === 'FULLTIME' && isUTMatch && utCoinsEarned !== null && (
              <div className="mt-2.5 bg-[#162111] border border-[#C8FF00]/50 px-4 py-3 flex items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-white">
                  {campaignResultLabel ?? 'Recompensa Squad Battles'}
                </span>
                <span className="font-mono-num font-bold text-[#C8FF00] whitespace-nowrap">
                  +{utCoinsEarned.toLocaleString('pt-BR')} moedas
                </span>
              </div>
            )}

            {/* Actions */}
            <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
              {hud.phase === 'HALFTIME' ? (
                <button
                  type="button"
                  onClick={onStartSecondHalf}
                  className="flex-1 py-3 px-6 bg-[#C8FF00] text-[#0B0E11] font-display text-xl font-extrabold tracking-wide hover:bg-[#D8FF45] transition-colors"
                >
                  Iniciar 2º Tempo
                </button>
              ) : isUTMatch && onContinueUT ? (
                <button
                  type="button"
                  onClick={onContinueUT}
                  className="flex-1 py-3 px-6 bg-[#C8FF00] text-[#0B0E11] font-display text-xl font-extrabold tracking-wide hover:bg-[#D8FF45] transition-colors"
                >
                  Voltar ao Ultimate Team
                </button>
              ) : isCopaMatch && onContinueCopa ? (
                <button
                  type="button"
                  onClick={onContinueCopa}
                  className="flex-1 py-3 px-6 bg-[#C8FF00] text-[#0B0E11] font-display text-xl font-extrabold tracking-wide hover:bg-[#D8FF45] transition-colors"
                >
                  Ver chaveamento da Copa
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRestart}
                  className="flex-1 py-3 px-6 bg-[#C8FF00] text-[#0B0E11] font-display text-xl font-extrabold tracking-wide hover:bg-[#D8FF45] transition-colors"
                >
                  Jogar novamente
                </button>
              )}
              <button
                type="button"
                onClick={onQuit}
                className="py-3 px-6 bg-[#1B222C] text-white border border-white/12 font-display text-lg font-bold tracking-wide hover:bg-[#252E3C] transition-colors"
              >
                Voltar ao menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
