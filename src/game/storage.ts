import { CareerStorage, CopaFixture, CopaState, Difficulty, MatchResultSummary, MatchSettings } from './types';
import { CLUBS } from './data';
import { createStarterUTState } from './ut';

const STORAGE_KEY = 'fc27_career_v1';

export const DEFAULT_SETTINGS: MatchSettings = {
  difficulty: 'Profissional',
  halfDurationSec: 90,
  weather: 'Noite',
  homeClubId: 'brasil',
  awayClubId: 'madrid',
  homeFormation: '4-3-3',
  awayFormation: '4-3-3',
  muted: false,
  isCopaMatch: false,
  showRadar: true,
  showControls: true,
};

export function loadCareer(): CareerStorage {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        settings: DEFAULT_SETTINGS,
        history: [],
        copa: null,
        trophies: 0,
        ut: createStarterUTState(),
      };
    }
    const parsed = JSON.parse(raw) as Partial<CareerStorage>;
    return {
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 30) : [],
      copa: parsed.copa ?? null,
      trophies: typeof parsed.trophies === 'number' ? parsed.trophies : 0,
      ut: parsed.ut && Array.isArray(parsed.ut.clubCards) && parsed.ut.clubCards.length >= 11
        ? parsed.ut
        : createStarterUTState(),
    };
  } catch {
    return {
      settings: DEFAULT_SETTINGS,
      history: [],
      copa: null,
      trophies: 0,
      ut: createStarterUTState(),
    };
  }
}

export function saveCareer(data: CareerStorage): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export function appendMatchHistory(
  current: CareerStorage,
  summary: MatchResultSummary
): CareerStorage {
  const next: CareerStorage = {
    ...current,
    history: [summary, ...current.history].slice(0, 30),
  };
  saveCareer(next);
  return next;
}

export function createCopaTournament(userClubId: string, difficulty: Difficulty): CopaState {
  const others = CLUBS.filter((c) => c.id !== userClubId)
    .map((c) => c.id)
    .sort(() => Math.random() - 0.5)
    .slice(0, 7);

  const fixtures: CopaFixture[] = [
    { id: 'qf1', round: 'QF', homeId: userClubId, awayId: others[0], homeScore: null, awayScore: null, winnerId: null },
    { id: 'qf2', round: 'QF', homeId: others[1], awayId: others[2], homeScore: null, awayScore: null, winnerId: null },
    { id: 'qf3', round: 'QF', homeId: others[3], awayId: others[4], homeScore: null, awayScore: null, winnerId: null },
    { id: 'qf4', round: 'QF', homeId: others[5], awayId: others[6], homeScore: null, awayScore: null, winnerId: null },
    { id: 'sf1', round: 'SF', homeId: null, awayId: null, homeScore: null, awayScore: null, winnerId: null },
    { id: 'sf2', round: 'SF', homeId: null, awayId: null, homeScore: null, awayScore: null, winnerId: null },
    { id: 'fin', round: 'FINAL', homeId: null, awayId: null, homeScore: null, awayScore: null, winnerId: null },
  ];

  return {
    active: true,
    userClubId,
    difficulty,
    fixtures,
    championId: null,
    roundIndex: 0,
  };
}

function simulateAiFixture(fixture: CopaFixture): CopaFixture {
  if (!fixture.homeId || !fixture.awayId || fixture.winnerId) return fixture;
  const homeClub = CLUBS.find((c) => c.id === fixture.homeId);
  const awayClub = CLUBS.find((c) => c.id === fixture.awayId);
  const hDiff = ((homeClub?.ovr ?? 85) - (awayClub?.ovr ?? 85)) * 0.08;
  const homeScore = Math.max(0, Math.floor(Math.random() * 3.4 + hDiff));
  const awayScore = Math.max(0, Math.floor(Math.random() * 3.1 - hDiff));
  let homePens: number | undefined;
  let awayPens: number | undefined;
  let winnerId = homeScore > awayScore ? fixture.homeId : fixture.awayId;
  if (homeScore === awayScore) {
    homePens = 3 + Math.floor(Math.random() * 3);
    awayPens = 3 + Math.floor(Math.random() * 3);
    if (homePens === awayPens) homePens += 1;
    winnerId = homePens > awayPens ? fixture.homeId : fixture.awayId;
  }
  return {
    ...fixture,
    homeScore,
    awayScore,
    homePens,
    awayPens,
    winnerId,
  };
}

export function advanceCopaWithResult(
  copa: CopaState,
  userHomeScore: number,
  userAwayScore: number,
  userHomePens?: number,
  userAwayPens?: number
): { copa: CopaState; wonTrophy: boolean } {
  const fixtures = copa.fixtures.map((f) => ({ ...f }));
  const roundOrder: Array<'QF' | 'SF' | 'FINAL'> = ['QF', 'SF', 'FINAL'];
  const currentRound = roundOrder[copa.roundIndex];
  if (!currentRound) return { copa, wonTrophy: false };

  let wonTrophy = false;
  let nextChampion = copa.championId;
  let active = copa.active;

  for (let i = 0; i < fixtures.length; i++) {
    const f = fixtures[i];
    if (f.round !== currentRound || f.winnerId) continue;

    if (f.homeId === copa.userClubId || f.awayId === copa.userClubId) {
      const userIsHome = f.homeId === copa.userClubId;
      const hs = userIsHome ? userHomeScore : userAwayScore;
      const as = userIsHome ? userAwayScore : userHomeScore;
      const hp = userIsHome ? userHomePens : userAwayPens;
      const ap = userIsHome ? userAwayPens : userHomePens;
      let winnerId = hs > as ? f.homeId : f.awayId;
      if (hs === as) {
        winnerId = (hp ?? 0) >= (ap ?? 0) ? f.homeId : f.awayId;
      }
      fixtures[i] = {
        ...f,
        homeScore: hs,
        awayScore: as,
        homePens: hp,
        awayPens: ap,
        winnerId,
      };
      if (winnerId !== copa.userClubId) {
        active = false;
      }
    } else {
      fixtures[i] = simulateAiFixture(f);
    }
  }

  // Fill next round slots
  if (currentRound === 'QF') {
    fixtures[4].homeId = fixtures[0].winnerId;
    fixtures[4].awayId = fixtures[1].winnerId;
    fixtures[5].homeId = fixtures[2].winnerId;
    fixtures[5].awayId = fixtures[3].winnerId;
  } else if (currentRound === 'SF') {
    fixtures[6].homeId = fixtures[4].winnerId;
    fixtures[6].awayId = fixtures[5].winnerId;
  } else if (currentRound === 'FINAL') {
    nextChampion = fixtures[6].winnerId;
    active = false;
    if (nextChampion === copa.userClubId) {
      wonTrophy = true;
    }
  }

  return {
    copa: {
      ...copa,
      fixtures,
      active,
      championId: nextChampion,
      roundIndex: copa.roundIndex + 1,
    },
    wonTrophy,
  };
}
