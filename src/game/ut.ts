import { CLUBS, FORMATION_LAYOUTS, getClubById } from './data';
import {
  CardRarity,
  Club,
  ClubKit,
  CrestStyle,
  Difficulty,
  FormationId,
  PlayerDef,
  PositionCode,
  UTCard,
  UTLeagueId,
  UTMarketListing,
  UTPackDef,
  UTStadiumState,
  UTState,
} from './types';

export const RARITY_LABEL: Record<CardRarity, string> = {
  bronze: 'Bronze',
  prata: 'Prata',
  ouro: 'Ouro',
  especial: 'Especial',
  icone: 'Ícone',
  toty: 'TOTY',
};

export const RARITY_RANK: Record<CardRarity, number> = {
  bronze: 1,
  prata: 2,
  ouro: 3,
  especial: 4,
  icone: 5,
  toty: 6,
};

export const UT_PACKS: UTPackDef[] = [
  {
    id: 'pack_bronze_inicial',
    name: 'Pacote Bronze Inicial',
    subtitle: '3 cartas fracas · começo real do zero',
    price: 1200,
    cardCount: 3,
    minOvr: 58,
    accent: '#B87A4A',
    oddsLabel: 'Bronze 88% · Prata 12% · Ouro 0%',
    weights: { bronze: 88, prata: 12, ouro: 0, especial: 0, icone: 0, toty: 0 },
  },
  {
    id: 'pack_bronze',
    name: 'Pacote Bronze',
    subtitle: '3 cartas · maioria Bronze 58–74',
    price: 2200,
    cardCount: 3,
    minOvr: 60,
    accent: '#D99B66',
    oddsLabel: 'Bronze 78% · Prata 20% · Ouro 2%',
    weights: { bronze: 78, prata: 20, ouro: 2, especial: 0, icone: 0, toty: 0 },
  },
  {
    id: 'pack_prata_basico',
    name: 'Pacote Prata Básico',
    subtitle: '3 cartas · nível médio (68–79)',
    price: 3800,
    cardCount: 3,
    minOvr: 68,
    accent: '#94A3B8',
    oddsLabel: 'Bronze 32% · Prata 58% · Ouro 10%',
    weights: { bronze: 32, prata: 58, ouro: 10, especial: 0, icone: 0, toty: 0 },
  },
  {
    id: 'pack_prata',
    name: 'Pacote Prata',
    subtitle: '3 cartas · garantia 75+',
    price: 6000,
    cardCount: 3,
    minOvr: 75,
    accent: '#CBD5E1',
    oddsLabel: 'Prata 66% · Ouro 30% · Especial 4%',
    weights: { bronze: 0, prata: 66, ouro: 30, especial: 4, icone: 0, toty: 0 },
  },
  {
    id: 'pack_ouro',
    name: 'Pacote Ouro',
    subtitle: '3 cartas · garantia 82+',
    price: 12000,
    cardCount: 3,
    minOvr: 82,
    accent: '#FACC15',
    oddsLabel: 'Ouro 78% · Especial 18% · Ícone 4%',
    weights: { bronze: 0, prata: 0, ouro: 78, especial: 18, icone: 3, toty: 1 },
  },
  {
    id: 'pack_walkout',
    name: 'Pacote Walkout 85+',
    subtitle: '3 cartas · boneco 85+ garantido',
    price: 24000,
    cardCount: 3,
    minOvr: 85,
    accent: '#C8FF00',
    oddsLabel: '85+ 100% · Especial 34% · Ícone 9%',
    weights: { bronze: 0, prata: 0, ouro: 53, especial: 34, icone: 9, toty: 4 },
  },
  {
    id: 'pack_icone',
    name: 'Pacote Lendas & TOTY',
    subtitle: '2 cartas · garantia 91+',
    price: 75000,
    cardCount: 2,
    minOvr: 91,
    accent: '#F8FAFC',
    oddsLabel: 'Ícone 55% · TOTY 35%',
    weights: { bronze: 0, prata: 0, ouro: 0, especial: 10, icone: 55, toty: 35 },
  },
];

type CardTemplate = Omit<UTCard, 'uid'>;

function makeSpecial(
  playerId: string,
  name: string,
  shortName: string,
  number: number,
  position: PositionCode,
  ovr: number,
  rarity: CardRarity,
  clubId: string,
  clubName: string,
  clubShort: string,
  league: string,
  skin: string,
  hair: string,
  stats: [number, number, number, number, number, number]
): CardTemplate {
  return {
    playerId,
    name,
    shortName,
    number,
    position,
    ovr,
    rarity,
    clubId,
    clubName,
    clubShort,
    league,
    skin,
    hair,
    stats: {
      vel: stats[0],
      fin: stats[1],
      pas: stats[2],
      dri: stats[3],
      def: stats[4],
      fis: stats[5],
    },
  };
}

const ICONS_AND_TOTY: CardTemplate[] = [
  // ÍCONES
  makeSpecial('ic_pele', 'Pelé', 'PELÉ', 10, 'MEI', 98, 'icone', 'icone', 'Ícones Eternos', 'ICN', 'Lendas', '#8A5A3C', '#12100E', [96, 97, 94, 97, 60, 82]),
  makeSpecial('ic_r9', 'Ronaldo Fenômeno', 'RONALDO', 9, 'ATA', 96, 'icone', 'icone', 'Ícones Eternos', 'ICN', 'Lendas', '#A97751', '#14110E', [97, 96, 84, 96, 46, 84]),
  makeSpecial('ic_maradona', 'Diego Maradona', 'MARADONA', 10, 'MEI', 96, 'icone', 'icone', 'Ícones Eternos', 'ICN', 'Lendas', '#D9B18A', '#1B1612', [92, 94, 95, 98, 42, 78]),
  makeSpecial('ic_ronaldinho', 'Ronaldinho Gaúcho', 'R10', 10, 'PON', 95, 'icone', 'icone', 'Ícones Eternos', 'ICN', 'Lendas', '#9D6D49', '#161210', [93, 91, 93, 97, 38, 82]),
  makeSpecial('ic_zidane', 'Zinedine Zidane', 'ZIDANE', 5, 'MEI', 95, 'icone', 'icone', 'Ícones Eternos', 'ICN', 'Lendas', '#E3BD98', '#3B2C1E', [86, 92, 96, 96, 75, 86]),
  makeSpecial('ic_cruyff', 'Johan Cruyff', 'CRUYFF', 14, 'ATA', 95, 'icone', 'icone', 'Ícones Eternos', 'ICN', 'Lendas', '#ECC9AC', '#4D3822', [92, 93, 92, 95, 44, 76]),
  makeSpecial('ic_maldini', 'Paolo Maldini', 'MALDINI', 3, 'ZAG', 94, 'icone', 'icone', 'Ícones Eternos', 'ICN', 'Lendas', '#E5BF9A', '#241B14', [86, 56, 78, 72, 96, 87]),
  makeSpecial('ic_buffon', 'Gianluigi Buffon', 'BUFFON', 1, 'GOL', 93, 'icone', 'icone', 'Ícones Eternos', 'ICN', 'Lendas', '#E7C4A4', '#231A13', [62, 24, 80, 64, 52, 90]),
  makeSpecial('ic_henry', 'Thierry Henry', 'HENRY', 14, 'ATA', 93, 'icone', 'icone', 'Ícones Eternos', 'ICN', 'Lendas', '#6F4830', '#12100E', [95, 93, 85, 92, 52, 82]),
  makeSpecial('ic_kaka', 'Kaká', 'KAKÁ', 22, 'MEI', 93, 'icone', 'icone', 'Ícones Eternos', 'ICN', 'Lendas', '#E7C4A6', '#2B1F16', [92, 88, 90, 93, 56, 78]),
  makeSpecial('ic_rcarlos', 'Roberto Carlos', 'R. CARLOS', 6, 'LAT', 92, 'icone', 'icone', 'Ícones Eternos', 'ICN', 'Lendas', '#9E6E4A', '#14110E', [95, 86, 84, 82, 89, 90]),
  makeSpecial('ic_cafu', 'Cafu', 'CAFU', 2, 'LAT', 92, 'icone', 'icone', 'Ícones Eternos', 'ICN', 'Lendas', '#8E5E3E', '#14110E', [94, 70, 86, 85, 90, 88]),

  // TOTY
  makeSpecial('ty_mbappe', 'Kylian Mbappé', 'MBAPPÉ', 9, 'ATA', 97, 'toty', 'madrid', 'Real Madrid', 'RMA', 'LaLiga', '#8B5B3C', '#151210', [99, 96, 89, 97, 45, 88]),
  makeSpecial('ty_vini', 'Vinícius Jr.', 'VINI JR.', 7, 'PON', 96, 'toty', 'madrid', 'Real Madrid', 'RMA', 'LaLiga', '#754A2F', '#14110E', [98, 92, 89, 98, 42, 79]),
  makeSpecial('ty_messi', 'Lionel Messi', 'MESSI', 10, 'ATA', 96, 'toty', 'argentina', 'Argentina', 'ARG', 'Seleções', '#E8C5A6', '#332418', [89, 96, 97, 98, 40, 74]),
  makeSpecial('ty_haaland', 'Erling Haaland', 'HAALAND', 9, 'ATA', 96, 'toty', 'mancity', 'Manchester City', 'MCI', 'Premier League', '#F2D5BC', '#D4B673', [94, 98, 78, 86, 52, 96]),
  makeSpecial('ty_bellingham', 'Jude Bellingham', 'BELLINGHAM', 5, 'MEI', 96, 'toty', 'madrid', 'Real Madrid', 'RMA', 'LaLiga', '#C4926B', '#1C1611', [90, 93, 93, 95, 86, 92]),
  makeSpecial('ty_rodri', 'Rodri', 'RODRI', 16, 'VOL', 95, 'toty', 'mancity', 'Manchester City', 'MCI', 'Premier League', '#DFB48E', '#241B14', [82, 86, 95, 90, 93, 94]),
  makeSpecial('ty_yamal', 'Lamine Yamal', 'YAMAL', 19, 'PON', 94, 'toty', 'catalunha', 'FC Barcelona', 'BAR', 'LaLiga', '#9C6D49', '#191410', [95, 89, 92, 97, 42, 74]),
];

const STARTER_BRONZE_SILVER: CardTemplate[] = [
  makeSpecial('bz_gk', 'Rafael Duarte', 'DUARTE', 1, 'GOL', 66, 'bronze', 'palestra', 'Palmeiras', 'PAL', 'Brasileirão Série A', '#E3BC98', '#2E2218', [44, 18, 60, 42, 34, 67]),
  makeSpecial('bz_rb', 'Lucas Mota', 'MOTA', 2, 'LAT', 67, 'bronze', 'palestra', 'Palmeiras', 'PAL', 'Brasileirão Série A', '#BE8E66', '#1A1410', [74, 48, 62, 63, 64, 65]),
  makeSpecial('bz_cb1', 'Tiago Nogueira', 'NOGUEIRA', 4, 'ZAG', 68, 'bronze', 'rubronegro', 'Flamengo', 'FLA', 'Brasileirão Série A', '#D8AE89', '#241B14', [60, 38, 56, 54, 69, 72]),
  makeSpecial('bz_cb2', 'Diego Barros', 'BARROS', 3, 'ZAG', 65, 'bronze', 'palestra', 'Palmeiras', 'PAL', 'Brasileirão Série A', '#8C5C3D', '#14110E', [62, 35, 54, 52, 66, 70]),
  makeSpecial('bz_lb', 'Matheus Pires', 'PIRES', 6, 'LAT', 69, 'bronze', 'rubronegro', 'Flamengo', 'FLA', 'Brasileirão Série A', '#E5C09E', '#3A2C1E', [76, 46, 65, 66, 65, 64]),
  makeSpecial('bz_cm1', 'Caio Ribeiro', 'RIBEIRO', 8, 'MEI', 70, 'bronze', 'palestra', 'Palmeiras', 'PAL', 'Brasileirão Série A', '#C9986E', '#1E1712', [68, 62, 71, 69, 60, 64]),
  makeSpecial('bz_cdm', 'Bruno Tavares', 'TAVARES', 5, 'VOL', 68, 'bronze', 'rubronegro', 'Flamengo', 'FLA', 'Brasileirão Série A', '#A67853', '#161210', [64, 54, 66, 64, 69, 71]),
  makeSpecial('bz_cm2', 'Igor Santana', 'SANTANA', 15, 'MEI', 72, 'bronze', 'rubronegro', 'Flamengo', 'FLA', 'Brasileirão Série A', '#784E33', '#14110E', [71, 64, 72, 72, 58, 67]),
  makeSpecial('bz_rw', 'Henrique Dias', 'H. DIAS', 7, 'PON', 73, 'prata', 'palestra', 'Palmeiras', 'PAL', 'Brasileirão Série A', '#E2B892', '#261C15', [80, 68, 67, 74, 38, 61]),
  makeSpecial('bz_st', 'Gustavo Lima', 'G. LIMA', 9, 'ATA', 74, 'prata', 'rubronegro', 'Flamengo', 'FLA', 'Brasileirão Série A', '#C29168', '#1C1611', [77, 76, 62, 71, 34, 72]),
  makeSpecial('bz_lw', 'Felipe Andrade', 'ANDRADE', 11, 'PON', 71, 'bronze', 'palestra', 'Palmeiras', 'PAL', 'Brasileirão Série A', '#E8C5A6', '#4A3624', [78, 65, 66, 72, 36, 60]),
  makeSpecial('bz_sub1', 'Vitor Mendes', 'MENDES', 14, 'ATA', 73, 'bronze', 'palestra', 'Palmeiras', 'PAL', 'Brasileirão Série A', '#A87752', '#171410', [78, 70, 62, 70, 34, 66]),
  makeSpecial('bz_sub2', 'Danilo Rocha', 'ROCHA', 18, 'MEI', 72, 'bronze', 'rubronegro', 'Flamengo', 'FLA', 'Brasileirão Série A', '#DFB48E', '#2B1F16', [70, 64, 71, 70, 58, 65]),
  makeSpecial('bz_sub3', 'André Souza', 'SOUZA', 13, 'ZAG', 71, 'bronze', 'palestra', 'Palmeiras', 'PAL', 'Brasileirão Série A', '#6E472F', '#12100E', [66, 38, 58, 54, 72, 74]),
  // Extra humble low-OVR cards for genuine weak starter packs
  makeSpecial('bz_w1', 'Renan Campos', 'CAMPOS', 23, 'GOL', 59, 'bronze', 'palestra', 'Palmeiras', 'PAL', 'Brasileirão Série A', '#D8AE89', '#241B14', [40, 14, 52, 38, 28, 60]),
  makeSpecial('bz_w2', 'Paulo Vieira', 'VIEIRA', 25, 'ZAG', 61, 'bronze', 'rubronegro', 'Flamengo', 'FLA', 'Brasileirão Série A', '#9E6E4A', '#14110E', [56, 30, 48, 46, 62, 66]),
  makeSpecial('bz_w3', 'João Batista', 'BATISTA', 27, 'LAT', 62, 'bronze', 'palestra', 'Palmeiras', 'PAL', 'Brasileirão Série A', '#E3BC98', '#332418', [69, 41, 56, 58, 59, 60]),
  makeSpecial('bz_w4', 'Felipe Nery', 'NERY', 29, 'VOL', 63, 'bronze', 'rubronegro', 'Flamengo', 'FLA', 'Brasileirão Série A', '#7A4F34', '#14110E', [58, 48, 60, 57, 64, 67]),
  makeSpecial('bz_w5', 'Pedro Duarte', 'P. DUARTE', 31, 'MEI', 64, 'bronze', 'palestra', 'Palmeiras', 'PAL', 'Brasileirão Série A', '#E8C5A6', '#2B1F16', [64, 55, 65, 63, 52, 58]),
  makeSpecial('bz_w6', 'Murilo Costa', 'COSTA', 33, 'PON', 62, 'bronze', 'rubronegro', 'Flamengo', 'FLA', 'Brasileirão Série A', '#C29168', '#1C1611', [74, 56, 56, 64, 30, 54]),
  makeSpecial('bz_w7', 'Breno Araújo', 'ARAÚJO', 35, 'ATA', 60, 'bronze', 'palestra', 'Palmeiras', 'PAL', 'Brasileirão Série A', '#AD7D57', '#171410', [68, 62, 50, 58, 28, 63]),
  makeSpecial('bz_w8', 'Gabriel Moura', 'MOURA', 37, 'MEI', 67, 'bronze', 'rubronegro', 'Flamengo', 'FLA', 'Brasileirão Série A', '#DFB48E', '#1F1812', [66, 58, 67, 66, 55, 62]),
];

function buildCatalog(): CardTemplate[] {
  const clubCards: CardTemplate[] = [];
  for (const club of CLUBS) {
    for (const p of club.players) {
      const rarity: CardRarity =
        p.ovr >= 90 ? 'especial' : p.ovr >= 83 ? 'ouro' : p.ovr >= 75 ? 'prata' : 'bronze';
      clubCards.push({
        playerId: p.id,
        name: p.name,
        shortName: p.shortName,
        number: p.number,
        position: p.position,
        ovr: p.ovr,
        rarity,
        clubId: club.id,
        clubName: club.name,
        clubShort: club.shortName,
        league: club.league,
        skin: p.skin,
        hair: p.hair,
        stats: { ...p.stats },
      });
    }
  }
  return [...STARTER_BRONZE_SILVER, ...clubCards, ...ICONS_AND_TOTY];
}

export const UT_CATALOG: CardTemplate[] = buildCatalog();

let uidSeq = 1;
export function instantiateCard(tpl: CardTemplate): UTCard {
  return {
    ...tpl,
    stats: { ...tpl.stats },
    uid: `ut_${Date.now().toString(36)}_${uidSeq++}_${Math.floor(Math.random() * 9999)}`,
  };
}

function pickWeightedRarity(weights: Record<CardRarity, number>): CardRarity {
  const entries = Object.entries(weights) as Array<[CardRarity, number]>;
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let r = Math.random() * total;
  for (const [rar, w] of entries) {
    if (w <= 0) continue;
    r -= w;
    if (r <= 0) return rar;
  }
  return 'ouro';
}

export function openUTPack(packId: string): UTCard[] {
  const pack = UT_PACKS.find((p) => p.id === packId) ?? UT_PACKS[0];
  const pulled: UTCard[] = [];

  for (let i = 0; i < pack.cardCount; i++) {
    const targetRarity = pickWeightedRarity(pack.weights);
    const isGuaranteedSlot = i === pack.cardCount - 1;
    // Respect low minOvr genuinely so Bronze/Silver starter packs actually yield weak cards!
    const minForCard = isGuaranteedSlot
      ? pack.minOvr
      : pack.minOvr <= 72
      ? 58
      : Math.max(70, pack.minOvr - 6);

    let pool = UT_CATALOG.filter((c) => c.rarity === targetRarity && c.ovr >= minForCard);
    if (pool.length === 0) {
      pool = UT_CATALOG.filter((c) => c.rarity === targetRarity);
    }
    if (pool.length === 0) {
      pool = UT_CATALOG.filter((c) => c.ovr >= pack.minOvr);
    }
    if (pool.length === 0) pool = UT_CATALOG;
    const tpl = pool[Math.floor(Math.random() * pool.length)];
    pulled.push(instantiateCard(tpl));
  }

  // Index 0 = headline card (best pull of the pack)
  pulled.sort((a, b) => b.ovr - a.ovr || RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity]);
  return pulled;
}

export function getCardMarketPrice(card: Pick<UTCard, 'ovr' | 'rarity'>): number {
  const baseByRarity: Record<CardRarity, number> = {
    bronze: 600,
    prata: 1400,
    ouro: 3500,
    especial: 16000,
    icone: 55000,
    toty: 78000,
  };
  const base = baseByRarity[card.rarity];
  const ovrMult = Math.max(0.7, Math.pow(1.16, card.ovr - 82));
  const raw = Math.round((base * ovrMult) / 100) * 100;
  return Math.max(500, raw);
}

export function getQuickSellValue(card: UTCard): number {
  return Math.max(250, Math.round(getCardMarketPrice(card) * 0.42 / 50) * 50);
}

export function getSaleChanceInfo(askingPrice: number, marketPrice: number): {
  chance: number;
  label: string;
  color: string;
} {
  const ratio = askingPrice / Math.max(500, marketPrice);
  if (ratio <= 0.88) return { chance: 0.96, label: 'Venda imediata', color: '#C8FF00' };
  if (ratio <= 1.02) return { chance: 0.78, label: 'Alta demanda', color: '#C8FF00' };
  if (ratio <= 1.18) return { chance: 0.52, label: 'Chance média', color: '#FACC15' };
  if (ratio <= 1.35) return { chance: 0.28, label: 'Acima do mercado', color: '#F59E0B' };
  return { chance: 0.1, label: 'Muito caro', color: '#F87171' };
}

export function createTransferListing(
  card: UTCard,
  askingPrice: number,
  durationMin = 30
): import('./types').UTListedCard {
  const now = Date.now();
  const marketPrice = getCardMarketPrice(card);
  const clampedPrice = Math.max(250, Math.round(askingPrice / 50) * 50);
  return {
    listingId: `lst_${now}_${Math.floor(Math.random() * 9999)}`,
    card,
    askingPrice: clampedPrice,
    marketPrice,
    listedAt: now,
    expiresAt: now + durationMin * 60 * 1000,
  };
}

export function evaluateTransferSales(
  list: import('./types').UTListedCard[],
  bonusRoll = 0
): {
  remaining: import('./types').UTListedCard[];
  sold: import('./types').UTSoldRecord[];
} {
  const remaining: import('./types').UTListedCard[] = [];
  const sold: import('./types').UTSoldRecord[] = [];
  const nowLabel = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  for (const item of list) {
    const info = getSaleChanceInfo(item.askingPrice, item.marketPrice);
    const roll = Math.random();
    if (roll < Math.min(0.99, info.chance + bonusRoll)) {
      sold.push({
        id: `sold_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
        cardName: item.card.name,
        ovr: item.card.ovr,
        rarity: item.card.rarity,
        soldPrice: item.askingPrice,
        soldAt: nowLabel,
        claimed: false,
      });
    } else {
      remaining.push(item);
    }
  }
  return { remaining, sold };
}

export function generateMarketListings(count = 12): UTMarketListing[] {
  const shuffled = [...UT_CATALOG].sort(() => Math.random() - 0.5);
  const picks: CardTemplate[] = [];

  // Always include 1-2 stars (Ícone/TOTY/Especial) so the market feels exciting!
  const stars = UT_CATALOG.filter((c) => c.rarity === 'icone' || c.rarity === 'toty' || c.rarity === 'especial').sort(() => Math.random() - 0.5);
  picks.push(...stars.slice(0, 3));

  for (const t of shuffled) {
    if (picks.length >= count) break;
    if (!picks.some((p) => p.playerId === t.playerId && p.rarity === t.rarity)) {
      picks.push(t);
    }
  }

  return picks.map((tpl, idx) => {
    const card = instantiateCard(tpl);
    const variance = 0.92 + Math.random() * 0.16;
    const price = Math.max(500, Math.round((getCardMarketPrice(card) * variance) / 100) * 100);
    return {
      listingId: `mkt_${Date.now()}_${idx}`,
      card,
      price,
    };
  });
}

export function posGroup(pos: PositionCode): 'GOL' | 'DEF' | 'MEI' | 'ATA' {
  if (pos === 'GOL') return 'GOL';
  if (pos === 'ZAG' || pos === 'LAT') return 'DEF';
  if (pos === 'VOL' || pos === 'MEI') return 'MEI';
  return 'ATA';
}

export function calculateUTTeamChemistry(lineup: UTCard[], formation: FormationId): number {
  const layout = FORMATION_LAYOUTS[formation];
  const leagueCounts: Record<string, number> = {};
  const clubCounts: Record<string, number> = {};

  for (const c of lineup) {
    if (!c) continue;
    leagueCounts[c.league] = (leagueCounts[c.league] ?? 0) + 1;
    clubCounts[c.clubId] = (clubCounts[c.clubId] ?? 0) + 1;
  }

  let total = 0;
  lineup.forEach((c, idx) => {
    if (!c) return;
    let pts = 0;
    const slotRole = layout[idx]?.role;
    if (c.rarity === 'icone') {
      pts = 3; // Icons always give max chemistry!
    } else {
      if (slotRole && posGroup(slotRole) === posGroup(c.position)) pts += 1;
      if ((leagueCounts[c.league] ?? 0) >= 3) pts += 1;
      if ((clubCounts[c.clubId] ?? 0) >= 2) pts += 1;
    }
    total += Math.min(3, pts);
  });

  return Math.min(33, total);
}

export function calculateUTTeamRatings(lineup: UTCard[]): { ovr: number; att: number; mid: number; def: number } {
  const valid = lineup.filter(Boolean);
  if (valid.length === 0) return { ovr: 70, att: 70, mid: 70, def: 70 };
  const avg = (arr: UTCard[]) =>
    arr.length ? Math.round(arr.reduce((s, c) => s + c.ovr, 0) / arr.length) : 78;

  return {
    ovr: avg(valid),
    att: avg(valid.filter((c) => c.position === 'ATA' || c.position === 'PON')),
    mid: avg(valid.filter((c) => c.position === 'MEI' || c.position === 'VOL')),
    def: avg(valid.filter((c) => c.position === 'ZAG' || c.position === 'LAT' || c.position === 'GOL')),
  };
}

export function createDefaultStadium(): UTStadiumState {
  return {
    name: 'Campinho Municipal',
    standsLevel: 1,
    turfLevel: 1,
    lightsLevel: 1,
    boardsLevel: 1,
    accentColor: '#C8FF00',
    seatColor: '#2563EB',
    pitchPattern: 'stripes',
  };
}

export const STADIUM_UPGRADE_COSTS = [0, 8000, 22000, 52000]; // Index = current level (1->2, 2->3, 3->4)

export const STADIUM_CAPACITY_BY_LEVEL = [0, 8000, 24000, 48000, 82000];

export function getStadiumCoinBonusPct(stadium?: UTStadiumState): number {
  const s = stadium ?? createDefaultStadium();
  const extraLevels = (s.standsLevel - 1) + (s.turfLevel - 1) + (s.lightsLevel - 1) + (s.boardsLevel - 1);
  return extraLevels * 5; // Up to +60% bonus coins!
}

export function getTeamTier(ovr: number): { label: string; color: string; nextOvr: number; minOvr: number } {
  if (ovr >= 93) return { label: 'Lendas', color: '#F5C542', minOvr: 93, nextOvr: 99 };
  if (ovr >= 88) return { label: 'Especial', color: '#C8FF00', minOvr: 88, nextOvr: 93 };
  if (ovr >= 82) return { label: 'Ouro', color: '#FACC15', minOvr: 82, nextOvr: 88 };
  if (ovr >= 75) return { label: 'Prata', color: '#CBD5E1', minOvr: 75, nextOvr: 82 };
  return { label: 'Bronze', color: '#D99B66', minOvr: 64, nextOvr: 75 };
}

export interface UTLeagueDef {
  id: UTLeagueId;
  shortLabel: string;
  country: string;
  accent: string;
  defaultKitClubId: string;
  featuredClubs: string;
  starterCoins: number;
}

export const UT_LEAGUES: UTLeagueDef[] = [
  {
    id: 'Brasileirão Série A',
    shortLabel: 'BRA',
    country: 'Brasil',
    accent: '#22C55E',
    defaultKitClubId: 'palestra',
    featuredClubs: 'Flamengo · Palmeiras',
    starterCoins: 15000,
  },
  {
    id: 'Premier League',
    shortLabel: 'EPL',
    country: 'Inglaterra',
    accent: '#A855F7',
    defaultKitClubId: 'mancity',
    featuredClubs: 'Manchester City · Liverpool · Arsenal',
    starterCoins: 15000,
  },
  {
    id: 'LaLiga',
    shortLabel: 'ESP',
    country: 'Espanha',
    accent: '#F59E0B',
    defaultKitClubId: 'madrid',
    featuredClubs: 'Real Madrid · FC Barcelona',
    starterCoins: 15000,
  },
  {
    id: 'Serie A',
    shortLabel: 'ITA',
    country: 'Itália',
    accent: '#38BDF8',
    defaultKitClubId: 'milano',
    featuredClubs: 'Inter Milan',
    starterCoins: 15000,
  },
  {
    id: 'Bundesliga',
    shortLabel: 'GER',
    country: 'Alemanha',
    accent: '#EF4444',
    defaultKitClubId: 'munique',
    featuredClubs: 'Bayern München',
    starterCoins: 15000,
  },
  {
    id: 'Ligue 1',
    shortLabel: 'FRA',
    country: 'França',
    accent: '#3B82F6',
    defaultKitClubId: 'paris',
    featuredClubs: 'Paris Saint-Germain',
    starterCoins: 15000,
  },
  {
    id: 'Seleções',
    shortLabel: 'SEL',
    country: 'Mundial',
    accent: '#FACC15',
    defaultKitClubId: 'brasil',
    featuredClubs: 'Brasil · Argentina',
    starterCoins: 15000,
  },
];

export interface UTWalletOffer {
  id: string;
  label: string;
  amountBRL: number;
  coins: number;
  bonusPackId: string;
  bonusPackLabel: string;
  accent: string;
}

export const WALLET_OFFERS: UTWalletOffer[] = [
  {
    id: 'dep_10',
    label: 'Recarga Inicial',
    amountBRL: 10,
    coins: 15000,
    bonusPackId: 'pack_bronze',
    bonusPackLabel: '1 Pacote Bronze grátis',
    accent: '#D99B66',
  },
  {
    id: 'dep_25',
    label: 'Recarga Prata',
    amountBRL: 25,
    coins: 45000,
    bonusPackId: 'pack_prata',
    bonusPackLabel: '1 Pacote Prata grátis',
    accent: '#CBD5E1',
  },
  {
    id: 'dep_50',
    label: 'Recarga Ouro',
    amountBRL: 50,
    coins: 110000,
    bonusPackId: 'pack_ouro',
    bonusPackLabel: '1 Pacote Ouro grátis',
    accent: '#FACC15',
  },
  {
    id: 'dep_100',
    label: 'Recarga Walkout',
    amountBRL: 100,
    coins: 260000,
    bonusPackId: 'pack_walkout',
    bonusPackLabel: '1 Pacote Walkout 85+ grátis',
    accent: '#C8FF00',
  },
  {
    id: 'dep_200',
    label: 'Recarga Lendas',
    amountBRL: 200,
    coins: 600000,
    bonusPackId: 'pack_icone',
    bonusPackLabel: '1 Pacote Lendas & TOTY grátis',
    accent: '#F5C542',
  },
];

export interface UTWalletMilestone {
  id: string;
  targetBRL: number;
  title: string;
  rewardCoins: number;
  rewardPackId: string;
  rewardLabel: string;
}

export const WALLET_MILESTONES: UTWalletMilestone[] = [
  {
    id: 'vip_25',
    targetBRL: 25,
    title: 'Prêmio Bronze/Prata',
    rewardCoins: 10000,
    rewardPackId: 'pack_prata',
    rewardLabel: '+10.000 moedas + Pacote Prata',
  },
  {
    id: 'vip_50',
    targetBRL: 50,
    title: 'Prêmio Ouro',
    rewardCoins: 20000,
    rewardPackId: 'pack_ouro',
    rewardLabel: '+20.000 moedas + Pacote Ouro',
  },
  {
    id: 'vip_100',
    targetBRL: 100,
    title: 'Prêmio Walkout 85+',
    rewardCoins: 40000,
    rewardPackId: 'pack_walkout',
    rewardLabel: '+40.000 moedas + Walkout 85+',
  },
  {
    id: 'vip_250',
    targetBRL: 250,
    title: 'Prêmio Lendas & TOTY',
    rewardCoins: 100000,
    rewardPackId: 'pack_icone',
    rewardLabel: '+100.000 moedas + Lendas & TOTY',
  },
];

export function pickLeagueStarterRewards(league: UTLeagueId): UTCard[] {
  // Always reward the user with Bronze, Prata AND 1 Ouro starter from the chosen league!
  const bronzePool = UT_CATALOG.filter((c) => c.rarity === 'bronze');
  const prataPool = UT_CATALOG.filter((c) => c.rarity === 'prata');
  const leagueOuroPool = UT_CATALOG.filter(
    (c) => c.league === league && (c.rarity === 'ouro' || (c.ovr >= 82 && c.ovr <= 87))
  );
  const fallbackOuro = UT_CATALOG.filter((c) => c.rarity === 'ouro' && c.ovr <= 87);

  const pickOne = (arr: CardTemplate[]) => arr[Math.floor(Math.random() * arr.length)] ?? UT_CATALOG[0];
  const bronze = instantiateCard(pickOne(bronzePool));
  const prata = instantiateCard(pickOne(prataPool));
  const ouro = instantiateCard(pickOne(leagueOuroPool.length ? leagueOuroPool : fallbackOuro));
  return [ouro, prata, bronze];
}

export interface CreateLeagueClubOptions {
  clubName: string;
  clubShort: string;
  league: UTLeagueId;
  kitClubId: string;
  crestStyle: CrestStyle;
  customKit: ClubKit;
  stadiumName: string;
}

export function createLeagueStarterUTState(opts?: CreateLeagueClubOptions): {
  state: UTState;
  welcomeCards: UTCard[];
} {
  const leagueInfo = UT_LEAGUES.find((l) => l.id === (opts?.league ?? 'Brasileirão Série A')) ?? UT_LEAGUES[0];
  const baseKitClub = getClubById(opts?.kitClubId ?? leagueInfo.defaultKitClubId);
  const leagueClubCards = CLUBS.filter((c) => c.league === leagueInfo.id);
  const themeClub = leagueClubCards[0] ?? baseKitClub;

  const starterIds = [
    'bz_gk',
    'bz_rb',
    'bz_cb1',
    'bz_cb2',
    'bz_lb',
    'bz_cm1',
    'bz_cdm',
    'bz_cm2',
    'bz_rw',
    'bz_st',
    'bz_lw',
  ];
  const benchIds = ['bz_sub1', 'bz_sub2', 'bz_sub3'];

  const findTpl = (id: string) =>
    STARTER_BRONZE_SILVER.find((c) => c.playerId === id) ?? STARTER_BRONZE_SILVER[0];

  const starters = starterIds.map((id) => {
    const c = instantiateCard(findTpl(id));
    c.league = leagueInfo.id;
    c.clubId = themeClub.id;
    c.clubName = themeClub.name;
    c.clubShort = themeClub.shortName;
    return c;
  });

  const bench = benchIds.map((id) => {
    const c = instantiateCard(findTpl(id));
    c.league = leagueInfo.id;
    c.clubId = themeClub.id;
    c.clubName = themeClub.name;
    c.clubShort = themeClub.shortName;
    return c;
  });

  // Balanced "Médio" start: humble Bronze/Silver squad + 3 weak unopened starter packs!
  const welcomeCards: UTCard[] = [];
  const starterUnopenedPacks: string[] = [
    'pack_bronze_inicial',
    'pack_bronze_inicial',
    'pack_prata_basico',
  ];

  const stadium = createDefaultStadium();
  if (opts?.stadiumName?.trim()) {
    stadium.name = opts.stadiumName.trim().slice(0, 28);
  }
  if (opts?.customKit?.primary) {
    stadium.accentColor = opts.customKit.primary === '#0B0E11' ? '#C8FF00' : opts.customKit.primary;
  }

  const state: UTState = {
    clubName: opts?.clubName?.trim() || 'Meu Clube FC',
    clubShort: (opts?.clubShort?.trim() || 'UT').toUpperCase().slice(0, 3),
    homeLeague: leagueInfo.id,
    crestStyle: opts?.crestStyle ?? 'shield',
    customKit: opts?.customKit ?? { ...baseKitClub.kit },
    setupComplete: Boolean(opts),
    // Realistic medium starting coins (grind from weak starter packs upward!)
    coins: 4500,
    investedBRL: 0,
    claimedMilestones: [],
    walletHistory: [],
    unopenedPacks: starterUnopenedPacks,
    formation: '4-3-3',
    clubCards: [...starters, ...bench],
    lineupUids: starters.map((c) => c.uid),
    market: generateMarketListings(12),
    packsOpened: 0,
    matchesPlayed: 0,
    wins: 0,
    goalsScored: 0,
    claimedObjectives: [],
    kitClubId: opts?.kitClubId ?? baseKitClub.id,
    stadium,
  };

  return { state, welcomeCards };
}

export function createStarterUTState(): UTState {
  return createLeagueStarterUTState().state;
}

export function buildUTClubForMatch(ut: UTState): Club {
  const baseKitClub = getClubById(ut.kitClubId);
  const lineupCards = ut.lineupUids
    .map((uid) => ut.clubCards.find((c) => c.uid === uid))
    .filter((c): c is UTCard => Boolean(c));

  const ratings = calculateUTTeamRatings(lineupCards);
  const players: PlayerDef[] = lineupCards.slice(0, 11).map((c) => ({
    id: c.uid,
    name: c.name,
    shortName: c.shortName,
    number: c.number,
    position: c.position,
    ovr: c.ovr,
    skin: c.skin,
    hair: c.hair,
    stats: { ...c.stats },
  }));

  return {
    id: 'ut_club',
    name: ut.clubName,
    shortName: (ut.clubShort || 'UT').toUpperCase().slice(0, 3),
    city: ut.homeLeague ?? 'Ultimate Team',
    league: ut.homeLeague ?? 'Squad Battles',
    ovr: ratings.ovr,
    att: ratings.att,
    mid: ratings.mid,
    def: ratings.def,
    defaultFormation: ut.formation,
    crestStyle: ut.crestStyle ?? 'diamond',
    kit: ut.customKit ? { ...ut.customKit } : baseKitClub.kit,
    players: players.length === 11 ? players : baseKitClub.players,
  };
}

export function calculateUTMatchCoins(
  winner: 'home' | 'away' | 'draw',
  homeScore: number,
  awayScore: number,
  difficulty: Difficulty,
  stadium?: UTStadiumState
): number {
  const mult: Record<Difficulty, number> = {
    Iniciante: 1.0,
    Profissional: 1.25,
    Internacional: 1.55,
    Lendário: 1.9,
  };
  let coins = 2200; // Base match reward
  if (winner === 'home') coins += 3200;
  else if (winner === 'draw') coins += 1400;
  coins += homeScore * 500;
  if (awayScore === 0) coins += 1000; // Clean sheet bonus
  const stadiumMult = 1 + getStadiumCoinBonusPct(stadium) / 100;
  return Math.round((coins * mult[difficulty] * stadiumMult) / 50) * 50;
}

export interface UTObjectiveDef {
  id: string;
  title: string;
  reward: number;
  check: (ut: UTState) => { current: number; target: number };
}

export const UT_OBJECTIVES: UTObjectiveDef[] = [
  {
    id: 'obj_pack_1',
    title: 'Abrir 1 pacote na loja',
    reward: 6000,
    check: (ut) => ({ current: Math.min(1, ut.packsOpened), target: 1 }),
  },
  {
    id: 'obj_win_1',
    title: 'Vencer 1 partida no Squad Battles',
    reward: 12000,
    check: (ut) => ({ current: Math.min(1, ut.wins), target: 1 }),
  },
  {
    id: 'obj_goals_5',
    title: 'Marcar 5 gols com o elenco UT',
    reward: 15000,
    check: (ut) => ({ current: Math.min(5, ut.goalsScored), target: 5 }),
  },
  {
    id: 'obj_ovr_86',
    title: 'Atingir 86 de OVR no elenco titular',
    reward: 25000,
    check: (ut) => {
      const lineup = ut.lineupUids
        .map((uid) => ut.clubCards.find((c) => c.uid === uid))
        .filter((c): c is UTCard => Boolean(c));
      return { current: Math.min(86, calculateUTTeamRatings(lineup).ovr), target: 86 };
    },
  },
  {
    id: 'obj_pack_5',
    title: 'Abrir 5 pacotes na loja',
    reward: 30000,
    check: (ut) => ({ current: Math.min(5, ut.packsOpened), target: 5 }),
  },
  {
    id: 'obj_win_3',
    title: 'Vencer 3 partidas no Squad Battles',
    reward: 22000,
    check: (ut) => ({ current: Math.min(3, ut.wins), target: 3 }),
  },
  {
    id: 'obj_win_10',
    title: 'Vencer 10 partidas e chegar à Elite',
    reward: 50000,
    check: (ut) => ({ current: Math.min(10, ut.wins), target: 10 }),
  },
];

// Card Evolution (Zero-to-Hero training: Bronze -> Prata -> Ouro -> Especial!)
export function getEvolutionCost(card: UTCard): number {
  if (card.ovr >= 99) return 0;
  if (card.ovr < 75) return 3000;
  if (card.ovr < 83) return 7500;
  if (card.ovr < 88) return 18000;
  if (card.ovr < 93) return 38000;
  return 65000;
}

export function evolveCard(card: UTCard): UTCard {
  const boost = card.ovr < 80 ? 3 : 2;
  const nextOvr = Math.min(99, card.ovr + boost);
  const bump = (v: number) => Math.min(99, v + boost);
  let nextRarity: CardRarity = card.rarity;
  if (card.rarity !== 'icone' && card.rarity !== 'toty') {
    nextRarity = nextOvr >= 90 ? 'especial' : nextOvr >= 83 ? 'ouro' : nextOvr >= 75 ? 'prata' : 'bronze';
  }
  return {
    ...card,
    ovr: nextOvr,
    rarity: nextRarity,
    stats: {
      vel: bump(card.stats.vel),
      fin: bump(card.stats.fin),
      pas: bump(card.stats.pas),
      dri: bump(card.stats.dri),
      def: bump(card.stats.def),
      fis: bump(card.stats.fis),
    },
  };
}

// One-click Best XI selector matching formation role groups
export function getBestLineupUids(cards: UTCard[], formation: FormationId): string[] {
  const layout = FORMATION_LAYOUTS[formation];
  const sorted = [...cards].sort((a, b) => b.ovr - a.ovr || RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity]);
  const used = new Set<string>();
  const lineup: string[] = new Array(11).fill('');

  // Pass 1: exact role match
  for (let i = 0; i < 11; i++) {
    const role = layout[i]?.role;
    const match = sorted.find((c) => !used.has(c.uid) && c.position === role);
    if (match) {
      lineup[i] = match.uid;
      used.add(match.uid);
    }
  }

  // Pass 2: position group match
  for (let i = 0; i < 11; i++) {
    if (lineup[i]) continue;
    const grp = posGroup(layout[i]?.role ?? 'MEI');
    const match = sorted.find((c) => !used.has(c.uid) && posGroup(c.position) === grp);
    if (match) {
      lineup[i] = match.uid;
      used.add(match.uid);
    }
  }

  // Pass 3: highest remaining OVR
  for (let i = 0; i < 11; i++) {
    if (lineup[i]) continue;
    const match = sorted.find((c) => !used.has(c.uid));
    if (match) {
      lineup[i] = match.uid;
      used.add(match.uid);
    }
  }

  return lineup;
}

// Instant SBC / Card Upgrade trade (3 spare cards -> 1 stronger reward card!)
export function openUpgradeReward(tier: 'bronze' | 'prata' | 'ouro'): UTCard {
  const pool =
    tier === 'bronze'
      ? UT_CATALOG.filter((c) => c.rarity === 'prata' || c.rarity === 'ouro')
      : tier === 'prata'
      ? UT_CATALOG.filter((c) => c.rarity === 'ouro' || (c.rarity === 'especial' && c.ovr <= 91))
      : UT_CATALOG.filter((c) => c.ovr >= 85 && (c.rarity === 'ouro' || c.rarity === 'especial' || c.rarity === 'icone' || c.rarity === 'toty'));

  const safePool = pool.length ? pool : UT_CATALOG;
  return instantiateCard(safePool[Math.floor(Math.random() * safePool.length)]);
}

// Quick Squad Battles match simulation
export interface SimulatedMatchOutcome {
  homeScore: number;
  awayScore: number;
  winner: 'home' | 'away' | 'draw';
  coinsEarned: number;
  scorers: string[];
}

export function simulateUTMatch(
  lineup: UTCard[],
  chemistry: number,
  oppClub: Club,
  difficulty: Difficulty,
  stadium?: UTStadiumState
): SimulatedMatchOutcome {
  const ratings = calculateUTTeamRatings(lineup);
  const diffPenalty =
    difficulty === 'Iniciante' ? -6 : difficulty === 'Profissional' ? -1 : difficulty === 'Internacional' ? 3 : 7;
  const chemBonus = (chemistry / 33) * 3.5;
  const edge = (ratings.ovr + chemBonus - (oppClub.ovr + diffPenalty)) * 0.14;

  const homeScore = Math.max(0, Math.min(7, Math.round(1.4 + edge + (Math.random() * 2.2 - 0.8))));
  const awayScore = Math.max(0, Math.min(6, Math.round(1.3 - edge + (Math.random() * 2.0 - 0.7))));
  const winner: 'home' | 'away' | 'draw' =
    homeScore > awayScore ? 'home' : awayScore > homeScore ? 'away' : 'draw';

  const coinsEarned = calculateUTMatchCoins(winner, homeScore, awayScore, difficulty, stadium);
  const attackers = lineup.filter((c) => c.position === 'ATA' || c.position === 'PON' || c.position === 'MEI');
  const pool = attackers.length ? attackers : lineup;
  const scorers: string[] = [];
  for (let i = 0; i < homeScore; i++) {
    const p = pool[Math.floor(Math.random() * pool.length)];
    if (p) scorers.push(p.shortName);
  }
  return { homeScore, awayScore, winner, coinsEarned, scorers };
}

// Division Ladder based on Squad Battles wins
export interface UTDivisionDef {
  id: string;
  label: string;
  winsRequired: number;
  color: string;
  rewardCoins: number;
  rewardPackId: string;
  rewardPackLabel: string;
}

export const UT_DIVISIONS: UTDivisionDef[] = [
  {
    id: 'div_5',
    label: 'Divisão 5 · Bronze',
    winsRequired: 1,
    color: '#D99B66',
    rewardCoins: 8000,
    rewardPackId: 'pack_bronze',
    rewardPackLabel: 'Pacote Bronze',
  },
  {
    id: 'div_4',
    label: 'Divisão 4 · Prata',
    winsRequired: 3,
    color: '#CBD5E1',
    rewardCoins: 15000,
    rewardPackId: 'pack_prata',
    rewardPackLabel: 'Pacote Prata',
  },
  {
    id: 'div_3',
    label: 'Divisão 3 · Ouro',
    winsRequired: 5,
    color: '#FACC15',
    rewardCoins: 28000,
    rewardPackId: 'pack_ouro',
    rewardPackLabel: 'Pacote Ouro',
  },
  {
    id: 'div_2',
    label: 'Divisão 2 · Especial',
    winsRequired: 8,
    color: '#C8FF00',
    rewardCoins: 45000,
    rewardPackId: 'pack_walkout',
    rewardPackLabel: 'Walkout 85+',
  },
  {
    id: 'div_1',
    label: 'Divisão 1 · Elite',
    winsRequired: 12,
    color: '#F5C542',
    rewardCoins: 85000,
    rewardPackId: 'pack_icone',
    rewardPackLabel: 'Lendas & TOTY',
  },
];

export function getCurrentDivision(wins: number): UTDivisionDef {
  let cur = UT_DIVISIONS[0];
  for (const d of UT_DIVISIONS) {
    if (wins >= d.winsRequired) cur = d;
  }
  return cur;
}

// =============================================================================
// ESTILOS DE ENTROSAMENTO (VANTAGENS UT / CONSUMÍVEIS)
// =============================================================================
export interface UTChemStyleDef {
  id: import('./types').UTChemStyleId;
  label: string;
  cost: number;
  summary: string;
  color: string;
  boost: Partial<Record<'vel' | 'fin' | 'pas' | 'dri' | 'def' | 'fis', number>>;
}

export const UT_CHEM_STYLES: UTChemStyleDef[] = [
  {
    id: 'cacador',
    label: 'Caçador',
    cost: 4500,
    summary: '+4 VEL · +4 FIN',
    color: '#FACC15',
    boost: { vel: 4, fin: 4 },
  },
  {
    id: 'sombra',
    label: 'Sombra',
    cost: 4500,
    summary: '+4 VEL · +4 DEF',
    color: '#60A5FA',
    boost: { vel: 4, def: 4 },
  },
  {
    id: 'maestro',
    label: 'Maestro',
    cost: 3500,
    summary: '+4 PAS · +4 DRI',
    color: '#C8FF00',
    boost: { pas: 4, dri: 4 },
  },
  {
    id: 'ancora',
    label: 'Âncora',
    cost: 3800,
    summary: '+3 VEL · +3 DEF · +3 FIS',
    color: '#A78BFA',
    boost: { vel: 3, def: 3, fis: 3 },
  },
  {
    id: 'falcao',
    label: 'Falcão',
    cost: 4000,
    summary: '+3 VEL · +3 FIN · +3 FIS',
    color: '#FB923C',
    boost: { vel: 3, fin: 3, fis: 3 },
  },
  {
    id: 'luva',
    label: 'Luva (GOL)',
    cost: 3000,
    summary: '+5 DEF · +5 FIS',
    color: '#E2E8F0',
    boost: { def: 5, fis: 5 },
  },
];

export function applyChemStyleToCard(
  card: UTCard,
  styleId: import('./types').UTChemStyleId
): UTCard {
  const def = UT_CHEM_STYLES.find((s) => s.id === styleId);
  if (!def) return card;
  const clampStat = (v: number) => Math.min(99, Math.max(40, v));
  const nextStats = {
    vel: clampStat(card.stats.vel + (def.boost.vel ?? 0)),
    fin: clampStat(card.stats.fin + (def.boost.fin ?? 0)),
    pas: clampStat(card.stats.pas + (def.boost.pas ?? 0)),
    dri: clampStat(card.stats.dri + (def.boost.dri ?? 0)),
    def: clampStat(card.stats.def + (def.boost.def ?? 0)),
    fis: clampStat(card.stats.fis + (def.boost.fis ?? 0)),
  };
  return {
    ...card,
    stats: nextStats,
    ovr: Math.min(99, card.ovr + 1),
    chemStyle: styleId,
  };
}

// =============================================================================
// DESAFIOS DE MONTAGEM DE ELENCO (DME / SBC)
// =============================================================================
export interface UTDMEDef {
  id: string;
  title: string;
  subtitle: string;
  accent: string;
  requiredCount: number;
  minOvr: number;
  requiredRarity?: CardRarity;
  repeatable: boolean;
  rewardType: 'pack' | 'player_pick' | 'icon';
  rewardPackId?: string;
  rewardCoins: number;
  rewardLabel: string;
  pickMinOvr?: number;
}

export const UT_DMES: UTDMEDef[] = [
  {
    id: 'dme_bronze_prata',
    title: 'Melhoria Bronze → Prata',
    subtitle: 'Envie 3 cartas Bronze reservas',
    accent: '#D99B66',
    requiredCount: 3,
    minOvr: 60,
    requiredRarity: 'bronze',
    repeatable: true,
    rewardType: 'pack',
    rewardPackId: 'pack_prata',
    rewardCoins: 1500,
    rewardLabel: 'Pacote Prata + 1.500 moedas',
  },
  {
    id: 'dme_prata_ouro',
    title: 'Melhoria Prata → Ouro',
    subtitle: 'Envie 3 cartas Prata reservas',
    accent: '#CBD5E1',
    requiredCount: 3,
    minOvr: 70,
    requiredRarity: 'prata',
    repeatable: true,
    rewardType: 'pack',
    rewardPackId: 'pack_ouro',
    rewardCoins: 3000,
    rewardLabel: 'Pacote Ouro + 3.000 moedas',
  },
  {
    id: 'dme_player_pick',
    title: 'Escolha de Jogador 83+',
    subtitle: 'Envie 4 cartas OVR 75+ reservas',
    accent: '#C8FF00',
    requiredCount: 4,
    minOvr: 75,
    repeatable: true,
    rewardType: 'player_pick',
    pickMinOvr: 83,
    rewardCoins: 2000,
    rewardLabel: 'Escolha 1 de 3 cartas 83+ (Walkout 3D)',
  },
  {
    id: 'dme_walkout_85',
    title: 'Desafio Walkout 85+',
    subtitle: 'Envie 4 cartas OVR 80+ reservas',
    accent: '#FACC15',
    requiredCount: 4,
    minOvr: 80,
    repeatable: true,
    rewardType: 'pack',
    rewardPackId: 'pack_walkout',
    rewardCoins: 5000,
    rewardLabel: 'Pacote Walkout 85+ + 5.000 moedas',
  },
  {
    id: 'dme_especial_toty',
    title: 'Desafio TOTY & Especiais',
    subtitle: 'Envie 5 cartas OVR 84+ reservas',
    accent: '#38BDF8',
    requiredCount: 5,
    minOvr: 84,
    repeatable: false,
    rewardType: 'player_pick',
    pickMinOvr: 90,
    rewardCoins: 12000,
    rewardLabel: 'Escolha 1 de 3 Especiais/TOTY 90+',
  },
  {
    id: 'dme_icone_lenda',
    title: 'Ícone Eterno Garantido',
    subtitle: 'Envie 6 cartas OVR 86+ reservas',
    accent: '#F5C542',
    requiredCount: 6,
    minOvr: 86,
    repeatable: false,
    rewardType: 'icon',
    rewardCoins: 25000,
    rewardLabel: 'ÍCONE 92–98 garantido + 25.000 moedas',
  },
];

export function isCardEligibleForDME(card: UTCard, dme: UTDMEDef): boolean {
  if (card.ovr < dme.minOvr) return false;
  if (dme.requiredRarity && card.rarity !== dme.requiredRarity) return false;
  return true;
}

export function autoPickCardsForDME(
  clubCards: UTCard[],
  lineupSet: Set<string>,
  dme: UTDMEDef
): string[] {
  const eligible = clubCards
    .filter((c) => !lineupSet.has(c.uid) && isCardEligibleForDME(c, dme))
    .sort((a, b) => a.ovr - b.ovr || RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity]);
  return eligible.slice(0, dme.requiredCount).map((c) => c.uid);
}

export function openPlayerPick(minOvr: number, count = 3): UTCard[] {
  const pool = UT_CATALOG.filter((c) => c.ovr >= minOvr);
  const src = pool.length >= count ? pool : UT_CATALOG;
  const picks: UTCard[] = [];
  const used = new Set<string>();
  let guard = 0;
  while (picks.length < count && guard < 80) {
    guard++;
    const tpl = src[Math.floor(Math.random() * src.length)];
    const key = `${tpl.playerId}_${tpl.rarity}`;
    if (used.has(key) && src.length >= count) continue;
    used.add(key);
    picks.push(instantiateCard(tpl));
  }
  return picks.sort((a, b) => b.ovr - a.ovr || RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity]);
}

export function openGuaranteedIconReward(): UTCard {
  const icons = UT_CATALOG.filter((c) => c.rarity === 'icone');
  const tpl = icons[Math.floor(Math.random() * icons.length)] ?? UT_CATALOG[0];
  return instantiateCard(tpl);
}

export function openGuaranteedSpecialOrTotyReward(minOvr = 90): UTCard {
  const pool = UT_CATALOG.filter(
    (c) => (c.rarity === 'toty' || c.rarity === 'especial') && c.ovr >= minOvr
  );
  const safe = pool.length ? pool : UT_CATALOG.filter((c) => c.ovr >= 88);
  const tpl = safe[Math.floor(Math.random() * safe.length)] ?? UT_CATALOG[0];
  return instantiateCard(tpl);
}

// =============================================================================
// CAMPANHAS ULTIMATE TEAM (TURNÊS TEMÁTICAS COM RECOMPENSAS & WALKOUT 3D)
// =============================================================================
export interface UTCampaignStage {
  id: string;
  title: string;
  subtitle: string;
  opponentClubId: string;
  difficulty: Difficulty;
  rewardCoins: number;
  weather?: import('./types').WeatherTime;
}

export interface UTCampaignDef {
  id: string;
  title: string;
  seasonTag: string;
  subtitle: string;
  accent: string;
  rewardType: 'pack' | 'player_pick' | 'toty' | 'icon';
  rewardPackId?: string;
  pickMinOvr?: number;
  rewardCoins: number;
  rewardLabel: string;
  stages: UTCampaignStage[];
}

export const UT_CAMPAIGNS: UTCampaignDef[] = [
  {
    id: 'camp_br',
    title: 'Samba & Garra',
    seasonTag: 'CAMPANHA BRASIL',
    subtitle: 'Domine os clássicos nacionais e encare a Seleção Brasileira para reforçar o elenco do zero.',
    accent: '#22C55E',
    rewardType: 'pack',
    rewardPackId: 'pack_ouro',
    rewardCoins: 25000,
    rewardLabel: 'Pacote Ouro + 25.000 moedas',
    stages: [
      {
        id: 'br_1',
        title: 'Maracanã Lotado',
        subtitle: 'Vença o Flamengo na estreia da turnê',
        opponentClubId: 'rubronegro',
        difficulty: 'Iniciante',
        rewardCoins: 4500,
        weather: 'Pôr do Sol',
      },
      {
        id: 'br_2',
        title: 'Dérbi do Verdão',
        subtitle: 'Supere o Palmeiras em jogo intenso',
        opponentClubId: 'palestra',
        difficulty: 'Profissional',
        rewardCoins: 7500,
        weather: 'Noite',
      },
      {
        id: 'br_3',
        title: 'Final Canarinho',
        subtitle: 'Derrote a Seleção Brasileira',
        opponentClubId: 'brasil',
        difficulty: 'Internacional',
        rewardCoins: 12000,
        weather: 'Noite',
      },
    ],
  },
  {
    id: 'camp_pl',
    title: 'Gigantes da Inglaterra',
    seasonTag: 'PREMIER LEAGUE',
    subtitle: 'Ritmo acelerado e intensidade máxima contra o Big Three inglês.',
    accent: '#38BDF8',
    rewardType: 'player_pick',
    pickMinOvr: 86,
    rewardCoins: 35000,
    rewardLabel: 'Escolha 1 de 3 (86+) + 35.000 moedas',
    stages: [
      {
        id: 'pl_1',
        title: 'Noite em Londres',
        subtitle: 'Bata o Arsenal com posse e pressão',
        opponentClubId: 'londres',
        difficulty: 'Profissional',
        rewardCoins: 6500,
        weather: 'Chuva',
      },
      {
        id: 'pl_2',
        title: 'Pressão em Anfield',
        subtitle: 'Vença o ataque mortal do Liverpool',
        opponentClubId: 'merseyside',
        difficulty: 'Internacional',
        rewardCoins: 10000,
        weather: 'Noite',
      },
      {
        id: 'pl_3',
        title: 'Trono de Manchester',
        subtitle: 'Derrube o Manchester City',
        opponentClubId: 'mancity',
        difficulty: 'Lendário',
        rewardCoins: 15000,
        weather: 'Noite',
      },
    ],
  },
  {
    id: 'camp_ucl',
    title: 'Noites de Champions',
    seasonTag: 'LIGA EUROPEIA',
    subtitle: 'Enfrente quatro potências da Europa em busca de um Walkout 85+ garantido.',
    accent: '#C8FF00',
    rewardType: 'pack',
    rewardPackId: 'pack_walkout',
    rewardCoins: 40000,
    rewardLabel: 'Pacote Walkout 85+ + 40.000 moedas',
    stages: [
      {
        id: 'ucl_1',
        title: 'Oitavas em Londres',
        subtitle: 'Classifique-se contra o Arsenal',
        opponentClubId: 'londres',
        difficulty: 'Profissional',
        rewardCoins: 7000,
        weather: 'Noite',
      },
      {
        id: 'ucl_2',
        title: 'Quartas em Milão',
        subtitle: 'Quebre a defesa da Inter Milan',
        opponentClubId: 'milano',
        difficulty: 'Internacional',
        rewardCoins: 10000,
        weather: 'Chuva',
      },
      {
        id: 'ucl_3',
        title: 'Semifinal Catalã',
        subtitle: 'Superação contra o FC Barcelona',
        opponentClubId: 'catalunha',
        difficulty: 'Internacional',
        rewardCoins: 12000,
        weather: 'Noite',
      },
      {
        id: 'ucl_4',
        title: 'Grande Final Europeia',
        subtitle: 'Vença o Real Madrid pelo título',
        opponentClubId: 'madrid',
        difficulty: 'Lendário',
        rewardCoins: 18000,
        weather: 'Noite',
      },
    ],
  },
  {
    id: 'camp_wc',
    title: 'Rota do Mundial',
    seasonTag: 'EVENTO TOTY',
    subtitle: 'O maior clássico sul-americano seguido de uma decisão contra o esquadrão mundial.',
    accent: '#F5C542',
    rewardType: 'toty',
    rewardCoins: 55000,
    rewardLabel: 'Especial / TOTY 90+ garantido + 55.000',
    stages: [
      {
        id: 'wc_1',
        title: 'Clássico das Américas',
        subtitle: 'Vença a Argentina em duelo tenso',
        opponentClubId: 'argentina',
        difficulty: 'Internacional',
        rewardCoins: 12000,
        weather: 'Pôr do Sol',
      },
      {
        id: 'wc_2',
        title: 'Semi do Hexa',
        subtitle: 'Enfrente o talento do Brasil',
        opponentClubId: 'brasil',
        difficulty: 'Lendário',
        rewardCoins: 16000,
        weather: 'Noite',
      },
      {
        id: 'wc_3',
        title: 'Final do Mundo',
        subtitle: 'Supere a seleção de estrelas de Madrid',
        opponentClubId: 'madrid',
        difficulty: 'Lendário',
        rewardCoins: 22000,
        weather: 'Noite',
      },
    ],
  },
  {
    id: 'camp_icon',
    title: 'Turnê dos Ícones Eternos',
    seasonTag: 'DESAFIO SUPREMO',
    subtitle: 'Quatro batalhas de elite. Conquiste todas para liberar um Ícone 92–98 garantido em 3D.',
    accent: '#EFECE1',
    rewardType: 'icon',
    rewardCoins: 80000,
    rewardLabel: 'ÍCONE 92–98 garantido + 80.000 moedas',
    stages: [
      {
        id: 'ic_1',
        title: 'Muralha Bávara',
        subtitle: 'Vença o Bayern München',
        opponentClubId: 'munique',
        difficulty: 'Internacional',
        rewardCoins: 14000,
        weather: 'Dia',
      },
      {
        id: 'ic_2',
        title: 'Brilho em Paris',
        subtitle: 'Segure o ataque do PSG',
        opponentClubId: 'paris',
        difficulty: 'Internacional',
        rewardCoins: 16000,
        weather: 'Noite',
      },
      {
        id: 'ic_3',
        title: 'Máquina Celeste',
        subtitle: 'Bata o Manchester City',
        opponentClubId: 'mancity',
        difficulty: 'Lendário',
        rewardCoins: 20000,
        weather: 'Chuva',
      },
      {
        id: 'ic_4',
        title: 'Coroação das Lendas',
        subtitle: 'Derrote o Real Madrid e receba seu Ícone',
        opponentClubId: 'madrid',
        difficulty: 'Lendário',
        rewardCoins: 30000,
        weather: 'Noite',
      },
    ],
  },
];

export function isCampaignStageUnlocked(
  campaign: UTCampaignDef,
  stageIndex: number,
  completedIds: string[]
): boolean {
  if (stageIndex === 0) return true;
  const prevStage = campaign.stages[stageIndex - 1];
  return prevStage ? completedIds.includes(prevStage.id) : true;
}

// =============================================================================
// SELEÇÃO AUTOMÁTICA COMPLETA (MÉDIO / EQUILIBRADO / VENDAS / DMES)
// =============================================================================

/**
 * Balanced "Médio" squad builder: prioritizes natural position match first,
 * keeps a realistic competitive spread without wasting every stamina star,
 * and fills missing slots cleanly.
 */
export function getBalancedMediumLineupUids(
  cards: UTCard[],
  formation: FormationId
): string[] {
  const layout = FORMATION_LAYOUTS[formation];
  // Sort by closeness to balanced medium range (74-84 first, then higher, then lower)
  const sorted = [...cards].sort((a, b) => {
    const scoreA = a.ovr >= 74 && a.ovr <= 84 ? 100 - Math.abs(79 - a.ovr) : a.ovr > 84 ? 92 - (a.ovr - 84) : a.ovr;
    const scoreB = b.ovr >= 74 && b.ovr <= 84 ? 100 - Math.abs(79 - b.ovr) : b.ovr > 84 ? 92 - (b.ovr - 84) : b.ovr;
    return scoreB - scoreA;
  });
  const used = new Set<string>();
  const lineup: string[] = new Array(11).fill('');

  for (let i = 0; i < 11; i++) {
    const role = layout[i]?.role;
    const match = sorted.find((c) => !used.has(c.uid) && c.position === role);
    if (match) {
      lineup[i] = match.uid;
      used.add(match.uid);
    }
  }
  for (let i = 0; i < 11; i++) {
    if (lineup[i]) continue;
    const grp = posGroup(layout[i]?.role ?? 'MEI');
    const match = sorted.find((c) => !used.has(c.uid) && posGroup(c.position) === grp);
    if (match) {
      lineup[i] = match.uid;
      used.add(match.uid);
    }
  }
  for (let i = 0; i < 11; i++) {
    if (lineup[i]) continue;
    const match = sorted.find((c) => !used.has(c.uid));
    if (match) {
      lineup[i] = match.uid;
      used.add(match.uid);
    }
  }
  return lineup;
}

/**
 * Finds the best DME that can currently be auto-completed with spare cards.
 */
export function findNextAutoCompletableDME(
  ut: UTState,
  lineupSet: Set<string>
): { dme: UTDMEDef; uids: string[] } | null {
  const completed = new Set(ut.completedDMEs ?? []);
  for (const dme of UT_DMES) {
    if (!dme.repeatable && completed.has(dme.id)) continue;
    const uids = autoPickCardsForDME(ut.clubCards, lineupSet, dme);
    if (uids.length === dme.requiredCount) {
      return { dme, uids };
    }
  }
  return null;
}

/**
 * Returns spare low-OVR cards (not in starting XI) ready for auto-listing or quick-sell.
 */
export function getWeakSpareCards(
  clubCards: UTCard[],
  lineupSet: Set<string>,
  maxOvr = 74,
  limit = 10
): UTCard[] {
  return clubCards
    .filter((c) => !lineupSet.has(c.uid) && c.ovr <= maxOvr && (c.rarity === 'bronze' || c.rarity === 'prata'))
    .sort((a, b) => a.ovr - b.ovr)
    .slice(0, limit);
}



