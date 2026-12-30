import { useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Repeat,
  Sparkles,
  Wand2,
  Zap,
  X,
  ArrowLeft,
} from 'lucide-react';
import { Club, UTCard, UTChemStyleId, UTState } from '../game/types';
import {
  RARITY_LABEL,
  UT_CHEM_STYLES,
  UT_DMES,
  UTDMEDef,
  applyChemStyleToCard,
  autoPickCardsForDME,
  findNextAutoCompletableDME,
  isCardEligibleForDME,
} from '../game/ut';
import { stadiumAudio } from '../game/audio';
import { getClubById } from '../game/data';
import { PlayerCard } from './PlayerCard';

const ICON_CLUB: Club = {
  id: 'icone',
  name: 'Ícones Eternos',
  shortName: 'ICN',
  city: 'Lendas',
  league: 'Lendas',
  ovr: 95,
  att: 95,
  mid: 95,
  def: 94,
  defaultFormation: '4-3-3',
  crestStyle: 'diamond',
  kit: {
    primary: '#1B160C',
    secondary: '#D4AF37',
    trim: '#D4AF37',
    shorts: '#1B160C',
    socks: '#EFECE1',
    text: '#F6F3EA',
    gk: '#D4AF37',
    pattern: 'solid',
  },
  players: [],
};

function getClubForCard(card: UTCard): Club {
  if (card.clubId === 'icone') return ICON_CLUB;
  return getClubById(card.clubId);
}

function cardToDef(card: UTCard) {
  return {
    id: card.uid,
    name: card.name,
    shortName: card.shortName,
    number: card.number,
    position: card.position,
    ovr: card.ovr,
    skin: card.skin,
    hair: card.hair,
    stats: card.stats,
  };
}

function fmtCoins(n: number): string {
  return n.toLocaleString('pt-BR');
}

interface UTDMETabProps {
  ut: UTState;
  lineupSet: Set<string>;
  onUpdateUT: (updater: (prev: UTState) => UTState) => void;
  onCompleteDME: (dme: UTDMEDef, sacrificedUids: string[]) => void;
  onNotify: (msg: string) => void;
}

export function UTDMETab({
  ut,
  lineupSet,
  onUpdateUT,
  onCompleteDME,
  onNotify,
}: UTDMETabProps) {
  const [activeDmeId, setActiveDmeId] = useState<string | null>(null);
  const [pickedUids, setPickedUids] = useState<string[]>([]);
  const [chemTargetUid, setChemTargetUid] = useState<string>(
    () => ut.lineupUids.find(Boolean) ?? ut.clubCards[0]?.uid ?? ''
  );

  const activeDme = useMemo(
    () => UT_DMES.find((d) => d.id === activeDmeId) ?? null,
    [activeDmeId]
  );

  const eligibleCards = useMemo(() => {
    if (!activeDme) return [];
    return ut.clubCards
      .filter((c) => !lineupSet.has(c.uid) && isCardEligibleForDME(c, activeDme))
      .sort((a, b) => a.ovr - b.ovr);
  }, [activeDme, ut.clubCards, lineupSet]);

  const completedSet = useMemo(() => new Set(ut.completedDMEs ?? []), [ut.completedDMEs]);

  const openChallenge = (dme: UTDMEDef) => {
    stadiumAudio.playUIClick();
    setActiveDmeId(dme.id);
    setPickedUids([]);
  };

  const togglePick = (uid: string) => {
    if (!activeDme) return;
    stadiumAudio.playUIClick();
    setPickedUids((prev) => {
      if (prev.includes(uid)) return prev.filter((id) => id !== uid);
      if (prev.length >= activeDme.requiredCount) return prev;
      return [...prev, uid];
    });
  };

  const handleAutoFill = () => {
    if (!activeDme) return;
    stadiumAudio.playUIClick();
    const auto = autoPickCardsForDME(ut.clubCards, lineupSet, activeDme);
    setPickedUids(auto);
    if (auto.length < activeDme.requiredCount) {
      onNotify(
        `Você tem ${auto.length}/${activeDme.requiredCount} cartas reservas elegíveis. Abra pacotes ou compre no Mercado.`
      );
    }
  };

  const handleSubmit = () => {
    if (!activeDme) return;
    if (pickedUids.length < activeDme.requiredCount) {
      onNotify(`Selecione ${activeDme.requiredCount} cartas para enviar este DME.`);
      return;
    }
    const ids = [...pickedUids];
    setPickedUids([]);
    setActiveDmeId(null);
    onCompleteDME(activeDme, ids);
  };

  const handleAutoCompleteNextDME = () => {
    const match = findNextAutoCompletableDME(ut, lineupSet);
    if (!match) {
      stadiumAudio.playUIClick();
      onNotify('Nenhum DME pronto ainda com suas cartas reservas. Abra mais pacotes!');
      return;
    }
    stadiumAudio.playGoalRoar();
    onCompleteDME(match.dme, match.uids);
  };

  const chemTarget = ut.clubCards.find((c) => c.uid === chemTargetUid) ?? null;

  const handleApplyChem = (styleId: UTChemStyleId) => {
    const def = UT_CHEM_STYLES.find((s) => s.id === styleId);
    if (!def || !chemTarget) return;
    if (ut.coins < def.cost) {
      onNotify('Moedas insuficientes para aplicar este estilo.');
      return;
    }
    stadiumAudio.playGoalRoar();
    onUpdateUT((prev) => ({
      ...prev,
      coins: prev.coins - def.cost,
      clubCards: prev.clubCards.map((c) =>
        c.uid === chemTarget.uid ? applyChemStyleToCard(c, styleId) : c
      ),
    }));
    onNotify(`${def.label} aplicado em ${chemTarget.shortName}! (${def.summary}, +1 OVR)`);
  };

  if (activeDme) {
    const canSubmit = pickedUids.length === activeDme.requiredCount;
    return (
      <div className="mt-6 space-y-5">
        <div className="bg-[#121820] border border-white/10 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={() => {
                setActiveDmeId(null);
                setPickedUids([]);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9BA6B5] hover:text-white mb-2"
            >
              <ArrowLeft size={14} /> Voltar aos DMEs
            </button>
            <div
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: activeDme.accent }}
            >
              Desafio de Montagem de Elenco · {activeDme.repeatable ? 'Repetível' : 'Único'}
            </div>
            <h2 className="font-display text-3xl font-extrabold text-white mt-0.5">
              {activeDme.title}
            </h2>
            <p className="text-xs text-[#A6B0BE] mt-1">
              {activeDme.subtitle} · Recompensa:{' '}
              <span className="text-[#C8FF00] font-semibold">{activeDme.rewardLabel}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAutoFill}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#1A2414] border border-[#C8FF00]/50 text-xs font-bold text-[#C8FF00] hover:bg-[#C8FF00] hover:text-[#0B0E11] transition-colors"
            >
              <Wand2 size={14} /> Preencher auto
            </button>
            <button
              type="button"
              onClick={() => setPickedUids([])}
              className="inline-flex items-center gap-1 px-3 py-2.5 bg-[#1A212B] border border-white/10 text-xs font-semibold text-[#CBD5E1] hover:text-white"
            >
              <X size={14} /> Limpar
            </button>
            <button
              type="button"
              disabled={!canSubmit}
              onClick={handleSubmit}
              className={`fc-slant inline-flex items-center gap-1.5 px-6 py-2.5 font-display text-lg font-extrabold transition-colors ${
                canSubmit
                  ? 'bg-[#C8FF00] text-[#0B0E11] hover:bg-[#D8FF45]'
                  : 'bg-[#1A212B] text-[#64748B] cursor-not-allowed'
              }`}
            >
              <Sparkles size={16} /> Enviar ({pickedUids.length}/{activeDme.requiredCount})
            </button>
          </div>
        </div>

        {/* Selected Slots */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          {Array.from({ length: activeDme.requiredCount }).map((_, idx) => {
            const uid = pickedUids[idx];
            const card = uid ? ut.clubCards.find((c) => c.uid === uid) : null;
            return (
              <div
                key={idx}
                onClick={() => card && togglePick(card.uid)}
                className={`p-3 border text-center cursor-pointer transition-colors ${
                  card
                    ? 'bg-[#172112] border-[#C8FF00]/60'
                    : 'bg-[#0D1218] border-dashed border-white/20'
                }`}
              >
                {card ? (
                  <>
                    <div className="font-mono-num text-xl font-extrabold text-[#C8FF00]">
                      {card.ovr}
                    </div>
                    <div className="font-display text-sm font-bold text-white truncate">
                      {card.shortName}
                    </div>
                    <div className="text-[10px] text-[#9BA6B5]">{RARITY_LABEL[card.rarity]}</div>
                  </>
                ) : (
                  <div className="py-3 text-xs text-[#64748B] font-semibold">
                    Vaga {idx + 1}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Eligible Spare Cards */}
        <div>
          <h3 className="font-display text-xl font-bold text-white mb-3">
            Cartas reservas elegíveis ({eligibleCards.length})
          </h3>
          {eligibleCards.length === 0 ? (
            <div className="bg-[#121820] border border-white/10 p-6 text-sm text-[#9BA6B5]">
              Nenhuma carta reserva atende aos requisitos deste DME (mínimo OVR {activeDme.minOvr}
              {activeDme.requiredRarity ? `, raridade ${RARITY_LABEL[activeDme.requiredRarity]}` : ''}
              ). Cartas no time titular ficam protegidas automaticamente.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {eligibleCards.map((card) => {
                const selected = pickedUids.includes(card.uid);
                return (
                  <div key={card.uid} className="flex flex-col items-center">
                    <PlayerCard
                      player={cardToDef(card)}
                      club={getClubForCard(card)}
                      rarity={card.rarity}
                      chemStyle={card.chemStyle}
                      compact
                      selected={selected}
                      onClick={() => togglePick(card.uid)}
                      footerLabel={selected ? 'Selecionada' : `${RARITY_LABEL[card.rarity]}`}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-6">
      {/* DME Grid */}
      <div>
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <div className="text-xs font-semibold text-[#C8FF00]">
              Desafios de Montagem de Elenco · Estilo EA FC
            </div>
            <h2 className="font-display text-3xl font-extrabold text-white">DMEs ativos</h2>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleAutoCompleteNextDME}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#192313] border border-[#C8FF00]/60 text-[#C8FF00] hover:bg-[#C8FF00] hover:text-[#0B0E11] transition-colors whitespace-nowrap"
            >
              <Wand2 size={14} /> Auto-completar melhor DME
            </button>
            <span className="text-xs font-mono-num text-[#9BA6B5]">
              {completedSet.size} concluídos
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {UT_DMES.map((dme) => {
            const done = !dme.repeatable && completedSet.has(dme.id);
            const eligibleCount = ut.clubCards.filter(
              (c) => !lineupSet.has(c.uid) && isCardEligibleForDME(c, dme)
            ).length;
            const ready = eligibleCount >= dme.requiredCount;

            return (
              <div
                key={dme.id}
                className="bg-[#121820] border border-white/12 p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="h-1 w-full mb-3" style={{ backgroundColor: dme.accent }} />
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span style={{ color: dme.accent }}>
                      {dme.repeatable ? (
                        <span className="inline-flex items-center gap-1">
                          <Repeat size={12} /> Repetível
                        </span>
                      ) : (
                        'Desafio Único'
                      )}
                    </span>
                    <span className="font-mono-num text-[#9BA6B5]">
                      {eligibleCount}/{dme.requiredCount} cartas
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-extrabold text-white mt-1.5 leading-tight">
                    {dme.title}
                  </h3>
                  <p className="text-xs text-[#9BA6B5] mt-1">{dme.subtitle}</p>
                  <div className="mt-3 bg-[#0B0E11] border border-white/10 px-3 py-2 text-xs">
                    <div className="text-[10px] text-[#7D8A9C]">Recompensa</div>
                    <div className="font-semibold text-[#C8FF00] mt-0.5">{dme.rewardLabel}</div>
                  </div>
                </div>

                {done ? (
                  <div className="w-full py-2.5 text-center text-xs font-bold text-[#64748B] border border-white/10 flex items-center justify-center gap-1.5">
                    <Check size={14} /> Concluído
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => openChallenge(dme)}
                    className={`w-full py-2.5 font-display text-lg font-extrabold tracking-wide transition-colors ${
                      ready
                        ? 'bg-[#C8FF00] text-[#0B0E11] hover:bg-[#D8FF45]'
                        : 'bg-[#1A222C] border border-white/15 text-white hover:border-[#C8FF00]'
                    }`}
                  >
                    {ready ? 'Montar e Enviar' : 'Abrir Desafio'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Vantagens UT: Estilos de Entrosamento / Consumíveis */}
      <div className="bg-[#121820] border border-white/10 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#C8FF00] flex items-center gap-1.5">
              <Zap size={14} /> Vantagens de Entrosamento (Consumíveis)
            </div>
            <h3 className="font-display text-2xl font-extrabold text-white mt-0.5">
              Estilos de Química para seus jogadores
            </h3>
            <p className="text-xs text-[#9BA6B5] mt-0.5">
              Aplique bônus reais de Velocidade, Finalização, Passe, Drible, Defesa ou Físico que valem em campo!
            </p>
          </div>
          <select
            value={chemTargetUid}
            onChange={(e) => setChemTargetUid(e.target.value)}
            className="bg-[#0B0E11] border border-white/20 px-3 py-2 text-xs font-semibold text-white min-w-[210px] focus:outline-none focus:border-[#C8FF00]"
          >
            {[...ut.clubCards]
              .sort((a, b) => b.ovr - a.ovr)
              .map((c) => (
                <option key={c.uid} value={c.uid}>
                  {c.ovr} · {c.shortName} ({c.position})
                  {c.chemStyle ? ` [${c.chemStyle.toUpperCase()}]` : ''}
                </option>
              ))}
          </select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {UT_CHEM_STYLES.map((style) => {
            const affordable = ut.coins >= style.cost && Boolean(chemTarget);
            return (
              <button
                key={style.id}
                type="button"
                disabled={!affordable}
                onClick={() => handleApplyChem(style.id)}
                className={`p-3 border text-left transition-colors ${
                  affordable
                    ? 'bg-[#0B0E11] border-white/15 hover:border-[#C8FF00]'
                    : 'bg-[#0B0E11]/60 border-white/5 opacity-50 cursor-not-allowed'
                }`}
              >
                <div className="font-display text-lg font-extrabold" style={{ color: style.color }}>
                  {style.label}
                </div>
                <div className="text-[11px] font-mono-num text-white mt-0.5">{style.summary}</div>
                <div className="mt-2 flex items-center gap-1 font-mono-num text-[11px] text-[#C8FF00] font-bold">
                  <Coins size={11} /> {fmtCoins(style.cost)}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
