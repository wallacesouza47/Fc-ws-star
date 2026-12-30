export type FormationId = '4-3-3' | '4-4-2' | '4-2-3-1' | '3-5-2' | '5-3-2';

export type Difficulty = 'Iniciante' | 'Profissional' | 'Internacional' | 'Lendário';

export type WeatherTime = 'Noite' | 'Pôr do Sol' | 'Dia' | 'Chuva';

export type PositionCode = 'GOL' | 'ZAG' | 'LAT' | 'VOL' | 'MEI' | 'PON' | 'ATA';

export type Mentality = 'DEF' | 'BAL' | 'OFE';

export type CardRarity = 'bronze' | 'prata' | 'ouro' | 'especial' | 'icone' | 'toty';

export type ScreenMode =
  | 'TITLE'
  | 'UT'
  | 'TEAM_SELECT'
  | 'SQUAD'
  | 'COPA'
  | 'HISTORY'
  | 'PLAYING';

export type MatchPhase =
  | 'KICKOFF'
  | 'PLAYING'
  | 'GOAL'
  | 'SET_PIECE'
  | 'PENALTY'
  | 'HALFTIME'
  | 'FULLTIME'
  | 'SHOOTOUT'
  | 'PAUSED';

export type CrestStyle = 'shield' | 'circle' | 'diamond' | 'chevron';

export interface PlayerStats {
  vel: number; // Pace / Velocidade
  fin: number; // Shooting / Finalização
  pas: number; // Passing / Passe
  dri: number; // Dribbling / Drible
  def: number; // Defense / Defesa
  fis: number; // Physical / Físico
}

export interface PlayerDef {
  id: string;
  name: string;
  shortName: string;
  number: number;
  position: PositionCode;
  ovr: number;
  skin: string;
  hair: string;
  stats: PlayerStats;
}

export interface ClubKit {
  primary: string;
  secondary: string;
  trim: string;
  shorts: string;
  socks: string;
  text: string;
  gk: string;
  pattern: 'solid' | 'stripes' | 'sash' | 'halves' | 'hoops';
}

export interface Club {
  id: string;
  name: string;
  shortName: string; // 3-letter broadcast code e.g. MAD
  city: string;
  league: string;
  ovr: number;
  att: number;
  mid: number;
  def: number;
  defaultFormation: FormationId;
  crestStyle: CrestStyle;
  kit: ClubKit;
  players: PlayerDef[]; // 11 starters: index 0 is GK
}

export interface MatchSettings {
  difficulty: Difficulty;
  halfDurationSec: number; // Real seconds per half (e.g. 60, 90, 120, 180)
  weather: WeatherTime;
  homeClubId: string;
  awayClubId: string;
  homeFormation: FormationId;
  awayFormation: FormationId;
  muted: boolean;
  isCopaMatch: boolean;
  isUTMatch?: boolean;
  showRadar: boolean;
  showControls: boolean;
}

export interface MatchStats {
  homeGoals: number;
  awayGoals: number;
  homeShots: number;
  awayShots: number;
  homeOnTarget: number;
  awayOnTarget: number;
  homePasses: number;
  awayPasses: number;
  homePassesCompleted: number;
  awayPassesCompleted: number;
  homeTackles: number;
  awayTackles: number;
  homeCorners: number;
  awayCorners: number;
  homeFouls: number;
  awayFouls: number;
  homePossessionFrames: number;
  awayPossessionFrames: number;
  homeXG: number;
  awayXG: number;
}

export interface GoalLog {
  minute: number;
  team: 'home' | 'away';
  scorer: string;
  number: number;
  isPenalty?: boolean;
}

export interface MatchResultSummary {
  id: string;
  date: string;
  mode: 'Amistoso' | 'Copa' | 'UT';
  difficulty: Difficulty;
  weather: WeatherTime;
  homeClubId: string;
  awayClubId: string;
  homeScore: number;
  awayScore: number;
  homePenalties?: number;
  awayPenalties?: number;
  stats: MatchStats;
  goals: GoalLog[];
  winner: 'home' | 'away' | 'draw';
  coinsEarned?: number;
}

export interface BroadcastHUDState {
  phase: MatchPhase;
  half: 1 | 2;
  minute: number;
  stoppageMinutes: number;
  displayClock: string;
  homeScore: number;
  awayScore: number;
  homePens: number;
  awayPens: number;
  penRound: number;
  penTurn: 'home' | 'away';
  stats: MatchStats;
  goals: GoalLog[];
  bannerText: string | null;
  bannerSub: string | null;
  bannerTeam: 'home' | 'away' | null;
  toastText: string | null;
  mentality: Mentality;
  activePlayerName: string;
  activePlayerNumber: number;
  activePlayerStamina: number;
  hasBall: boolean;
  setPieceLabel: string | null;
}

export interface CopaFixture {
  id: string;
  round: 'QF' | 'SF' | 'FINAL';
  homeId: string | null;
  awayId: string | null;
  homeScore: number | null;
  awayScore: number | null;
  homePens?: number;
  awayPens?: number;
  winnerId: string | null;
}

export interface CopaState {
  active: boolean;
  userClubId: string;
  difficulty: Difficulty;
  fixtures: CopaFixture[];
  championId: string | null;
  roundIndex: number; // 0 = QF, 1 = SF, 2 = FINAL, 3 = DONE
}

export type UTChemStyleId =
  | 'basico'
  | 'cacador'
  | 'sombra'
  | 'maestro'
  | 'ancora'
  | 'falcao'
  | 'luva';

export interface UTCard {
  uid: string;
  playerId: string;
  name: string;
  shortName: string;
  number: number;
  position: PositionCode;
  ovr: number;
  rarity: CardRarity;
  clubId: string;
  clubName: string;
  clubShort: string;
  league: string;
  skin: string;
  hair: string;
  stats: PlayerStats;
  chemStyle?: UTChemStyleId;
}

export interface UTPackDef {
  id: string;
  name: string;
  subtitle: string;
  price: number;
  cardCount: number;
  minOvr: number;
  accent: string;
  oddsLabel: string;
  weights: Record<CardRarity, number>;
}

export interface UTMarketListing {
  listingId: string;
  card: UTCard;
  price: number;
}

export type PitchPattern = 'stripes' | 'checkers' | 'classic';

export interface UTStadiumState {
  name: string;
  standsLevel: number; // 1..4
  turfLevel: number; // 1..4
  lightsLevel: number; // 1..4
  boardsLevel: number; // 1..4
  accentColor: string;
  seatColor: string;
  pitchPattern: PitchPattern;
}

export type UTLeagueId =
  | 'Brasileirão Série A'
  | 'Premier League'
  | 'LaLiga'
  | 'Serie A'
  | 'Bundesliga'
  | 'Ligue 1'
  | 'Seleções';

export interface UTWalletTx {
  id: string;
  date: string;
  label: string;
  amountBRL: number;
  coinsAdded: number;
  prizeLabel: string;
}

export interface UTListedCard {
  listingId: string;
  card: UTCard;
  askingPrice: number;
  marketPrice: number;
  listedAt: number;
  expiresAt: number;
}

export interface UTSoldRecord {
  id: string;
  cardName: string;
  ovr: number;
  rarity: CardRarity;
  soldPrice: number;
  soldAt: string;
  claimed: boolean;
}

export interface UTState {
  clubName: string;
  clubShort?: string;
  homeLeague?: UTLeagueId;
  crestStyle?: CrestStyle;
  customKit?: ClubKit;
  setupComplete?: boolean;
  coins: number;
  investedBRL?: number;
  claimedMilestones?: string[];
  claimedDivisions?: string[];
  lastFreeChestAt?: number;
  walletHistory?: UTWalletTx[];
  transferList?: UTListedCard[];
  soldHistory?: UTSoldRecord[];
  completedDMEs?: string[];
  campaignProgress?: Record<string, string[]>;
  claimedCampaigns?: string[];
  unopenedPacks?: string[];
  formation: FormationId;
  clubCards: UTCard[];
  lineupUids: string[]; // 11 UIDs matching formation slots (0 = GK)
  market: UTMarketListing[];
  packsOpened: number;
  matchesPlayed: number;
  wins: number;
  goalsScored: number;
  claimedObjectives: string[];
  kitClubId: string;
  stadium?: UTStadiumState;
}

export interface CampaignMatchMeta {
  campaignId: string;
  campaignTitle: string;
  stageId: string;
  stageTitle: string;
  rewardCoins: number;
}

export interface CareerStorage {
  settings: MatchSettings;
  history: MatchResultSummary[];
  copa: CopaState | null;
  trophies: number;
  ut?: UTState;
}
