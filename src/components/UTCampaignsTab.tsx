import { useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Coins,
  FastForward,
  Lock,
  Play,
  Sparkles,
  Trophy,
  ArrowLeft,
} from 'lucide-react';
import { getClubById } from '../game/data';
import { stadiumAudio } from '../game/audio';
import { CampaignMatchMeta, Difficulty, UTState, WeatherTime } from '../game/types';
import {
  UT_CAMPAIGNS,
  UTCampaignDef,
  UTCampaignStage,
  isCampaignStageUnlocked,
} from '../game/ut';
import { ClubCrest } from './ClubCrest';

function fmtCoins(n: number): string {
  return n.toLocaleString('pt-BR');
}

interface UTCampaignsTabProps {
  ut: UTState;
  onPlayStage: (
    opponentClubId: string,
    difficulty: Difficulty,
    weather: WeatherTime | undefined,
    meta: CampaignMatchMeta
  ) => void;
  onSimulateStage: (campaign: UTCampaignDef, stage: UTCampaignStage) => void;
  onClaimCampaignReward: (campaign: UTCampaignDef) => void;
}

export function UTCampaignsTab({
  ut,
  onPlayStage,
  onSimulateStage,
  onClaimCampaignReward,
}: UTCampaignsTabProps) {
  const [activeCampaignId, setActiveCampaignId] = useState<string | null>(null);

  const progressMap = ut.campaignProgress ?? {};
  const claimedSet = useMemo(() => new Set(ut.claimedCampaigns ?? []), [ut.claimedCampaigns]);

  const activeCampaign = useMemo(
    () => UT_CAMPAIGNS.find((c) => c.id === activeCampaignId) ?? null,
    [activeCampaignId]
  );

  const totalStages = useMemo(
    () => UT_CAMPAIGNS.reduce((sum, c) => sum + c.stages.length, 0),
    []
  );
  const completedStages = useMemo(
    () =>
      UT_CAMPAIGNS.reduce(
        (sum, c) => sum + (progressMap[c.id]?.length ?? 0),
        0
      ),
    [progressMap]
  );
  const conqueredCampaigns = useMemo(
    () => UT_CAMPAIGNS.filter((c) => claimedSet.has(c.id)).length,
    [claimedSet]
  );

  // CAMPAIGN ROADMAP VIEW
  if (activeCampaign) {
    const doneIds = progressMap[activeCampaign.id] ?? [];
    const doneSet = new Set(doneIds);
    const allCleared = activeCampaign.stages.every((s) => doneSet.has(s.id));
    const claimed = claimedSet.has(activeCampaign.id);
    const pct = Math.round((doneIds.length / Math.max(1, activeCampaign.stages.length)) * 100);

    return (
      <div className="mt-6 space-y-5 animate-fc-in">
        <button
          type="button"
          onClick={() => {
            stadiumAudio.playUIClick();
            setActiveCampaignId(null);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9BA6B5] hover:text-white transition-colors"
        >
          <ArrowLeft size={14} /> Voltar para todas as Campanhas
        </button>

        {/* Active Campaign Header Banner */}
        <div
          className="bg-[#121820] border p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
          style={{ borderColor: `${activeCampaign.accent}55` }}
        >
          <div className="max-w-2xl">
            <div
              className="text-[11px] font-display font-bold tracking-[0.2em] uppercase"
              style={{ color: activeCampaign.accent }}
            >
              {activeCampaign.seasonTag}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white mt-0.5 leading-none">
              {activeCampaign.title}
            </h2>
            <p className="text-sm text-[#A6B0BE] mt-2">{activeCampaign.subtitle}</p>

            <div className="mt-4 flex items-center gap-3 max-w-sm">
              <div className="flex-1 h-2 bg-[#0B0E11] border border-white/10 overflow-hidden">
                <div
                  className="h-full transition-all duration-300"
                  style={{ width: `${pct}%`, backgroundColor: activeCampaign.accent }}
                />
              </div>
              <span className="font-mono-num text-xs text-[#CBD5E1] whitespace-nowrap">
                {doneIds.length}/{activeCampaign.stages.length} fases ({pct}%)
              </span>
            </div>
          </div>

          <div className="bg-[#0B0E11] border border-white/12 p-4 min-w-[260px] flex flex-col justify-between gap-3">
            <div>
              <div className="text-[10px] font-bold tracking-[0.16em] text-[#94A0B0] uppercase">
                Grande Prêmio Final
              </div>
              <div
                className="font-display text-xl font-extrabold mt-0.5 leading-tight"
                style={{ color: activeCampaign.accent }}
              >
                {activeCampaign.rewardLabel}
              </div>
            </div>
            {claimed ? (
              <div className="py-2 text-center text-xs font-bold text-[#64748B] border border-white/10 flex items-center justify-center gap-1.5">
                <Check size={14} /> Prêmio final resgatado
              </div>
            ) : (
              <button
                type="button"
                disabled={!allCleared}
                onClick={() => onClaimCampaignReward(activeCampaign)}
                className={`w-full py-2.5 px-4 font-display text-lg font-extrabold tracking-wide flex items-center justify-center gap-2 transition-colors ${
                  allCleared
                    ? 'fc-slant bg-[#C8FF00] text-[#0B0E11] hover:bg-[#D8FF45]'
                    : 'bg-[#171E28] text-[#64748B] border border-white/10 cursor-not-allowed'
                }`}
              >
                <Sparkles size={16} />
                {allCleared ? 'Resgatar Grande Prêmio' : 'Vença todas as fases'}
              </button>
            )}
          </div>
        </div>

        {/* Sequential Stages Roadmap */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeCampaign.stages.map((stage, idx) => {
            const opp = getClubById(stage.opponentClubId);
            const cleared = doneSet.has(stage.id);
            const unlocked = isCampaignStageUnlocked(activeCampaign, idx, doneIds);

            return (
              <div
                key={stage.id}
                className={`bg-[#121820] border p-5 flex flex-col justify-between gap-4 transition-colors ${
                  cleared
                    ? 'border-[#22C55E]/50'
                    : unlocked
                    ? 'border-white/15 hover:border-[#C8FF00]/60'
                    : 'border-white/8 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="relative shrink-0">
                      <ClubCrest club={opp} size={50} />
                      {cleared && (
                        <div className="absolute -bottom-1 -right-1 h-5 w-5 bg-[#22C55E] text-[#0B0E11] flex items-center justify-center border border-[#0B0E11]">
                          <Check size={12} strokeWidth={3} />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] font-mono-num">
                        <span style={{ color: activeCampaign.accent }} className="font-bold">
                          Fase {idx + 1}
                        </span>
                        <span className="text-[#4B5563]">·</span>
                        <span className="text-[#9BA6B5]">
                          {stage.difficulty === 'Profissional' ? 'Profissional (Médio)' : stage.difficulty}
                        </span>
                        {stage.weather && (
                          <>
                            <span className="text-[#4B5563]">·</span>
                            <span className="text-[#9BA6B5]">{stage.weather}</span>
                          </>
                        )}
                      </div>
                      <h3 className="font-display text-2xl font-extrabold text-white truncate">
                        {stage.title}
                      </h3>
                      <p className="text-xs text-[#9BA6B5] mt-0.5">{stage.subtitle}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs font-mono-num">
                  <span className="text-[#94A0B0]">
                    Adversário: <strong className="text-white">{opp.name} ({opp.ovr})</strong>
                  </span>
                  <span className="text-[#C8FF00] font-bold flex items-center gap-1 whitespace-nowrap">
                    <Coins size={13} /> +{fmtCoins(stage.rewardCoins)}
                  </span>
                </div>

                {!unlocked ? (
                  <div className="w-full py-2.5 bg-[#0B0E11] border border-white/10 text-xs font-semibold text-[#64748B] flex items-center justify-center gap-1.5">
                    <Lock size={13} /> Vença a Fase {idx} para liberar
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onPlayStage(stage.opponentClubId, stage.difficulty, stage.weather, {
                          campaignId: activeCampaign.id,
                          campaignTitle: activeCampaign.title,
                          stageId: stage.id,
                          stageTitle: stage.title,
                          rewardCoins: stage.rewardCoins,
                        })
                      }
                      className="fc-slant py-2.5 bg-[#C8FF00] text-[#0B0E11] font-display text-lg font-extrabold hover:bg-[#D8FF45] flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Play size={15} fill="currentColor" /> {cleared ? 'Rejogar' : 'Jogar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSimulateStage(activeCampaign, stage)}
                      className="py-2.5 bg-[#1A222C] border border-white/15 text-white text-xs font-bold hover:border-[#C8FF00] hover:text-[#C8FF00] flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <FastForward size={14} /> Simular
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ALL CAMPAIGNS HUB
  return (
    <div className="mt-6 space-y-6 animate-fc-in">
      {/* Header Summary */}
      <div className="bg-[#121820] border border-white/10 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#C8FF00] flex items-center gap-1.5">
            <Trophy size={13} /> Turnês Temáticas do Ultimate Team
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white mt-0.5 leading-none">
            Campanhas
          </h2>
          <p className="text-sm text-[#A6B0BE] mt-1.5 max-w-2xl">
            Avance por ligas reais, clássicos sul-americanos e finais europeias. Vença cada etapa em
            campo ou simule para desbloquear pacotes Walkout, escolhas 1 de 3, cartas TOTY e um
            Ícone 92–98 garantido.
          </p>
        </div>

        <div className="flex items-center gap-6 font-mono-num shrink-0">
          <div>
            <div className="text-[10px] text-[#94A0B0] uppercase">Fases vencidas</div>
            <div className="text-2xl font-bold text-[#C8FF00]">
              {completedStages}/{totalStages}
            </div>
          </div>
          <div className="h-8 w-px bg-white/10" />
          <div>
            <div className="text-[10px] text-[#94A0B0] uppercase">Conquistadas</div>
            <div className="text-2xl font-bold text-white">
              {conqueredCampaigns}/{UT_CAMPAIGNS.length}
            </div>
          </div>
        </div>
      </div>

      {/* Campaign Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {UT_CAMPAIGNS.map((campaign) => {
          const doneIds = progressMap[campaign.id] ?? [];
          const doneCount = doneIds.length;
          const total = campaign.stages.length;
          const pct = Math.round((doneCount / Math.max(1, total)) * 100);
          const allCleared = doneCount >= total;
          const claimed = claimedSet.has(campaign.id);
          const canClaim = allCleared && !claimed;

          return (
            <div
              key={campaign.id}
              className="bg-[#121820] border border-white/12 flex flex-col justify-between overflow-hidden hover:border-white/25 transition-colors"
            >
              <div>
                <div className="h-1.5 w-full" style={{ backgroundColor: campaign.accent }} />
                <div className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[10px] font-display font-bold tracking-[0.2em] uppercase"
                      style={{ color: campaign.accent }}
                    >
                      {campaign.seasonTag}
                    </span>
                    {claimed ? (
                      <span className="text-[10px] font-bold text-[#22C55E] flex items-center gap-1">
                        <Check size={12} /> Concluída
                      </span>
                    ) : canClaim ? (
                      <span className="text-[10px] font-bold text-[#C8FF00]">
                        Prêmio pronto!
                      </span>
                    ) : (
                      <span className="font-mono-num text-[11px] text-[#94A0B0]">
                        {doneCount}/{total} fases
                      </span>
                    )}
                  </div>

                  <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1 leading-tight">
                    {campaign.title}
                  </h3>
                  <p className="text-xs text-[#9BA6B5] mt-1.5 min-h-[36px]">
                    {campaign.subtitle}
                  </p>

                  {/* Opponent crests preview */}
                  <div className="mt-4 flex items-center gap-2">
                    {campaign.stages.map((s) => {
                      const club = getClubById(s.opponentClubId);
                      const isDone = doneIds.includes(s.id);
                      return (
                        <div
                          key={s.id}
                          className={`relative p-1 bg-[#0B0E11] border ${
                            isDone ? 'border-[#22C55E]' : 'border-white/10'
                          }`}
                          title={`${club.name} (${s.difficulty === 'Profissional' ? 'Profissional · Médio' : s.difficulty})`}
                        >
                          <ClubCrest club={club} size={28} />
                          {isDone && (
                            <div className="absolute -top-1 -right-1 h-3.5 w-3.5 bg-[#22C55E] text-[#0B0E11] flex items-center justify-center">
                              <Check size={9} strokeWidth={3} />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Progress bar */}
                  <div className="mt-4 h-1.5 w-full bg-[#0B0E11] overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: campaign.accent }}
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-white/10 p-4 bg-[#0D1218] space-y-3">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="text-[#94A0B0]">Prêmio final</span>
                  <span
                    className="font-semibold text-right truncate"
                    style={{ color: campaign.accent }}
                  >
                    {campaign.rewardLabel}
                  </span>
                </div>

                {canClaim ? (
                  <button
                    type="button"
                    onClick={() => onClaimCampaignReward(campaign)}
                    className="w-full fc-slant py-2.5 bg-[#C8FF00] text-[#0B0E11] font-display text-lg font-extrabold hover:bg-[#D8FF45] flex items-center justify-center gap-1.5"
                  >
                    <Sparkles size={16} /> Resgatar prêmio
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      stadiumAudio.playUIClick();
                      setActiveCampaignId(campaign.id);
                    }}
                    className="w-full py-2.5 bg-[#171E28] border border-white/15 text-white font-display text-lg font-bold hover:border-[#C8FF00] hover:text-[#C8FF00] flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {claimed ? 'Ver fases' : doneCount > 0 ? 'Continuar campanha' : 'Iniciar campanha'}
                    <ChevronRight size={17} />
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
