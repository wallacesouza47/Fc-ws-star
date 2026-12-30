import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Check,
  Coins,
  ArrowLeftRight,
  Trash2,
  RotateCcw,
  Plus,
  FastForward,
  Trophy,
  Wand2,
  Repeat,
  Box,
  Maximize2,
  Tag,
  X,
  PackageOpen,
} from 'lucide-react';
import { CLUBS, FORMATION_LAYOUTS, getClubById } from '../game/data';
import { stadiumAudio } from '../game/audio';
import {
  CampaignMatchMeta,
  CardRarity,
  Club,
  Difficulty,
  FormationId,
  UTCard,
  UTState,
  WeatherTime,
} from '../game/types';
import {
  CreateLeagueClubOptions,
  RARITY_LABEL,
  RARITY_RANK,
  SimulatedMatchOutcome,
  UT_CAMPAIGNS,
  UT_DIVISIONS,
  UT_OBJECTIVES,
  UT_PACKS,
  UTCampaignDef,
  UTCampaignStage,
  UTDMEDef,
  buildUTClubForMatch,
  calculateUTTeamChemistry,
  calculateUTTeamRatings,
  createLeagueStarterUTState,
  createTransferListing,
  evaluateTransferSales,
  generateMarketListings,
  getBalancedMediumLineupUids,
  getBestLineupUids,
  getCardMarketPrice,
  getCurrentDivision,
  getQuickSellValue,
  getSaleChanceInfo,
  getTeamTier,
  getWeakSpareCards,
  openGuaranteedIconReward,
  openGuaranteedSpecialOrTotyReward,
  openPlayerPick,
  openUTPack,
  openUpgradeReward,
  posGroup,
  simulateUTMatch,
} from '../game/ut';
import { ClubCrest } from './ClubCrest';
import { PlayerCard } from './PlayerCard';
import { UTCampaignsTab } from './UTCampaignsTab';
import { UTCustomizeTab } from './UTCustomizeTab';
import { UTDMETab } from './UTDMETab';
import { UTOnboardingModal } from './UTOnboardingModal';
import { UTStadiumTab } from './UTStadiumTab';
import { UTWalletTab } from './UTWalletTab';
import { WalkoutFigure } from './WalkoutFigure';
import { Player3DAnim, Player3DCameraView, Player3DViewer } from './Player3DViewer';
import { Player3DModal } from './Player3DModal';

function getRarityAccent(rarity?: CardRarity): string {
  if (rarity === 'toty') return '#F5C542';
  if (rarity === 'icone') return '#EFECE1';
  if (rarity === 'especial') return '#C8FF00';
  if (rarity === 'ouro') return '#FACC15';
  if (rarity === 'prata') return '#E2E8F0';
  return '#D99B66';
}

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

function cardToPlayerDef(card: UTCard) {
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

type UTTab =
  | 'OVERVIEW'
  | 'SQUAD'
  | 'CAMPAIGNS'
  | 'DME'
  | 'CUSTOMIZE'
  | 'STADIUM'
  | 'PACKS'
  | 'WALLET'
  | 'MARKET'
  | 'TRANSFERS'
  | 'CLUB';
type PosFilter = 'TODOS' | 'GOL' | 'DEF' | 'MEI' | 'ATA';

interface UTScreenProps {
  ut: UTState;
  difficulty: Difficulty;
  initialTab?: UTTab;
  onUpdateUT: (updater: (prev: UTState) => UTState) => void;
  onPlaySquadBattles: (opponentClubId: string, difficulty: Difficulty) => void;
  onPlayCampaignStage: (
    opponentClubId: string,
    difficulty: Difficulty,
    weather: WeatherTime | undefined,
    meta: CampaignMatchMeta
  ) => void;
}

const FORMATIONS: FormationId[] = ['4-3-3', '4-4-2', '4-2-3-1', '3-5-2', '5-3-2'];
const DIFFS: Difficulty[] = ['Iniciante', 'Profissional', 'Internacional', 'Lendário'];
const DIFF_LABEL: Record<Difficulty, string> = {
  Iniciante: 'Iniciante (Fácil)',
  Profissional: 'Médio',
  Internacional: 'Internacional',
  Lendário: 'Lendário',
};

export function UTScreen({
  ut,
  difficulty,
  initialTab,
  onUpdateUT,
  onPlaySquadBattles,
  onPlayCampaignStage,
}: UTScreenProps) {
  const [tab, setTab] = useState<UTTab>(() => initialTab ?? 'OVERVIEW');
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [posFilter, setPosFilter] = useState<PosFilter>('TODOS');
  const [rarityFilter, setRarityFilter] = useState<'TODAS' | CardRarity>('TODAS');
  const [sbDiff, setSbDiff] = useState<Difficulty>(difficulty);
  const [sbOppId, setSbOppId] = useState<string>(
    () => CLUBS[Math.floor(Math.random() * CLUBS.length)].id
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(
    () => ut.setupComplete === false
  );
  const [lastSimResult, setLastSimResult] = useState<{
    oppName: string;
    outcome: SimulatedMatchOutcome;
  } | null>(null);
  const [captainAnim, setCaptainAnim] = useState<Player3DAnim>('idle');
  const [captainView, setCaptainView] = useState<Player3DCameraView>('full');
  const [inspectCard, setInspectCard] = useState<{
    card: UTCard;
    source: 'club' | 'market' | 'reveal' | 'squad';
    listingId?: string;
    price?: number;
  } | null>(null);
  const [listModalCard, setListModalCard] = useState<UTCard | null>(null);
  const [listPriceInput, setListPriceInput] = useState<number>(1000);
  const [playerPick, setPlayerPick] = useState<{
    title: string;
    cards: UTCard[];
  } | null>(null);

  // Pack reveal state (FLASH -> WALKOUT for 85+ -> REVEAL)
  const [packReveal, setPackReveal] = useState<{
    packName: string;
    cards: UTCard[];
    stage: 'FLASH' | 'WALKOUT' | 'REVEAL';
    soldUids: string[];
  } | null>(null);
  const revealTimersRef = useRef<number[]>([]);

  const clearRevealTimers = () => {
    for (const id of revealTimersRef.current) window.clearTimeout(id);
    revealTimersRef.current = [];
  };

  useEffect(() => () => clearRevealTimers(), []);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((cur) => (cur === msg ? null : cur));
    }, 2400);
  };

  const lineupCards = useMemo(() => {
    return ut.lineupUids.map((uid) => ut.clubCards.find((c) => c.uid === uid) ?? null);
  }, [ut.lineupUids, ut.clubCards]);

  const validLineup = useMemo(
    () => lineupCards.filter((c): c is UTCard => Boolean(c)),
    [lineupCards]
  );

  const ratings = useMemo(() => calculateUTTeamRatings(validLineup), [validLineup]);
  const chemistry = useMemo(
    () => calculateUTTeamChemistry(validLineup, ut.formation),
    [validLineup, ut.formation]
  );

  const lineupSet = useMemo(() => new Set(ut.lineupUids), [ut.lineupUids]);
  const userClub = useMemo(() => buildUTClubForMatch(ut), [ut]);
  const captainCard = useMemo(() => {
    const pool = validLineup.length > 0 ? validLineup : ut.clubCards;
    if (pool.length === 0) return null;
    return [...pool].sort((a, b) => b.ovr - a.ovr || RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity])[0];
  }, [validLineup, ut.clubCards]);

  const triggerReveal = (packName: string, pulled: UTCard[]) => {
    const headline = pulled[0];
    const isWalkout = Boolean(headline && headline.ovr >= 85);

    stadiumAudio.playKick(isWalkout ? 0.95 : 0.7);
    if (headline && (headline.rarity === 'icone' || headline.rarity === 'toty' || isWalkout)) {
      stadiumAudio.playGoalRoar();
    }

    clearRevealTimers();
    setPackReveal({
      packName,
      cards: pulled,
      stage: 'FLASH',
      soldUids: [],
    });

    if (isWalkout) {
      const t1 = window.setTimeout(() => {
        setPackReveal((cur) => (cur ? { ...cur, stage: 'WALKOUT' } : cur));
      }, 720);
      const t2 = window.setTimeout(() => {
        setPackReveal((cur) => (cur ? { ...cur, stage: 'REVEAL' } : cur));
      }, 4500);
      revealTimersRef.current.push(t1, t2);
    } else {
      const t1 = window.setTimeout(() => {
        setPackReveal((cur) => (cur ? { ...cur, stage: 'REVEAL' } : cur));
      }, 780);
      revealTimersRef.current.push(t1);
    }
  };

  const handleOpenPack = (packId: string) => {
    const pack = UT_PACKS.find((p) => p.id === packId);
    if (!pack) return;
    if (ut.coins < pack.price) {
      showNotice('Moedas insuficientes. Visite a aba Carteira para adicionar saldo.');
      return;
    }

    const pulled = openUTPack(packId);
    onUpdateUT((prev) => ({
      ...prev,
      coins: prev.coins - pack.price,
      packsOpened: prev.packsOpened + 1,
      clubCards: [...pulled, ...prev.clubCards],
    }));

    triggerReveal(pack.name, pulled);
  };

  const handleOpenQueuedPack = () => {
    const queue = ut.unopenedPacks ?? [];
    if (queue.length === 0) return;
    const [nextPackId, ...rest] = queue;
    const pack = UT_PACKS.find((p) => p.id === nextPackId) ?? UT_PACKS[0];
    const pulled = openUTPack(pack.id);
    onUpdateUT((prev) => ({
      ...prev,
      unopenedPacks: rest,
      packsOpened: prev.packsOpened + 1,
      clubCards: [...pulled, ...prev.clubCards],
    }));
    triggerReveal(`${pack.name} (Inicial)`, pulled);
  };

  const handleAutoOpenAllQueuedPacks = () => {
    const queue = ut.unopenedPacks ?? [];
    if (queue.length === 0) return;
    const allPulled: UTCard[] = [];
    for (const pid of queue) {
      allPulled.push(...openUTPack(pid));
    }
    allPulled.sort((a, b) => b.ovr - a.ovr || RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity]);
    const nextCards = [...allPulled, ...ut.clubCards];
    const nextLineup = getBestLineupUids(nextCards, ut.formation);
    onUpdateUT((prev) => ({
      ...prev,
      unopenedPacks: [],
      packsOpened: prev.packsOpened + queue.length,
      clubCards: [...allPulled, ...prev.clubCards],
      lineupUids: nextLineup,
    }));
    triggerReveal(`Auto-abertura · ${queue.length} pacotes`, allPulled.slice(0, 12));
    showNotice(`${queue.length} pacotes abertos e melhor XI escalado automaticamente!`);
  };

  const handleResetFromZero = () => {
    stadiumAudio.playUIClick();
    clearRevealTimers();
    setPackReveal(null);
    setSelectedSlot(null);
    setShowOnboarding(true);
  };

  const handleCompleteOnboarding = (opts: CreateLeagueClubOptions) => {
    const { state, welcomeCards } = createLeagueStarterUTState(opts);
    onUpdateUT(() => state);
    setShowOnboarding(false);
    setSelectedSlot(null);
    const queuedCount = state.unopenedPacks?.length ?? 0;
    if (welcomeCards.length > 0) {
      setTab('OVERVIEW');
      triggerReveal(`Prêmio Inicial · ${opts.league}`, welcomeCards);
      showNotice(`Clube ${opts.clubName} criado na ${opts.league}!`);
    } else if (queuedCount > 0) {
      setTab('PACKS');
      showNotice(
        `Clube ${opts.clubName} criado do zero! ${queuedCount} pacotes iniciais (2 Bronze + 1 Prata Básico) prontos para abrir.`
      );
    } else {
      setTab('OVERVIEW');
      showNotice(`Clube ${opts.clubName} criado na ${opts.league}!`);
    }
  };

  const handleWalletDeposit = (
    amountBRL: number,
    coins: number,
    bonusPackId: string,
    label: string,
    prizeLabel: string
  ) => {
    const pulled = openUTPack(bonusPackId);
    const nowLabel = new Date().toLocaleDateString('pt-BR');
    onUpdateUT((prev) => ({
      ...prev,
      coins: prev.coins + coins,
      investedBRL: (prev.investedBRL ?? 0) + amountBRL,
      packsOpened: prev.packsOpened + 1,
      clubCards: [...pulled, ...prev.clubCards],
      walletHistory: [
        {
          id: `tx_${Date.now()}`,
          date: nowLabel,
          label,
          amountBRL,
          coinsAdded: coins,
          prizeLabel,
        },
        ...(prev.walletHistory ?? []),
      ].slice(0, 25),
    }));
    triggerReveal(`Prêmio · ${label}`, pulled);
    showNotice(`+${fmtCoins(coins)} moedas adicionadas! Prêmio aberto.`);
  };

  const handleClaimMilestone = (
    milestoneId: string,
    coins: number,
    packId: string,
    label: string
  ) => {
    if ((ut.claimedMilestones ?? []).includes(milestoneId)) return;
    const pulled = openUTPack(packId);
    onUpdateUT((prev) => ({
      ...prev,
      coins: prev.coins + coins,
      packsOpened: prev.packsOpened + 1,
      claimedMilestones: [...(prev.claimedMilestones ?? []), milestoneId],
      clubCards: [...pulled, ...prev.clubCards],
    }));
    triggerReveal(`Prêmio VIP · ${label}`, pulled);
    showNotice(`${label} resgatado (+${fmtCoins(coins)} moedas)!`);
  };

  const handleOpenFreeChest = () => {
    const roll = Math.random();
    if (roll < 0.32) {
      const bonus = roll < 0.16 ? 8000 : 18000;
      stadiumAudio.playGoalRoar();
      onUpdateUT((prev) => ({
        ...prev,
        coins: prev.coins + bonus,
        lastFreeChestAt: Date.now(),
      }));
      showNotice(`Baú Grátis aberto: +${fmtCoins(bonus)} moedas!`);
      return;
    }
    const packId =
      roll < 0.56 ? 'pack_bronze' : roll < 0.78 ? 'pack_prata' : roll < 0.93 ? 'pack_ouro' : 'pack_walkout';
    const pulled = openUTPack(packId);
    onUpdateUT((prev) => ({
      ...prev,
      lastFreeChestAt: Date.now(),
      packsOpened: prev.packsOpened + 1,
      clubCards: [...pulled, ...prev.clubCards],
    }));
    triggerReveal('Baú de Prêmio Grátis', pulled);
    showNotice('Baú Grátis aberto! Confira suas cartas.');
  };

  const handleSimulateMatch = () => {
    const opp = getClubById(sbOppId);
    const outcome = simulateUTMatch(validLineup, chemistry, opp, sbDiff, ut.stadium);
    if (outcome.winner === 'home') stadiumAudio.playGoalRoar();
    else stadiumAudio.playKick(0.75);
    onUpdateUT((prev) => ({
      ...prev,
      coins: prev.coins + outcome.coinsEarned,
      matchesPlayed: prev.matchesPlayed + 1,
      wins: prev.wins + (outcome.winner === 'home' ? 1 : 0),
      goalsScored: prev.goalsScored + outcome.homeScore,
    }));
    setLastSimResult({ oppName: opp.name, outcome });
    showNotice(
      `Simulação: ${ut.clubName} ${outcome.homeScore} × ${outcome.awayScore} ${opp.name} (+${fmtCoins(outcome.coinsEarned)} moedas)`
    );
  };

  const handleClaimDivision = (divId: string, coins: number, packId: string, label: string) => {
    if ((ut.claimedDivisions ?? []).includes(divId)) return;
    const pulled = openUTPack(packId);
    onUpdateUT((prev) => ({
      ...prev,
      coins: prev.coins + coins,
      packsOpened: prev.packsOpened + 1,
      claimedDivisions: [...(prev.claimedDivisions ?? []), divId],
      clubCards: [...pulled, ...prev.clubCards],
    }));
    triggerReveal(`Premiação · ${label}`, pulled);
    showNotice(`${label} resgatada (+${fmtCoins(coins)} moedas)!`);
  };

  const handleAutoBestXI = () => {
    stadiumAudio.playUIClick();
    const nextLineup = getBestLineupUids(ut.clubCards, ut.formation);
    onUpdateUT((prev) => ({ ...prev, lineupUids: nextLineup }));
    setSelectedSlot(null);
    showNotice(`Melhor XI escalado automaticamente (${ut.formation})!`);
  };

  const handleAutoBalancedMediumXI = () => {
    stadiumAudio.playUIClick();
    const nextLineup = getBalancedMediumLineupUids(ut.clubCards, ut.formation);
    onUpdateUT((prev) => ({ ...prev, lineupUids: nextLineup }));
    setSelectedSlot(null);
    showNotice(`Elenco Médio equilibrado escalado automaticamente (${ut.formation})!`);
  };

  const handleAutoListWeakCards = () => {
    const weak = getWeakSpareCards(ut.clubCards, lineupSet, 74, 10);
    if (weak.length === 0) {
      showNotice('Nenhuma carta reserva Bronze/Prata (≤74) disponível para listar.');
      return;
    }
    const uidSet = new Set(weak.map((c) => c.uid));
    const newListings = weak.map((c) => createTransferListing(c, getCardMarketPrice(c)));
    stadiumAudio.playUIClick();
    onUpdateUT((prev) => ({
      ...prev,
      clubCards: prev.clubCards.filter((c) => !uidSet.has(c.uid)),
      transferList: [...newListings, ...(prev.transferList ?? [])],
    }));
    showNotice(`${weak.length} carta(s) fraca(s) listadas automaticamente pelo preço de mercado!`);
  };

  const handleAutoSellWeakCards = () => {
    const weak = getWeakSpareCards(ut.clubCards, lineupSet, 74, 20);
    if (weak.length === 0) {
      showNotice('Nenhuma carta reserva Bronze/Prata (≤74) disponível para vender.');
      return;
    }
    const uidSet = new Set(weak.map((c) => c.uid));
    const total = weak.reduce((sum, c) => sum + getQuickSellValue(c), 0);
    stadiumAudio.playUIClick();
    onUpdateUT((prev) => ({
      ...prev,
      coins: prev.coins + total,
      clubCards: prev.clubCards.filter((c) => !uidSet.has(c.uid)),
    }));
    showNotice(`${weak.length} carta(s) fraca(s) vendidas automaticamente (+${fmtCoins(total)} moedas)!`);
  };

  const handleUpgradeTrade = (tier: 'bronze' | 'prata' | 'ouro') => {
    const spare = ut.clubCards.filter((c) => !lineupSet.has(c.uid) && c.rarity === tier);
    if (spare.length < 3) {
      showNotice(`Você precisa de 3 cartas ${RARITY_LABEL[tier]} fora do time titular.`);
      return;
    }
    const burnIds = new Set(spare.slice(0, 3).map((c) => c.uid));
    const reward = openUpgradeReward(tier);
    onUpdateUT((prev) => ({
      ...prev,
      packsOpened: prev.packsOpened + 1,
      clubCards: [reward, ...prev.clubCards.filter((c) => !burnIds.has(c.uid))],
    }));
    const label =
      tier === 'bronze'
        ? 'Troca Bronze → Prata/Ouro'
        : tier === 'prata'
        ? 'Troca Prata → Ouro/Especial'
        : 'Troca Ouro → Walkout 85+';
    triggerReveal(label, [reward]);
  };

  const handleCompleteDME = (dme: UTDMEDef, sacrificedUids: string[]) => {
    const burnSet = new Set(sacrificedUids);
    if (dme.rewardType === 'player_pick') {
      const options = openPlayerPick(dme.pickMinOvr ?? 83, 3);
      stadiumAudio.playGoalRoar();
      onUpdateUT((prev) => ({
        ...prev,
        coins: prev.coins + dme.rewardCoins,
        completedDMEs: dme.repeatable
          ? prev.completedDMEs ?? []
          : Array.from(new Set([...(prev.completedDMEs ?? []), dme.id])),
        clubCards: prev.clubCards.filter((c) => !burnSet.has(c.uid)),
      }));
      setPlayerPick({ title: dme.title, cards: options });
      showNotice(
        `${dme.title} concluído! +${fmtCoins(dme.rewardCoins)} moedas · Escolha 1 de 3 cartas.`
      );
      return;
    }

    if (dme.rewardType === 'icon') {
      const icon = openGuaranteedIconReward();
      onUpdateUT((prev) => ({
        ...prev,
        coins: prev.coins + dme.rewardCoins,
        packsOpened: prev.packsOpened + 1,
        completedDMEs: dme.repeatable
          ? prev.completedDMEs ?? []
          : Array.from(new Set([...(prev.completedDMEs ?? []), dme.id])),
        clubCards: [icon, ...prev.clubCards.filter((c) => !burnSet.has(c.uid))],
      }));
      triggerReveal(`${dme.title} · Ícone Garantido`, [icon]);
      showNotice(`${dme.title} concluído! +${fmtCoins(dme.rewardCoins)} moedas.`);
      return;
    }

    if (dme.rewardType === 'pack' && dme.rewardPackId) {
      const pulled = openUTPack(dme.rewardPackId);
      onUpdateUT((prev) => ({
        ...prev,
        coins: prev.coins + dme.rewardCoins,
        packsOpened: prev.packsOpened + 1,
        completedDMEs: dme.repeatable
          ? prev.completedDMEs ?? []
          : Array.from(new Set([...(prev.completedDMEs ?? []), dme.id])),
        clubCards: [...pulled, ...prev.clubCards.filter((c) => !burnSet.has(c.uid))],
      }));
      triggerReveal(dme.title, pulled);
      showNotice(`${dme.title} concluído! +${fmtCoins(dme.rewardCoins)} moedas.`);
    }
  };

  const handlePickPlayerCard = (card: UTCard) => {
    const title = playerPick?.title ?? 'Escolha do DME';
    stadiumAudio.playGoalRoar();
    onUpdateUT((prev) => ({
      ...prev,
      packsOpened: prev.packsOpened + 1,
      clubCards: [card, ...prev.clubCards],
    }));
    setPlayerPick(null);
    triggerReveal(title, [card]);
    showNotice(`${card.shortName} (${card.ovr}) adicionado ao seu clube!`);
  };

  const handleSimulateCampaignStage = (
    campaign: UTCampaignDef,
    stage: UTCampaignStage
  ) => {
    const opp = getClubById(stage.opponentClubId);
    const outcome = simulateUTMatch(
      validLineup,
      chemistry,
      opp,
      stage.difficulty,
      ut.stadium
    );
    const won = outcome.winner === 'home';
    const prevDone = ut.campaignProgress?.[campaign.id] ?? [];
    const firstClear = won && !prevDone.includes(stage.id);
    const bonusCoins = firstClear ? stage.rewardCoins : 0;

    if (won) stadiumAudio.playGoalRoar();
    else stadiumAudio.playKick(0.75);

    onUpdateUT((prev) => {
      const existingMap = prev.campaignProgress ?? {};
      const curList = existingMap[campaign.id] ?? [];
      const nextList =
        won && !curList.includes(stage.id) ? [...curList, stage.id] : curList;
      return {
        ...prev,
        coins: prev.coins + outcome.coinsEarned + bonusCoins,
        matchesPlayed: prev.matchesPlayed + 1,
        wins: prev.wins + (won ? 1 : 0),
        goalsScored: prev.goalsScored + outcome.homeScore,
        campaignProgress: {
          ...existingMap,
          [campaign.id]: nextList,
        },
      };
    });

    if (won) {
      showNotice(
        `Vitória! ${ut.clubName} ${outcome.homeScore}×${outcome.awayScore} ${opp.name} · +${fmtCoins(outcome.coinsEarned + bonusCoins)} moedas${firstClear ? ' (fase concluída!)' : ''}`
      );
    } else {
      showNotice(
        `${ut.clubName} ${outcome.homeScore}×${outcome.awayScore} ${opp.name} · Tente novamente para avançar na campanha.`
      );
    }
  };

  const handleClaimCampaignReward = (campaign: UTCampaignDef) => {
    const done = ut.campaignProgress?.[campaign.id] ?? [];
    if (done.length < campaign.stages.length) return;
    if ((ut.claimedCampaigns ?? []).includes(campaign.id)) return;

    if (campaign.rewardType === 'player_pick') {
      const options = openPlayerPick(campaign.pickMinOvr ?? 86, 3);
      stadiumAudio.playGoalRoar();
      onUpdateUT((prev) => ({
        ...prev,
        coins: prev.coins + campaign.rewardCoins,
        claimedCampaigns: Array.from(new Set([...(prev.claimedCampaigns ?? []), campaign.id])),
      }));
      setPlayerPick({ title: campaign.title, cards: options });
      showNotice(
        `Campanha ${campaign.title} conquistada! +${fmtCoins(campaign.rewardCoins)} moedas · Escolha 1 de 3!`
      );
      return;
    }

    if (campaign.rewardType === 'icon') {
      const icon = openGuaranteedIconReward();
      onUpdateUT((prev) => ({
        ...prev,
        coins: prev.coins + campaign.rewardCoins,
        packsOpened: prev.packsOpened + 1,
        claimedCampaigns: Array.from(new Set([...(prev.claimedCampaigns ?? []), campaign.id])),
        clubCards: [icon, ...prev.clubCards],
      }));
      triggerReveal(`${campaign.title} · Ícone Eterno`, [icon]);
      showNotice(`Campanha concluída! +${fmtCoins(campaign.rewardCoins)} moedas!`);
      return;
    }

    if (campaign.rewardType === 'toty') {
      const star = openGuaranteedSpecialOrTotyReward(90);
      onUpdateUT((prev) => ({
        ...prev,
        coins: prev.coins + campaign.rewardCoins,
        packsOpened: prev.packsOpened + 1,
        claimedCampaigns: Array.from(new Set([...(prev.claimedCampaigns ?? []), campaign.id])),
        clubCards: [star, ...prev.clubCards],
      }));
      triggerReveal(`${campaign.title} · Especial/TOTY 90+`, [star]);
      showNotice(`Campanha concluída! +${fmtCoins(campaign.rewardCoins)} moedas!`);
      return;
    }

    if (campaign.rewardType === 'pack' && campaign.rewardPackId) {
      const pulled = openUTPack(campaign.rewardPackId);
      onUpdateUT((prev) => ({
        ...prev,
        coins: prev.coins + campaign.rewardCoins,
        packsOpened: prev.packsOpened + 1,
        claimedCampaigns: Array.from(new Set([...(prev.claimedCampaigns ?? []), campaign.id])),
        clubCards: [...pulled, ...prev.clubCards],
      }));
      triggerReveal(`${campaign.title} · Prêmio Final`, pulled);
      showNotice(`Campanha concluída! +${fmtCoins(campaign.rewardCoins)} moedas!`);
    }
  };

  const handleQuickSellFromReveal = (card: UTCard) => {
    const val = getQuickSellValue(card);
    stadiumAudio.playUIClick();
    onUpdateUT((prev) => ({
      ...prev,
      coins: prev.coins + val,
      clubCards: prev.clubCards.filter((c) => c.uid !== card.uid),
      lineupUids: prev.lineupUids.map((id) => (id === card.uid ? '' : id)),
    }));
    setPackReveal((cur) =>
      cur ? { ...cur, soldUids: [...cur.soldUids, card.uid] } : cur
    );
    showNotice(`Venda rápida concluída (+${fmtCoins(val)} moedas)`);
  };

  const handleAutoEquipAndCloseReveal = () => {
    stadiumAudio.playUIClick();
    const nextLineup = getBestLineupUids(ut.clubCards, ut.formation);
    onUpdateUT((prev) => ({ ...prev, lineupUids: nextLineup }));
    clearRevealTimers();
    setPackReveal(null);
    showNotice(`Cartas enviadas e melhor XI escalado (${ut.formation})!`);
  };

  const handleAutoSellWeakFromReveal = () => {
    if (!packReveal) return;
    const bestSet = new Set(getBestLineupUids(ut.clubCards, ut.formation));
    const toSell = packReveal.cards.filter(
      (c) =>
        !packReveal.soldUids.includes(c.uid) &&
        !bestSet.has(c.uid) &&
        c.ovr <= 74 &&
        (c.rarity === 'bronze' || c.rarity === 'prata')
    );
    if (toSell.length === 0) {
      showNotice('Nenhuma reserva fraca (≤74) para vender neste pacote.');
      return;
    }
    const sellSet = new Set(toSell.map((c) => c.uid));
    const total = toSell.reduce((sum, c) => sum + getQuickSellValue(c), 0);
    stadiumAudio.playUIClick();
    onUpdateUT((prev) => ({
      ...prev,
      coins: prev.coins + total,
      clubCards: prev.clubCards.filter((c) => !sellSet.has(c.uid)),
      lineupUids: prev.lineupUids.map((id) => (sellSet.has(id) ? '' : id)),
    }));
    setPackReveal((cur) =>
      cur ? { ...cur, soldUids: [...cur.soldUids, ...toSell.map((c) => c.uid)] } : cur
    );
    showNotice(`${toSell.length} carta(s) fraca(s) vendida(s) (+${fmtCoins(total)} moedas)!`);
  };

  const handleAutoPickBestPlayer = () => {
    if (!playerPick || playerPick.cards.length === 0) return;
    const best = [...playerPick.cards].sort(
      (a, b) => b.ovr - a.ovr || RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity]
    )[0];
    handlePickPlayerCard(best);
  };

  const handleBuyListing = (listingId: string) => {
    const listing = ut.market.find((l) => l.listingId === listingId);
    if (!listing) return;
    if (ut.coins < listing.price) {
      showNotice('Moedas insuficientes para contratar este jogador.');
      return;
    }
    stadiumAudio.playUIClick();
    onUpdateUT((prev) => ({
      ...prev,
      coins: prev.coins - listing.price,
      clubCards: [listing.card, ...prev.clubCards],
      market: prev.market.filter((l) => l.listingId !== listingId),
    }));
    showNotice(`${listing.card.name} contratado para o seu clube.`);
  };

  const handleRefreshMarket = () => {
    stadiumAudio.playUIClick();
    onUpdateUT((prev) => ({
      ...prev,
      market: generateMarketListings(12),
    }));
    showNotice('Mercado atualizado com novas ofertas.');
  };

  const handleQuickSellFromClub = (card: UTCard) => {
    if (lineupSet.has(card.uid)) {
      showNotice('Retire o jogador do time titular antes de vender.');
      return;
    }
    const val = getQuickSellValue(card);
    stadiumAudio.playUIClick();
    onUpdateUT((prev) => ({
      ...prev,
      coins: prev.coins + val,
      clubCards: prev.clubCards.filter((c) => c.uid !== card.uid),
    }));
    showNotice(`${card.shortName} vendido por ${fmtCoins(val)} moedas.`);
  };

  const handleOpenListModal = (card: UTCard) => {
    if (lineupSet.has(card.uid)) {
      showNotice('Retire o jogador do time titular antes de listar à venda.');
      return;
    }
    const suggested = getCardMarketPrice(card);
    setListPriceInput(suggested);
    setListModalCard(card);
  };

  const handleConfirmListCard = () => {
    if (!listModalCard) return;
    if (lineupSet.has(listModalCard.uid)) {
      showNotice('Retire o jogador do time titular antes de listar.');
      setListModalCard(null);
      return;
    }
    const listing = createTransferListing(listModalCard, listPriceInput);
    stadiumAudio.playUIClick();
    onUpdateUT((prev) => ({
      ...prev,
      clubCards: prev.clubCards.filter((c) => c.uid !== listModalCard.uid),
      transferList: [listing, ...(prev.transferList ?? [])],
    }));
    showNotice(
      `${listModalCard.shortName} listado por ${fmtCoins(listing.askingPrice)} moedas!`
    );
    setListModalCard(null);
  };

  const handleCancelListing = (listingId: string) => {
    const item = (ut.transferList ?? []).find((l) => l.listingId === listingId);
    if (!item) return;
    stadiumAudio.playUIClick();
    onUpdateUT((prev) => ({
      ...prev,
      transferList: (prev.transferList ?? []).filter((l) => l.listingId !== listingId),
      clubCards: [item.card, ...prev.clubCards],
    }));
    showNotice(`${item.card.shortName} voltou para o seu clube.`);
  };

  const handleLowerListingPrice = (listingId: string) => {
    stadiumAudio.playUIClick();
    onUpdateUT((prev) => ({
      ...prev,
      transferList: (prev.transferList ?? []).map((l) =>
        l.listingId === listingId
          ? {
              ...l,
              askingPrice: Math.max(250, Math.round((l.askingPrice * 0.9) / 50) * 50),
            }
          : l
      ),
    }));
    showNotice('Preço reduzido em 10% para vender mais rápido.');
  };

  const handleCheckTransferSales = (bonusRoll = 0.08) => {
    const current = ut.transferList ?? [];
    if (current.length === 0) {
      showNotice('Nenhuma carta listada no momento.');
      return;
    }
    const { remaining, sold } = evaluateTransferSales(current, bonusRoll);
    if (sold.length === 0) {
      stadiumAudio.playUIClick();
      showNotice('Ainda sem comprador. Tente baixar o preço ou avançar mais um turno.');
      return;
    }
    stadiumAudio.playGoalRoar();
    onUpdateUT((prev) => ({
      ...prev,
      transferList: remaining,
      soldHistory: [...sold, ...(prev.soldHistory ?? [])].slice(0, 30),
    }));
    const total = sold.reduce((s, x) => s + x.soldPrice, 0);
    showNotice(
      `${sold.length} ${sold.length === 1 ? 'carta vendida' : 'cartas vendidas'}! Resgate +${fmtCoins(total)} moedas.`
    );
  };

  const handleClaimSoldCoins = (soldId?: string) => {
    const history = ut.soldHistory ?? [];
    const targets = soldId
      ? history.filter((s) => s.id === soldId && !s.claimed)
      : history.filter((s) => !s.claimed);
    if (targets.length === 0) return;
    const total = targets.reduce((sum, s) => sum + s.soldPrice, 0);
    const idSet = new Set(targets.map((s) => s.id));
    stadiumAudio.playGoalRoar();
    onUpdateUT((prev) => ({
      ...prev,
      coins: prev.coins + total,
      soldHistory: (prev.soldHistory ?? []).map((s) =>
        idSet.has(s.id) ? { ...s, claimed: true } : s
      ),
    }));
    showNotice(`+${fmtCoins(total)} moedas resgatadas das suas vendas!`);
  };

  const handleSwapIntoSlot = (cardUid: string) => {
    if (selectedSlot === null) return;
    stadiumAudio.playUIClick();
    onUpdateUT((prev) => {
      const next = [...prev.lineupUids];
      const existingIdx = next.indexOf(cardUid);
      const oldUid = next[selectedSlot];
      next[selectedSlot] = cardUid;
      if (existingIdx !== -1 && existingIdx !== selectedSlot) {
        next[existingIdx] = oldUid;
      }
      return { ...prev, lineupUids: next };
    });
    setSelectedSlot(null);
  };

  const handleClaimObjective = (id: string, reward: number) => {
    if (ut.claimedObjectives.includes(id)) return;
    stadiumAudio.playGoalRoar();
    onUpdateUT((prev) => ({
      ...prev,
      coins: prev.coins + reward,
      claimedObjectives: [...prev.claimedObjectives, id],
    }));
    showNotice(`Recompensa resgatada: +${fmtCoins(reward)} moedas.`);
  };

  const filteredClubCards = useMemo(() => {
    return [...ut.clubCards]
      .filter((c) => (posFilter === 'TODOS' ? true : posGroup(c.position) === posFilter))
      .filter((c) => (rarityFilter === 'TODAS' ? true : c.rarity === rarityFilter))
      .sort((a, b) => b.ovr - a.ovr || RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity]);
  }, [ut.clubCards, posFilter, rarityFilter]);

  const filteredMarket = useMemo(() => {
    return ut.market
      .filter((l) => (posFilter === 'TODOS' ? true : posGroup(l.card.position) === posFilter))
      .filter((l) => (rarityFilter === 'TODAS' ? true : l.card.rarity === rarityFilter))
      .sort((a, b) => b.card.ovr - a.card.ovr);
  }, [ut.market, posFilter, rarityFilter]);

  const layout = FORMATION_LAYOUTS[ut.formation];
  const oppClub = getClubById(sbOppId);

  const revealHeadline = packReveal?.cards[0];
  const revealColor =
    revealHeadline?.rarity === 'toty'
      ? '#F5C542'
      : revealHeadline?.rarity === 'icone'
      ? '#EFECE1'
      : revealHeadline?.rarity === 'especial'
      ? '#C8FF00'
      : revealHeadline?.rarity === 'ouro'
      ? '#FACC15'
      : '#CBD5E1';

  const tier = getTeamTier(ratings.ovr);
  const tierPct = Math.max(4, Math.min(100, ((ratings.ovr - tier.minOvr) / Math.max(1, tier.nextOvr - tier.minOvr)) * 100));

  return (
    <main className="flex-1 overflow-y-auto px-6 md:px-10 py-6">
      <div className="max-w-6xl mx-auto animate-fc-in">
        {/* Top UT Summary Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-4">
            <ClubCrest club={userClub} size={58} />
            <div>
              <div className="text-xs font-medium text-[#C8FF00] flex items-center gap-2 flex-wrap">
                <span>{ut.homeLeague ?? 'Ultimate Team'}</span>
                <span>·</span>
                <span>{ut.clubCards.length} cartas</span>
                <span>·</span>
                <span style={{ color: tier.color }}>Nível {tier.label}</span>
              </div>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-white tracking-tight mt-0.5 leading-none">
                {ut.clubName}
              </h1>
              {/* Zero-to-Hero Progression Bar (Bronze -> Prata -> Ouro -> Especial -> Lendas) */}
              <div className="mt-2.5 flex items-center gap-2.5 max-w-xs">
                <div className="flex-1 h-1.5 bg-[#1B222C] overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{ width: `${tierPct}%`, backgroundColor: tier.color }}
                  />
                </div>
                <span className="font-mono-num text-[11px] text-[#9BA6B5] whitespace-nowrap">
                  {ratings.ovr}/{tier.nextOvr}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <div className="flex items-center gap-5 font-mono-num">
              <div>
                <div className="text-[10px] text-[#94A0B0]">Moedas</div>
                <div className="text-xl font-bold text-[#C8FF00] flex items-center gap-1.5">
                  <Coins size={16} /> {fmtCoins(ut.coins)}
                  <button
                    type="button"
                    onClick={() => setTab('WALLET')}
                    className="ml-1 h-5 w-5 bg-[#C8FF00] text-[#0B0E11] flex items-center justify-center hover:bg-[#D8FF45]"
                    title="Colocar dinheiro e ganhar prêmio"
                  >
                    <Plus size={13} strokeWidth={3} />
                  </button>
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#94A0B0]">OVR</div>
                <div className="text-xl font-bold" style={{ color: tier.color }}>{ratings.ovr}</div>
              </div>
              <div>
                <div className="text-[10px] text-[#94A0B0]">Química</div>
                <div className="text-xl font-bold text-white">{chemistry}/33</div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetFromZero}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-[#151B23] border border-white/15 text-xs font-semibold text-[#CBD5E1] hover:text-white hover:border-[#D99B66] transition-colors whitespace-nowrap"
                title="Recomeçar elenco Bronze do zero"
              >
                <RotateCcw size={14} /> Do zero
              </button>
              <button
                type="button"
                onClick={() => onPlaySquadBattles(sbOppId, sbDiff)}
                className="fc-slant inline-flex items-center gap-2 px-6 py-2.5 bg-[#C8FF00] text-[#0B0E11] font-display text-xl font-extrabold tracking-wide hover:bg-[#D8FF45] transition-colors whitespace-nowrap"
              >
                <Play size={18} fill="currentColor" /> Jogar
              </button>
            </div>
          </div>
        </div>

        {/* UT Sub-navigation tabs */}
        <div className="mt-5 flex items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              ['OVERVIEW', 'Visão Geral'],
              ['SQUAD', 'Elenco UT'],
              [
                'CAMPAIGNS',
                `Campanhas${
                  UT_CAMPAIGNS.some(
                    (c) =>
                      (ut.campaignProgress?.[c.id]?.length ?? 0) >= c.stages.length &&
                      !(ut.claimedCampaigns ?? []).includes(c.id)
                  )
                    ? ' •'
                    : ''
                }`,
              ],
              ['DME', 'DMEs'],
              ['CUSTOMIZE', 'Personalizar'],
              ['STADIUM', 'Estádio'],
              [
                'PACKS',
                `Pacotes${
                  (ut.unopenedPacks?.length ?? 0) > 0
                    ? ` (${ut.unopenedPacks!.length})`
                    : ''
                }`,
              ],
              ['WALLET', 'Carteira'],
              ['MARKET', 'Mercado'],
              [
                'TRANSFERS',
                `Vendas${
                  (ut.transferList?.length ?? 0) +
                    (ut.soldHistory?.filter((s) => !s.claimed).length ?? 0) >
                  0
                    ? ` (${
                        (ut.transferList?.length ?? 0) +
                        (ut.soldHistory?.filter((s) => !s.claimed).length ?? 0)
                      })`
                    : ''
                }`,
              ],
              ['CLUB', 'Meu Clube'],
            ] as Array<[UTTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                stadiumAudio.playUIClick();
                setTab(id);
                setSelectedSlot(null);
              }}
              className={`px-4 py-2 text-sm font-semibold border-b-2 whitespace-nowrap shrink-0 transition-colors ${
                tab === id
                  ? 'border-[#C8FF00] text-[#C8FF00] bg-[#141A21]'
                  : 'border-transparent text-[#9BA6B5] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Transient Notice */}
        {notice && (
          <div className="mt-4 bg-[#172112] border border-[#C8FF00]/50 px-4 py-2.5 text-sm font-medium text-[#E9FFB0]">
            {notice}
          </div>
        )}

        {/* TAB: OVERVIEW */}
        {tab === 'OVERVIEW' && (
          <div className="mt-6 space-y-5">
            {(ut.unopenedPacks?.length ?? 0) > 0 && (
              <div className="bg-[#172112] border border-[#C8FF00]/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <PackageOpen size={24} className="text-[#C8FF00] shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-[#C8FF00] uppercase tracking-wider">
                      Pacotes Iniciais na Fila · {(ut.unopenedPacks ?? []).length} prontos
                    </div>
                    <div className="text-xs text-[#CBD5E1] mt-0.5">
                      {(ut.unopenedPacks ?? [])
                        .map((id) => UT_PACKS.find((p) => p.id === id)?.name.replace('Pacote ', '') ?? 'Bronze')
                        .join(' · ')}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenQueuedPack}
                    className="px-4 py-2 text-xs font-bold bg-[#121820] border border-[#C8FF00]/60 text-[#C8FF00] hover:bg-[#C8FF00] hover:text-[#0B0E11] transition-colors whitespace-nowrap"
                  >
                    Abrir próximo
                  </button>
                  <button
                    type="button"
                    onClick={handleAutoOpenAllQueuedPacks}
                    className="fc-slant inline-flex items-center gap-1.5 px-4 py-2 bg-[#C8FF00] text-[#0B0E11] font-display text-base font-extrabold hover:bg-[#D8FF45] transition-colors whitespace-nowrap"
                  >
                    <Wand2 size={14} /> Auto-abrir todos
                  </button>
                </div>
              </div>
            )}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Live 3D Captain Spotlight (FIFA UT Hub style) */}
            {captainCard && (
              <div className="lg:col-span-5 relative bg-[#070B10] border border-white/12 overflow-hidden flex flex-col min-h-[390px]">
                <div className="absolute inset-0">
                  <Player3DViewer
                    card={captainCard}
                    club={userClub}
                    accentColor={getRarityAccent(captainCard.rarity)}
                    mode="showcase"
                    anim={captainAnim}
                    cameraView={captainView}
                    interactive
                    autoRotate
                  />
                </div>
                <div className="relative z-10 p-4 flex items-start justify-between pointer-events-none">
                  <div className="bg-[#0B0E11]/90 border border-white/15 px-3 py-1.5">
                    <div className="text-[10px] font-display font-bold tracking-[0.2em] text-[#C8FF00] uppercase">
                      Craque 3D do Clube
                    </div>
                    <div className="font-display text-2xl font-extrabold italic text-white leading-tight">
                      {captainCard.shortName}{' '}
                      <span
                        className="font-mono-num"
                        style={{ color: getRarityAccent(captainCard.rarity) }}
                      >
                        {captainCard.ovr}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 pointer-events-auto">
                    <button
                      type="button"
                      onClick={() => setCaptainView((v) => (v === 'portrait' ? 'full' : 'portrait'))}
                      className={`px-2.5 py-1.5 text-[11px] font-bold border transition-colors ${
                        captainView === 'portrait'
                          ? 'bg-white text-[#0B0E11] border-white'
                          : 'bg-[#0B0E11]/90 text-[#CBD5E1] border-white/20 hover:text-white'
                      }`}
                      title="Aproximar rosto ou ver corpo inteiro"
                    >
                      {captainView === 'portrait' ? 'Corpo' : 'Rosto'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setInspectCard({ card: captainCard, source: 'squad' })}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#0B0E11]/90 border border-white/20 text-[11px] font-bold text-[#CBD5E1] hover:text-[#C8FF00] hover:border-[#C8FF00]"
                      title="Abrir em tela cheia 3D"
                    >
                      <Maximize2 size={13} /> 3D
                    </button>
                  </div>
                </div>
                <div className="relative z-10 mt-auto p-3 flex items-center justify-center gap-1.5 pointer-events-none">
                  {(
                    [
                      ['idle', 'Parado'],
                      ['celebrate', 'Comemorar'],
                      ['juggle', 'Embaixadinha'],
                    ] as Array<[Player3DAnim, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setCaptainAnim(id)}
                      className={`pointer-events-auto px-2.5 py-1 text-[11px] font-bold border transition-colors ${
                        captainAnim === id
                          ? 'bg-[#C8FF00] text-[#0B0E11] border-[#C8FF00]'
                          : 'bg-[#0B0E11]/90 text-[#CBD5E1] border-white/15 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Squad Battles Card */}
            <div className={`${captainCard ? 'lg:col-span-7' : 'lg:col-span-7'} bg-[#121820] border border-white/10 p-6 flex flex-col justify-between gap-6`}>
              <div>
                <div className="text-xs font-medium text-[#C8FF00]">
                  Partida recompensada · Ganhe moedas
                </div>
                <h2 className="font-display text-3xl font-extrabold text-white mt-1">
                  Squad Battles
                </h2>
                <p className="text-sm text-[#A6B0BE] mt-1">
                  Entre em campo com seus 11 titulares do Ultimate Team. Vitórias, gols e jogos
                  sem sofrer gol pagam mais moedas para abrir pacotes.
                </p>

                <div className="mt-5 flex items-center justify-between gap-4 border-y border-white/10 py-4">
                  <div className="flex items-center gap-3">
                    <ClubCrest club={userClub} size={46} />
                    <div>
                      <div className="font-display text-xl font-bold text-white leading-none">
                        {ut.clubName}
                      </div>
                      <div className="font-mono-num text-xs text-[#C8FF00] mt-1">
                        OVR {ratings.ovr} · QUÍ {chemistry}
                      </div>
                    </div>
                  </div>
                  <span className="font-display text-xl font-bold text-[#6E7A8A]">×</span>
                  <div className="flex items-center gap-3 text-right">
                    <div>
                      <div className="font-display text-xl font-bold text-white leading-none">
                        {oppClub.name}
                      </div>
                      <div className="font-mono-num text-xs text-[#9BA6B5] mt-1">
                        OVR {oppClub.ovr}
                      </div>
                    </div>
                    <ClubCrest club={oppClub} size={46} />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    {DIFFS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setSbDiff(d)}
                        className={`px-2.5 py-1.5 text-xs font-semibold border ${
                          sbDiff === d
                            ? 'bg-[#C8FF00] text-[#0B0E11] border-[#C8FF00]'
                            : 'bg-[#171E28] text-[#CBD5E1] border-white/10'
                        }`}
                      >
                        {DIFF_LABEL[d]}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSbOppId(CLUBS[Math.floor(Math.random() * CLUBS.length)].id)
                    }
                    className="inline-flex items-center gap-1.5 text-xs text-[#9BA6B5] hover:text-white"
                  >
                    <RefreshCw size={13} /> Trocar adversário
                  </button>
                </div>
              </div>

              {lastSimResult && (
                <div className="bg-[#0B0E11] border border-[#C8FF00]/40 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num">
                  <span className="text-white font-semibold">
                    {ut.clubName} <span className="text-[#C8FF00]">{lastSimResult.outcome.homeScore}</span> ×{' '}
                    <span>{lastSimResult.outcome.awayScore}</span> {lastSimResult.oppName}
                    {lastSimResult.outcome.scorers.length > 0 && (
                      <span className="text-[#9BA6B5] font-sans ml-2">
                        ({lastSimResult.outcome.scorers.join(', ')})
                      </span>
                    )}
                  </span>
                  <span className="text-[#C8FF00] font-bold">
                    +{fmtCoins(lastSimResult.outcome.coinsEarned)} moedas
                  </span>
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onPlaySquadBattles(sbOppId, sbDiff)}
                  className="fc-slant inline-flex items-center gap-2 px-7 py-3 bg-[#C8FF00] text-[#0B0E11] font-display text-xl font-extrabold hover:bg-[#D8FF45]"
                >
                  <Play size={18} fill="currentColor" /> Jogar agora
                </button>
                <button
                  type="button"
                  onClick={handleSimulateMatch}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#1A222C] border border-white/15 text-white font-display text-lg font-bold hover:border-[#C8FF00] hover:text-[#C8FF00]"
                >
                  <FastForward size={17} /> Simular partida
                </button>
                <button
                  type="button"
                  onClick={() => setTab('CAMPAIGNS')}
                  className="inline-flex items-center gap-2 px-5 py-3 border border-[#22C55E]/50 text-[#4ADE80] font-display text-lg font-bold hover:bg-[#22C55E] hover:text-[#0B0E11] transition-colors"
                >
                  <Trophy size={17} /> Campanhas
                </button>
                <button
                  type="button"
                  onClick={() => setTab('PACKS')}
                  className="inline-flex items-center gap-2 px-5 py-3 border border-white/15 text-white font-display text-lg font-bold hover:border-[#C8FF00] hover:text-[#C8FF00]"
                >
                  <Sparkles size={17} /> Abrir pacotes
                </button>
              </div>

              {/* Division Ladder */}
              <div className="pt-4 border-t border-white/10">
                <div className="flex items-center justify-between text-xs mb-2.5">
                  <span className="text-[#C8FF00] font-semibold flex items-center gap-1.5">
                    <Trophy size={13} /> Trilha de Divisões · {getCurrentDivision(ut.wins).label}
                  </span>
                  <span className="font-mono-num text-[#9BA6B5]">{ut.wins} vitórias</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                  {UT_DIVISIONS.map((d) => {
                    const reached = ut.wins >= d.winsRequired;
                    const claimed = (ut.claimedDivisions ?? []).includes(d.id);
                    return (
                      <div key={d.id} className="bg-[#0B0E11] border border-white/10 p-2.5 flex flex-col justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-bold" style={{ color: d.color }}>
                            {d.winsRequired} vit.
                          </div>
                          <div className="font-display text-sm font-bold text-white leading-tight mt-0.5">
                            {d.rewardPackLabel}
                          </div>
                          <div className="font-mono-num text-[10px] text-[#C8FF00]">
                            +{fmtCoins(d.rewardCoins)}
                          </div>
                        </div>
                        {claimed ? (
                          <span className="text-[10px] font-semibold text-[#64748B]">Resgatado</span>
                        ) : (
                          <button
                            type="button"
                            disabled={!reached}
                            onClick={() => handleClaimDivision(d.id, d.rewardCoins, d.rewardPackId, d.label)}
                            className={`w-full py-1 text-[10px] font-bold ${
                              reached
                                ? 'bg-[#C8FF00] text-[#0B0E11] hover:bg-[#D8FF45]'
                                : 'bg-[#171E28] text-[#64748B] cursor-not-allowed'
                            }`}
                          >
                            {reached ? 'Resgatar' : 'Bloqueado'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Objectives & Coin Bonuses */}
            <div className="lg:col-span-12 bg-[#121820] border border-white/10 p-6">
              <div className="text-xs font-medium text-[#C8FF00]">Objetivos</div>
              <h2 className="font-display text-3xl font-extrabold text-white mt-0.5 mb-4">
                Bônus de moedas
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3">
                {UT_OBJECTIVES.map((obj) => {
                  const prog = obj.check(ut);
                  const done = prog.current >= prog.target;
                  const claimed = ut.claimedObjectives.includes(obj.id);
                  return (
                    <div
                      key={obj.id}
                      className="flex items-center justify-between gap-3 border-b border-white/10 pb-3 last:border-b-0"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-white truncate">{obj.title}</div>
                        <div className="mt-1 flex items-center gap-2 font-mono-num text-xs text-[#94A0B0]">
                          <span>
                            {prog.current}/{prog.target}
                          </span>
                          <span>·</span>
                          <span className="text-[#C8FF00]">+{fmtCoins(obj.reward)}</span>
                        </div>
                      </div>
                      {claimed ? (
                        <span className="text-xs font-semibold text-[#6E7A8A] flex items-center gap-1 shrink-0">
                          <Check size={14} /> Resgatado
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!done}
                          onClick={() => handleClaimObjective(obj.id, obj.reward)}
                          className={`px-3 py-1.5 text-xs font-bold shrink-0 transition-colors ${
                            done
                              ? 'bg-[#C8FF00] text-[#0B0E11] hover:bg-[#D8FF45]'
                              : 'bg-[#1A212B] text-[#64748B] cursor-not-allowed'
                          }`}
                        >
                          Resgatar
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          </div>
        )}

        {/* TAB: SQUAD BUILDER */}
        {tab === 'SQUAD' && (
          <div className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {FORMATIONS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      stadiumAudio.playUIClick();
                      onUpdateUT((prev) => ({ ...prev, formation: f }));
                    }}
                    className={`px-3 py-1.5 text-xs font-mono-num font-bold border ${
                      ut.formation === f
                        ? 'bg-[#C8FF00] text-[#0B0E11] border-[#C8FF00]'
                        : 'bg-[#121820] text-[#CBD5E1] border-white/10'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2.5">
                {captainCard && (
                  <button
                    type="button"
                    onClick={() => setInspectCard({ card: captainCard, source: 'squad' })}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#121820] border border-white/15 text-xs font-bold text-[#CBD5E1] hover:border-[#C8FF00] hover:text-[#C8FF00] transition-colors whitespace-nowrap"
                  >
                    <Box size={14} /> Boneco 3D
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAutoBalancedMediumXI}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#121820] border border-white/20 text-xs font-bold text-[#E2E8F0] hover:border-[#C8FF00] hover:text-[#C8FF00] transition-colors whitespace-nowrap"
                  title="Monta um elenco equilibrado na faixa média (74–84)"
                >
                  <Wand2 size={14} /> Médio (Equil.)
                </button>
                <button
                  type="button"
                  onClick={handleAutoBestXI}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#192313] border border-[#C8FF00]/50 text-xs font-bold text-[#C8FF00] hover:bg-[#C8FF00] hover:text-[#0B0E11] transition-colors whitespace-nowrap"
                >
                  <Wand2 size={14} /> Melhor XI
                </button>
                <span className="text-xs text-[#9BA6B5] hidden sm:inline">
                  Clique em qualquer jogador no campo para trocar.
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Pitch */}
              <div className="lg:col-span-8 relative aspect-[16/10] w-full overflow-hidden border border-white/15 bg-[#155228]">
                <div className="absolute inset-0 grid grid-cols-10">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div key={i} className={i % 2 === 0 ? 'bg-[#1A6330]' : 'bg-[#165629]'} />
                  ))}
                </div>
                <div className="absolute inset-4 border border-white/45 pointer-events-none">
                  <div className="absolute top-0 bottom-0 left-1/2 border-l border-white/45" />
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border border-white/45" />
                  <div className="absolute left-0 top-[22%] bottom-[22%] w-[16%] border-y border-r border-white/45" />
                  <div className="absolute right-0 top-[22%] bottom-[22%] w-[16%] border-y border-l border-white/45" />
                </div>

                {/* FIFA Ultimate Team Chemistry Links */}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  {layout.map((slotA, i) => {
                    const cardA = lineupCards[i];
                    if (!cardA) return null;
                    const clubA = getClubForCard(cardA);
                    return layout.slice(i + 1).map((slotB, offset) => {
                      const j = i + 1 + offset;
                      const cardB = lineupCards[j];
                      if (!cardB) return null;
                      const d = Math.hypot(slotA.x - slotB.x, slotA.y - slotB.y);
                      if (d > 0.34) return null;
                      const clubB = getClubForCard(cardB);
                      const sameClub = cardA.clubId === cardB.clubId;
                      const sameLeague = clubA.league === clubB.league;
                      const stroke = sameClub
                        ? 'rgba(200,255,0,0.68)'
                        : sameLeague
                        ? 'rgba(250,204,21,0.5)'
                        : 'rgba(255,255,255,0.14)';
                      return (
                        <line
                          key={`${i}-${j}`}
                          x1={slotA.x * 100}
                          y1={slotA.y * 100}
                          x2={slotB.x * 100}
                          y2={slotB.y * 100}
                          stroke={stroke}
                          strokeWidth={sameClub ? '0.6' : '0.35'}
                        />
                      );
                    });
                  })}
                </svg>

                {layout.map((slot, idx) => {
                  const card = lineupCards[idx];
                  const isSelected = selectedSlot === idx;
                  const rarityColor = getRarityAccent(card?.rarity);
                  const pips = card
                    ? Math.min(
                        3,
                        1 +
                          (posGroup(card.position) === posGroup(slot.role) ? 1 : 0) +
                          (validLineup.filter(
                            (o) =>
                              o.uid !== card.uid &&
                              getClubForCard(o).league === getClubForCard(card).league
                          ).length >= 2
                            ? 1
                            : 0)
                      )
                    : 0;

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedSlot(isSelected ? null : idx)}
                      style={{ left: `${slot.x * 100}%`, top: `${slot.y * 100}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group"
                    >
                      <div
                        className={`fc-card-cut w-11 h-12 sm:w-12 sm:h-14 flex flex-col items-center justify-center transition-transform ${
                          isSelected ? 'scale-115' : 'group-hover:scale-110'
                        }`}
                        style={{
                          background: 'linear-gradient(155deg, #1B2330 0%, #090C11 100%)',
                          boxShadow: isSelected
                            ? 'inset 0 0 0 2px #C8FF00, 0 0 12px rgba(200,255,0,0.35)'
                            : `inset 0 0 0 1.5px ${rarityColor}AA`,
                        }}
                      >
                        <span
                          className="font-mono-num text-sm sm:text-base font-extrabold italic leading-none"
                          style={{ color: rarityColor }}
                        >
                          {card?.ovr ?? '–'}
                        </span>
                        <span className="text-[9px] font-display font-bold text-[#CBD5E1] leading-tight">
                          {card?.position ?? slot.role}
                        </span>
                        {/* 3 FIFA UT Chemistry Pips */}
                        {card && (
                          <div className="flex items-center gap-0.5 mt-0.5">
                            {[0, 1, 2].map((p) => (
                              <span
                                key={p}
                                className="w-1.5 h-1.5 rotate-45 inline-block"
                                style={{
                                  backgroundColor: p < pips ? '#C8FF00' : 'rgba(255,255,255,0.18)',
                                }}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                      <span
                        className={`mt-1 px-1.5 py-0.5 text-[10px] font-display font-bold tracking-wide whitespace-nowrap ${
                          isSelected ? 'bg-[#C8FF00] text-[#0B0E11]' : 'bg-[#0B0E11]/92 text-white'
                        }`}
                      >
                        {card?.shortName ?? 'Vazio'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Swap Panel */}
              <div className="lg:col-span-4 bg-[#121820] border border-white/10 p-4 max-h-[520px] flex flex-col">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <div className="text-xs text-[#C8FF00] font-medium">
                      {selectedSlot !== null
                        ? `Trocar vaga: ${layout[selectedSlot]?.role}`
                        : 'Resumo do time'}
                    </div>
                    <div className="font-mono-num text-sm font-bold text-white mt-0.5">
                      ATA {ratings.att} · MEI {ratings.mid} · DEF {ratings.def}
                    </div>
                  </div>
                  <ArrowLeftRight size={16} className="text-[#94A0B0]" />
                </div>

                {selectedSlot !== null ? (
                  <div className="mt-3 overflow-y-auto space-y-2 pr-1">
                    {ut.clubCards
                      .slice()
                      .sort((a, b) => b.ovr - a.ovr)
                      .map((c) => {
                        const inXI = lineupSet.has(c.uid);
                        return (
                          <button
                            key={c.uid}
                            type="button"
                            onClick={() => handleSwapIntoSlot(c.uid)}
                            className="w-full flex items-center justify-between gap-2 p-2.5 bg-[#18202A] border border-white/10 hover:border-[#C8FF00] text-left transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="font-mono-num text-lg font-extrabold text-[#C8FF00] w-7">
                                {c.ovr}
                              </span>
                              <div className="min-w-0">
                                <div className="font-display text-base font-bold text-white truncate leading-tight">
                                  {c.name}
                                </div>
                                <div className="text-[11px] text-[#94A0B0]">
                                  {c.position} · {RARITY_LABEL[c.rarity]} {inXI ? '· Titular' : ''}
                                </div>
                              </div>
                            </div>
                            <span className="text-xs font-semibold text-[#C8FF00] shrink-0">
                              Escalar
                            </span>
                          </button>
                        );
                      })}
                  </div>
                ) : (
                  <div className="mt-4 space-y-4">
                    <div className="text-xs text-[#94A0B0]">
                      Uniforme do seu clube UT em campo:
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {CLUBS.slice(0, 8).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() =>
                            onUpdateUT((prev) => ({
                              ...prev,
                              kitClubId: c.id,
                              customKit: { ...c.kit },
                              crestStyle: c.crestStyle,
                            }))
                          }
                          className={`p-2 border flex flex-col items-center gap-1 ${
                            ut.kitClubId === c.id
                              ? 'border-[#C8FF00] bg-[#192214]'
                              : 'border-white/10 bg-[#171E28]'
                          }`}
                        >
                          <ClubCrest club={c} size={28} />
                          <span className="text-[10px] font-display font-bold text-white">
                            {c.shortName}
                          </span>
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab('CUSTOMIZE')}
                      className="w-full py-2 text-xs font-semibold border border-[#C8FF00]/40 text-[#C8FF00] hover:bg-[#C8FF00] hover:text-[#0B0E11] transition-colors"
                    >
                      Personalizar cores, escudo e jogadores
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB: CAMPANHAS (TURNÊS TEMÁTICAS) */}
        {tab === 'CAMPAIGNS' && (
          <UTCampaignsTab
            ut={ut}
            onPlayStage={onPlayCampaignStage}
            onSimulateStage={handleSimulateCampaignStage}
            onClaimCampaignReward={handleClaimCampaignReward}
          />
        )}

        {/* TAB: DMEs (SBCs) & VANTAGENS DE ENTROSAMENTO */}
        {tab === 'DME' && (
          <UTDMETab
            ut={ut}
            lineupSet={lineupSet}
            onUpdateUT={onUpdateUT}
            onCompleteDME={handleCompleteDME}
            onNotify={showNotice}
          />
        )}

        {/* TAB: CUSTOMIZE CLUB, KIT & PLAYERS */}
        {tab === 'CUSTOMIZE' && (
          <UTCustomizeTab
            ut={ut}
            onUpdateUT={onUpdateUT}
            onNotify={showNotice}
            onOpenStadium={() => setTab('STADIUM')}
          />
        )}

        {/* TAB: STADIUM BUILDER */}
        {tab === 'STADIUM' && (
          <UTStadiumTab ut={ut} onUpdateUT={onUpdateUT} onNotify={showNotice} />
        )}

        {/* TAB: WALLET (Simulated Money + Prizes) */}
        {tab === 'WALLET' && (
          <UTWalletTab
            ut={ut}
            onDeposit={handleWalletDeposit}
            onClaimMilestone={handleClaimMilestone}
            onOpenFreeChest={handleOpenFreeChest}
          />
        )}

        {/* TAB: PACKS */}
        {tab === 'PACKS' && (
          <div className="mt-6 space-y-5">
            {(ut.unopenedPacks?.length ?? 0) > 0 && (
              <div className="bg-[#172112] border border-[#C8FF00]/60 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <PackageOpen size={28} className="text-[#C8FF00] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-[#C8FF00]">
                      Meus Pacotes Iniciais / Grátis ({(ut.unopenedPacks ?? []).length})
                    </div>
                    <h3 className="font-display text-2xl font-extrabold text-white leading-tight mt-0.5">
                      Comece do zero abrindo seus pacotes fracos
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(ut.unopenedPacks ?? []).map((pid, idx) => {
                        const p = UT_PACKS.find((item) => item.id === pid);
                        return (
                          <span
                            key={`${pid}_${idx}`}
                            className="px-2.5 py-1 text-[11px] font-bold bg-[#0B0E11] border text-white"
                            style={{ borderColor: p?.accent ?? '#C8FF00' }}
                          >
                            {p?.name ?? pid}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleOpenQueuedPack}
                    className="px-4 py-2.5 text-xs font-bold bg-[#121820] border border-[#C8FF00]/60 text-[#C8FF00] hover:bg-[#C8FF00] hover:text-[#0B0E11] transition-colors whitespace-nowrap"
                  >
                    Abrir próximo
                  </button>
                  <button
                    type="button"
                    onClick={handleAutoOpenAllQueuedPacks}
                    className="fc-slant inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#C8FF00] text-[#0B0E11] font-display text-lg font-extrabold hover:bg-[#D8FF45] transition-colors whitespace-nowrap"
                  >
                    <Wand2 size={16} /> Auto-abrir todos
                  </button>
                </div>
              </div>
            )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {UT_PACKS.map((pack) => {
              const affordable = ut.coins >= pack.price;
              return (
                <div
                  key={pack.id}
                  className="bg-[#121820] border border-white/12 p-5 flex flex-col justify-between gap-5"
                >
                  <div>
                    <div
                      className="h-1 w-full mb-4"
                      style={{ backgroundColor: pack.accent }}
                    />
                    {/* Minimal geometric pack visual */}
                    <div
                      className="h-44 w-full flex flex-col items-center justify-center border border-white/10 mb-4"
                      style={{
                        background: `linear-gradient(160deg, #1E2530 0%, #0D1117 65%, ${pack.accent}22 100%)`,
                      }}
                    >
                      <span className="font-display text-xs font-bold tracking-widest text-[#A6B0BE]">
                        FC 27 UT
                      </span>
                      <span
                        className="font-display text-3xl font-extrabold italic mt-1 text-center px-2 leading-tight"
                        style={{ color: pack.accent }}
                      >
                        {pack.name.replace('Pacote ', '')}
                      </span>
                      <span className="font-mono-num text-[11px] text-[#CBD5E1] mt-2">
                        {pack.cardCount} CARTAS · {pack.minOvr}+
                      </span>
                    </div>

                    <div className="font-display text-2xl font-extrabold text-white">
                      {pack.name}
                    </div>
                    <div className="text-xs text-[#A6B0BE] mt-1">{pack.subtitle}</div>
                    <div className="text-[11px] text-[#7D8A9C] mt-1 font-mono-num">
                      {pack.oddsLabel}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!affordable}
                    onClick={() => handleOpenPack(pack.id)}
                    className={`w-full py-3 font-display text-lg font-extrabold tracking-wide flex items-center justify-center gap-2 transition-colors ${
                      affordable
                        ? 'bg-[#C8FF00] text-[#0B0E11] hover:bg-[#D8FF45]'
                        : 'bg-[#1A212B] text-[#64748B] cursor-not-allowed'
                    }`}
                  >
                    <Coins size={16} /> {fmtCoins(pack.price)}
                  </button>
                </div>
              );
            })}
          </div>
          </div>
        )}

        {/* TAB: MARKET & CLUB share crisp filters */}
        {(tab === 'MARKET' || tab === 'CLUB') && (
          <div className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['TODOS', 'GOL', 'DEF', 'MEI', 'ATA'] as PosFilter[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPosFilter(p)}
                    className={`px-3 py-1.5 text-xs font-semibold border ${
                      posFilter === p
                        ? 'bg-[#C8FF00] text-[#0B0E11] border-[#C8FF00]'
                        : 'bg-[#121820] text-[#CBD5E1] border-white/10'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <span className="mx-1 text-[#4B5563]">|</span>
                {(['TODAS', 'toty', 'icone', 'especial', 'ouro', 'prata', 'bronze'] as Array<'TODAS' | CardRarity>).map(
                  (r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRarityFilter(r)}
                      className={`px-3 py-1.5 text-xs font-semibold border ${
                        rarityFilter === r
                          ? 'bg-white text-[#0B0E11] border-white'
                          : 'bg-[#121820] text-[#9BA6B5] border-white/10'
                      }`}
                    >
                      {r === 'TODAS' ? 'Todas' : RARITY_LABEL[r]}
                    </button>
                  )
                )}
              </div>

              {tab === 'MARKET' && (
                <button
                  type="button"
                  onClick={handleRefreshMarket}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#121820] border border-white/15 text-white hover:border-[#C8FF00]"
                >
                  <RefreshCw size={13} /> Atualizar mercado
                </button>
              )}
            </div>

            {tab === 'MARKET' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                {filteredMarket.map((listing) => {
                  const canBuy = ut.coins >= listing.price;
                  return (
                    <div key={listing.listingId} className="flex flex-col items-center gap-2.5 bg-[#121820] border border-white/10 p-4">
                      <PlayerCard
                        player={cardToPlayerDef(listing.card)}
                        club={getClubForCard(listing.card)}
                        rarity={listing.card.rarity}
                        show3DBadge
                        onClick={() =>
                          setInspectCard({
                            card: listing.card,
                            source: 'market',
                            listingId: listing.listingId,
                            price: listing.price,
                          })
                        }
                      />
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => handleBuyListing(listing.listingId)}
                        className={`w-full py-2.5 text-sm font-display font-extrabold tracking-wide flex items-center justify-center gap-1.5 transition-colors ${
                          canBuy
                            ? 'bg-[#C8FF00] text-[#0B0E11] hover:bg-[#D8FF45]'
                            : 'bg-[#1A212B] text-[#64748B] cursor-not-allowed'
                        }`}
                      >
                        <ShoppingBag size={14} /> {fmtCoins(listing.price)}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-5">
                {/* Quick 3-for-1 SBC Card Upgrade Strip */}
                <div className="bg-[#121820] border border-white/10 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[#C8FF00] flex items-center gap-1.5">
                      <Repeat size={14} /> Troca Rápida (DME)
                    </div>
                    <div className="text-xs text-[#9BA6B5] mt-0.5">
                      Troque 3 cartas reservas da mesma raridade por 1 carta melhor com animação de Walkout (85+).
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(['bronze', 'prata', 'ouro'] as Array<'bronze' | 'prata' | 'ouro'>).map((r) => {
                      const spareCount = ut.clubCards.filter((c) => !lineupSet.has(c.uid) && c.rarity === r).length;
                      const ready = spareCount >= 3;
                      const nextLabel = r === 'bronze' ? 'Prata/Ouro' : r === 'prata' ? 'Ouro/Esp.' : '85+ Walkout';
                      return (
                        <button
                          key={r}
                          type="button"
                          disabled={!ready}
                          onClick={() => handleUpgradeTrade(r)}
                          className={`px-3 py-2 text-xs font-bold border whitespace-nowrap transition-colors ${
                            ready
                              ? 'bg-[#C8FF00] text-[#0B0E11] border-[#C8FF00] hover:bg-[#D8FF45]'
                              : 'bg-[#171E28] text-[#64748B] border-white/10 cursor-not-allowed'
                          }`}
                        >
                          3× {RARITY_LABEL[r]} ({spareCount}) → {nextLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Auto-manage weak reserve cards */}
                <div className="bg-[#121820] border border-white/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[#A6B0BE]">
                    <span className="font-bold text-[#C8FF00]">Seleção Automática de Reservas:</span>{' '}
                    gerencie cartas Bronze/Prata fracas (≤74) fora do time titular em 1 clique.
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAutoListWeakCards}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#192313] border border-[#C8FF00]/50 text-[#C8FF00] hover:bg-[#C8FF00] hover:text-[#0B0E11] transition-colors whitespace-nowrap"
                    >
                      <Tag size={13} /> Auto-listar fracas (≤74)
                    </button>
                    <button
                      type="button"
                      onClick={handleAutoSellWeakCards}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#1A212B] border border-white/15 text-[#E2E8F0] hover:border-[#C8FF00] hover:text-[#C8FF00] transition-colors whitespace-nowrap"
                    >
                      <Trash2 size={13} /> Auto-vender fracas (≤74)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                {filteredClubCards.map((card) => {
                  const isStarter = lineupSet.has(card.uid);
                  const sellVal = getQuickSellValue(card);
                  return (
                    <div key={card.uid} className="flex flex-col items-center gap-2.5 bg-[#121820] border border-white/10 p-4">
                      <PlayerCard
                        player={cardToPlayerDef(card)}
                        club={getClubForCard(card)}
                        rarity={card.rarity}
                        chemStyle={card.chemStyle}
                        selected={isStarter}
                        show3DBadge
                        onClick={() => setInspectCard({ card, source: 'club' })}
                      />
                      {isStarter ? (
                        <div className="w-full py-2 text-center text-xs font-semibold text-[#C8FF00] border border-[#C8FF00]/30">
                          No time titular
                        </div>
                      ) : (
                        <div className="w-full grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenListModal(card)}
                            className="py-2 text-[11px] font-bold bg-[#192313] border border-[#C8FF00]/50 text-[#C8FF00] hover:bg-[#C8FF00] hover:text-[#0B0E11] flex items-center justify-center gap-1 transition-colors"
                          >
                            <Tag size={12} /> Listar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickSellFromClub(card)}
                            className="py-2 text-[11px] font-semibold bg-[#1A212B] border border-white/10 text-[#CBD5E1] hover:text-[#F87171] hover:border-[#F87171]/50 flex items-center justify-center gap-1"
                            title={`Venda rápida (+${fmtCoins(sellVal)})`}
                          >
                            <Trash2 size={12} /> +{fmtCoins(sellVal)}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: TRANSFER LIST (VENDAS & ANÚNCIOS) */}
        {tab === 'TRANSFERS' && (() => {
          const activeList = ut.transferList ?? [];
          const soldList = ut.soldHistory ?? [];
          const unclaimedCount = soldList.filter((s) => !s.claimed).length;
          const unclaimedTotal = soldList
            .filter((s) => !s.claimed)
            .reduce((sum, s) => sum + s.soldPrice, 0);

          return (
            <div className="mt-6 space-y-6">
              {/* Summary Strip */}
              <div className="bg-[#121820] border border-white/10 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[#C8FF00]">
                    Lista de Transferências
                  </div>
                  <h2 className="font-display text-3xl font-extrabold text-white mt-0.5">
                    Venda e liste suas cartas
                  </h2>
                  <p className="text-xs text-[#9BA6B5] mt-1">
                    {activeList.length} {activeList.length === 1 ? 'anúncio ativo' : 'anúncios ativos'} ·{' '}
                    {unclaimedCount > 0
                      ? `${fmtCoins(unclaimedTotal)} moedas prontas para resgate`
                      : 'Defina preços competitivos para vender mais rápido.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {unclaimedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => handleClaimSoldCoins()}
                      className="fc-slant inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#C8FF00] text-[#0B0E11] font-display text-lg font-extrabold hover:bg-[#D8FF45]"
                    >
                      <Coins size={16} /> Resgatar +{fmtCoins(unclaimedTotal)}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCheckTransferSales(0.14)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#1A222C] border border-white/15 text-xs font-bold text-white hover:border-[#C8FF00] hover:text-[#C8FF00]"
                  >
                    <RefreshCw size={14} /> Checar vendas / Avançar tempo
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('CLUB')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-white/15 text-xs font-bold text-[#CBD5E1] hover:text-white"
                  >
                    <Tag size={14} /> Listar do Clube
                  </button>
                </div>
              </div>

              {/* Active Listings */}
              <div>
                <h3 className="font-display text-xl font-bold text-white mb-3">
                  Cartas à venda ({activeList.length})
                </h3>
                {activeList.length === 0 ? (
                  <div className="bg-[#121820] border border-white/10 p-8 text-center text-sm text-[#9BA6B5]">
                    Você não tem cartas listadas. Vá em <span className="text-white font-semibold">Meu Clube</span> e clique em{' '}
                    <span className="text-[#C8FF00] font-semibold">Listar</span> em qualquer carta reserva.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                    {activeList.map((item) => {
                      const info = getSaleChanceInfo(item.askingPrice, item.marketPrice);
                      return (
                        <div
                          key={item.listingId}
                          className="flex flex-col items-center gap-2.5 bg-[#121820] border border-white/10 p-4"
                        >
                          <PlayerCard
                            player={cardToPlayerDef(item.card)}
                            club={getClubForCard(item.card)}
                            rarity={item.card.rarity}
                            chemStyle={item.card.chemStyle}
                            show3DBadge
                            onClick={() => setInspectCard({ card: item.card, source: 'reveal' })}
                          />
                          <div className="w-full bg-[#0B0E11] border border-white/10 px-3 py-2 text-xs font-mono-num">
                            <div className="flex justify-between">
                              <span className="text-[#94A0B0]">Seu preço</span>
                              <span className="text-[#C8FF00] font-bold">
                                {fmtCoins(item.askingPrice)}
                              </span>
                            </div>
                            <div className="flex justify-between mt-0.5">
                              <span className="text-[#94A0B0]">Mercado</span>
                              <span className="text-[#CBD5E1]">
                                {fmtCoins(item.marketPrice)}
                              </span>
                            </div>
                            <div
                              className="mt-1 text-[10px] font-sans font-bold text-center"
                              style={{ color: info.color }}
                            >
                              {info.label} ({Math.round(info.chance * 100)}%)
                            </div>
                          </div>
                          <div className="w-full grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleLowerListingPrice(item.listingId)}
                              className="py-1.5 text-[11px] font-semibold bg-[#1A222C] border border-white/10 text-[#FACC15] hover:border-[#FACC15]/60"
                            >
                              -10% preço
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCancelListing(item.listingId)}
                              className="py-1.5 text-[11px] font-semibold bg-[#1A212B] border border-white/10 text-[#CBD5E1] hover:text-white"
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Sold History */}
              <div>
                <h3 className="font-display text-xl font-bold text-white mb-3">
                  Vendas concluídas ({soldList.length})
                </h3>
                {soldList.length === 0 ? (
                  <div className="bg-[#121820] border border-white/10 p-6 text-sm text-[#9BA6B5]">
                    Nenhuma venda concluída ainda.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {soldList.map((s) => (
                      <div
                        key={s.id}
                        className="bg-[#121820] border border-white/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <div className="font-display text-lg font-bold text-white">
                            {s.cardName}{' '}
                            <span
                              className="font-mono-num text-sm"
                              style={{ color: getRarityAccent(s.rarity) }}
                            >
                              {s.ovr}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#94A0B0]">
                            {RARITY_LABEL[s.rarity]} · vendido às {s.soldAt}
                          </div>
                        </div>
                        <div className="flex items-center gap-3 font-mono-num">
                          <span className="text-[#C8FF00] font-bold">
                            +{fmtCoins(s.soldPrice)}
                          </span>
                          {s.claimed ? (
                            <span className="text-xs text-[#64748B] flex items-center gap-1">
                              <Check size={13} /> Resgatado
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleClaimSoldCoins(s.id)}
                              className="px-3 py-1.5 text-xs font-bold bg-[#C8FF00] text-[#0B0E11] hover:bg-[#D8FF45]"
                            >
                              Resgatar
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </div>

      {/* DRAMATIC WALKOUT PACK REVEAL MODAL */}
      {packReveal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#05080C]/96 p-4">
          {packReveal.stage === 'FLASH' && revealHeadline ? (
            <div className="text-center animate-fc-walkout">
              <div
                className="mx-auto h-2 w-56 mb-6"
                style={{ backgroundColor: revealColor, boxShadow: `0 0 36px ${revealColor}` }}
              />
              <div className="text-sm font-semibold tracking-[0.22em] text-[#CBD5E1] uppercase">
                {packReveal.packName} · {RARITY_LABEL[revealHeadline.rarity]}
              </div>
              <div
                className="font-display text-8xl sm:text-9xl font-extrabold italic leading-none mt-2"
                style={{ color: revealColor }}
              >
                {revealHeadline.ovr}
              </div>
              <div className="font-display text-3xl font-bold text-white mt-2">
                {revealHeadline.position} · {revealHeadline.clubShort}
              </div>
              {revealHeadline.ovr >= 85 && (
                <div
                  className="mt-4 inline-block px-3 py-1 text-xs font-display font-extrabold tracking-[0.22em] border"
                  style={{ color: revealColor, borderColor: revealColor }}
                >
                  WALKOUT 3D
                </div>
              )}
            </div>
          ) : packReveal.stage === 'WALKOUT' && revealHeadline ? (
            <WalkoutFigure
              card={revealHeadline}
              club={getClubForCard(revealHeadline)}
              accentColor={revealColor}
              onSkip={() => {
                clearRevealTimers();
                setPackReveal((cur) => (cur ? { ...cur, stage: 'REVEAL' } : cur));
              }}
            />
          ) : (
            <div className="w-full max-w-5xl bg-[#11161D] border border-white/15 p-6 sm:p-8 animate-fc-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4 mb-6">
                <div>
                  <div className="text-xs font-medium text-[#C8FF00]">{packReveal.packName}</div>
                  <h2 className="font-display text-4xl font-extrabold text-white">
                    Cartas reveladas
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAutoSellWeakFromReveal}
                    className="px-3.5 py-2.5 text-xs font-bold bg-[#1A212B] border border-white/15 text-[#CBD5E1] hover:border-[#C8FF00] hover:text-[#C8FF00] transition-colors whitespace-nowrap"
                  >
                    Auto-vender fracas (≤74)
                  </button>
                  <button
                    type="button"
                    onClick={handleAutoEquipAndCloseReveal}
                    className="px-4 py-2.5 text-xs font-bold bg-[#192313] border border-[#C8FF00]/60 text-[#C8FF00] hover:bg-[#C8FF00] hover:text-[#0B0E11] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Wand2 size={14} /> Auto-escalar e enviar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearRevealTimers();
                      setPackReveal(null);
                    }}
                    className="fc-slant px-5 py-2.5 bg-[#C8FF00] text-[#0B0E11] font-display text-lg font-extrabold hover:bg-[#D8FF45]"
                  >
                    Enviar ao clube
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-start justify-center gap-5">
                {packReveal.cards.map((card) => {
                  const sold = packReveal.soldUids.includes(card.uid);
                  const val = getQuickSellValue(card);
                  return (
                    <div
                      key={card.uid}
                      className={`flex flex-col items-center gap-2.5 animate-fc-walkout ${
                        sold ? 'opacity-35 pointer-events-none' : ''
                      }`}
                    >
                      <PlayerCard
                        player={cardToPlayerDef(card)}
                        club={getClubForCard(card)}
                        rarity={card.rarity}
                        chemStyle={card.chemStyle}
                        show3DBadge
                        onClick={() => setInspectCard({ card, source: 'reveal' })}
                      />
                      <button
                        type="button"
                        disabled={sold}
                        onClick={() => handleQuickSellFromReveal(card)}
                        className="w-full py-2 text-xs font-semibold bg-[#1A212B] border border-white/10 text-[#CBD5E1] hover:text-[#C8FF00] hover:border-[#C8FF00]/40"
                      >
                        {sold ? 'Vendida' : `Venda rápida (+${fmtCoins(val)})`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
      {/* INTERACTIVE 3D PLAYER SHOWCASE MODAL */}
      {inspectCard && (
        <Player3DModal
          card={inspectCard.card}
          club={inspectCard.source === 'squad' ? userClub : getClubForCard(inspectCard.card)}
          accentColor={getRarityAccent(inspectCard.card.rarity)}
          onClose={() => setInspectCard(null)}
          actionLabel={
            inspectCard.source === 'market' && inspectCard.price !== undefined
              ? `Contratar (${fmtCoins(inspectCard.price)})`
              : inspectCard.source === 'club' && !lineupSet.has(inspectCard.card.uid)
              ? 'Listar à venda'
              : undefined
          }
          actionVariant={inspectCard.source === 'market' ? 'buy' : 'info'}
          actionDisabled={
            inspectCard.source === 'market' && inspectCard.price !== undefined
              ? ut.coins < inspectCard.price
              : false
          }
          onAction={
            inspectCard.source === 'market' && inspectCard.listingId
              ? () => {
                  handleBuyListing(inspectCard.listingId!);
                  setInspectCard(null);
                }
              : inspectCard.source === 'club' && !lineupSet.has(inspectCard.card.uid)
              ? () => {
                  const cardToList = inspectCard.card;
                  setInspectCard(null);
                  handleOpenListModal(cardToList);
                }
              : undefined
          }
          secondaryActionLabel={
            inspectCard.source === 'club' && !lineupSet.has(inspectCard.card.uid)
              ? `Rápida (+${fmtCoins(getQuickSellValue(inspectCard.card))})`
              : undefined
          }
          onSecondaryAction={
            inspectCard.source === 'club' && !lineupSet.has(inspectCard.card.uid)
              ? () => {
                  handleQuickSellFromClub(inspectCard.card);
                  setInspectCard(null);
                }
              : undefined
          }
        />
      )}
      {/* LIST CARD FOR SALE MODAL */}
      {listModalCard && (() => {
        const marketPrice = getCardMarketPrice(listModalCard);
        const info = getSaleChanceInfo(listPriceInput, marketPrice);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#05080C]/92 p-4">
            <div className="w-full max-w-md bg-[#11161D] border border-white/15 p-6 animate-fc-in">
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3 mb-4">
                <div>
                  <div className="text-[11px] font-semibold text-[#C8FF00] uppercase tracking-wider">
                    Listar no Mercado
                  </div>
                  <h3 className="font-display text-3xl font-extrabold text-white leading-tight">
                    {listModalCard.name}{' '}
                    <span
                      className="font-mono-num text-xl"
                      style={{ color: getRarityAccent(listModalCard.rarity) }}
                    >
                      {listModalCard.ovr}
                    </span>
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setListModalCard(null)}
                  className="p-1 text-[#9BA6B5] hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="bg-[#0B0E11] border border-white/10 p-3 flex items-center justify-between text-xs font-mono-num mb-4">
                <span className="text-[#94A0B0]">Valor de mercado</span>
                <span className="text-white font-bold">{fmtCoins(marketPrice)} moedas</span>
              </div>

              <label className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                Seu preço de venda (moedas)
              </label>
              <input
                type="number"
                min={250}
                step={50}
                value={listPriceInput}
                onChange={(e) => setListPriceInput(Math.max(250, Number(e.target.value) || 250))}
                className="w-full bg-[#0B0E11] border border-white/20 px-3 py-2.5 text-lg font-mono-num font-bold text-[#C8FF00] focus:outline-none focus:border-[#C8FF00]"
              />

              <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                {[
                  ['-10%', Math.round((marketPrice * 0.9) / 50) * 50],
                  ['Mercado', marketPrice],
                  ['+15%', Math.round((marketPrice * 1.15) / 50) * 50],
                  ['+30%', Math.round((marketPrice * 1.3) / 50) * 50],
                ].map(([label, val]) => (
                  <button
                    key={String(label)}
                    type="button"
                    onClick={() => setListPriceInput(Math.max(250, Number(val)))}
                    className="py-1.5 text-[11px] font-bold bg-[#171E28] border border-white/10 text-[#CBD5E1] hover:border-[#C8FF00] hover:text-[#C8FF00]"
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between text-xs border-y border-white/10 py-2.5">
                <span className="text-[#94A0B0]">Probabilidade de venda</span>
                <span className="font-bold font-mono-num" style={{ color: info.color }}>
                  {info.label} ({Math.round(info.chance * 100)}%)
                </span>
              </div>

              <div className="mt-5 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setListModalCard(null)}
                  className="flex-1 py-2.5 text-xs font-semibold bg-[#1A212B] border border-white/10 text-[#CBD5E1] hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmListCard}
                  className="flex-1 fc-slant py-2.5 bg-[#C8FF00] text-[#0B0E11] font-display text-lg font-extrabold hover:bg-[#D8FF45]"
                >
                  Listar carta
                </button>
              </div>
            </div>
          </div>
        );
      })()}
      {/* PLAYER PICK 1-DE-3 MODAL (DME REWARD) */}
      {playerPick && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#05080C]/96 p-4">
          <div className="w-full max-w-4xl bg-[#11161D] border border-[#C8FF00]/40 p-6 sm:p-8 animate-fc-in">
            <div className="border-b border-white/10 pb-4 mb-6 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold tracking-[0.18em] text-[#C8FF00] uppercase">
                  Escolha de Jogador · 1 de {playerPick.cards.length}
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white mt-0.5">
                  {playerPick.title}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleAutoPickBestPlayer}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#192313] border border-[#C8FF00]/60 text-[#C8FF00] hover:bg-[#C8FF00] hover:text-[#0B0E11] transition-colors whitespace-nowrap"
                >
                  <Wand2 size={14} /> Auto-escolher melhor
                </button>
                <span className="text-xs text-[#9BA6B5] hidden sm:inline">
                  Selecione a carta para levar ao clube
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-start justify-items-center">
              {playerPick.cards.map((card) => (
                <div
                  key={card.uid}
                  className="flex flex-col items-center gap-3 w-full max-w-[220px] animate-fc-walkout"
                >
                  <PlayerCard
                    player={cardToPlayerDef(card)}
                    club={getClubForCard(card)}
                    rarity={card.rarity}
                    chemStyle={card.chemStyle}
                    show3DBadge
                    onClick={() => handlePickPlayerCard(card)}
                  />
                  <button
                    type="button"
                    onClick={() => handlePickPlayerCard(card)}
                    className="w-full fc-slant py-2.5 bg-[#C8FF00] text-[#0B0E11] font-display text-lg font-extrabold hover:bg-[#D8FF45] transition-colors"
                  >
                    Escolher {card.ovr}
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectCard({ card, source: 'reveal' })}
                    className="w-full py-1.5 text-[11px] font-semibold bg-[#1A212B] border border-white/10 text-[#CBD5E1] hover:text-white hover:border-white/30"
                  >
                    Ver boneco em 3D
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {/* ZERO-TO-HERO LEAGUE & CLUB CREATOR WIZARD */}
      {showOnboarding && (
        <UTOnboardingModal
          canClose={Boolean(ut.setupComplete)}
          onClose={() => setShowOnboarding(false)}
          onComplete={handleCompleteOnboarding}
        />
      )}
    </main>
  );
}
