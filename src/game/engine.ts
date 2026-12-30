import { stadiumAudio } from './audio';
import { FORMATION_LAYOUTS, getClubById } from './data';
import {
  BroadcastHUDState,
  Club,
  Difficulty,
  GoalLog,
  MatchPhase,
  MatchResultSummary,
  MatchSettings,
  MatchStats,
  Mentality,
  PlayerDef,
  UTStadiumState,
} from './types';

export const PITCH_W = 1400;
export const PITCH_H = 880;
export const GOAL_H = 192;
export const GOAL_Y1 = (PITCH_H - GOAL_H) / 2;
export const GOAL_Y2 = (PITCH_H + GOAL_H) / 2;
export const GOAL_DEPTH = 48;
export const GOAL_HEIGHT_Z = 56;
export const PLAYER_RADIUS = 14;
export const BALL_RADIUS = 7.5;

interface FieldPlayer {
  id: string;
  team: 'home' | 'away';
  index: number;
  def: PlayerDef;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  stamina: number;
  stride: number;
  tackleTimer: number;
  stunTimer: number;
  kickAnim: number;
  diveTimer: number;
  diveDirY: number;
  skillTimer: number;
  isGK: boolean;
  role: PlayerDef['position'];
  baseX: number;
  baseY: number;
  cardYellow: boolean;
}

interface BallState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  rollAngle: number;
  owner: FieldPlayer | null;
  lastTouchTeam: 'home' | 'away';
  lastTouchPlayer: FieldPlayer | null;
  isShot: boolean;
  shotTeam: 'home' | 'away' | null;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface TrailPoint {
  x: number;
  y: number;
  z: number;
  alpha: number;
  color: string;
}

interface CrowdDot {
  x: number;
  y: number;
  color: string;
  phase: number;
  size: number;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
}

interface VirtualInput {
  mx: number;
  my: number;
  sprint: boolean;
  pass: boolean;
  shoot: boolean;
  through: boolean;
  lob: boolean;
  skill: boolean;
  switchPlayer: boolean;
}

const DIFF_CONFIG: Record<
  Difficulty,
  { aiSpeed: number; aiReaction: number; aiPassAcc: number; aiShotAcc: number; gkReact: number; aggro: number }
> = {
  Iniciante: { aiSpeed: 0.82, aiReaction: 0.55, aiPassAcc: 0.72, aiShotAcc: 0.62, gkReact: 0.62, aggro: 0.45 },
  Profissional: { aiSpeed: 0.94, aiReaction: 0.78, aiPassAcc: 0.85, aiShotAcc: 0.78, gkReact: 0.78, aggro: 0.68 },
  Internacional: { aiSpeed: 1.01, aiReaction: 0.9, aiPassAcc: 0.92, aiShotAcc: 0.86, gkReact: 0.88, aggro: 0.82 },
  Lendário: { aiSpeed: 1.07, aiReaction: 0.98, aiPassAcc: 0.96, aiShotAcc: 0.93, gkReact: 0.95, aggro: 0.94 },
};

function createEmptyStats(): MatchStats {
  return {
    homeGoals: 0,
    awayGoals: 0,
    homeShots: 0,
    awayShots: 0,
    homeOnTarget: 0,
    awayOnTarget: 0,
    homePasses: 0,
    awayPasses: 0,
    homePassesCompleted: 0,
    awayPassesCompleted: 0,
    homeTackles: 0,
    awayTackles: 0,
    homeCorners: 0,
    awayCorners: 0,
    homeFouls: 0,
    awayFouls: 0,
    homePossessionFrames: 0,
    awayPossessionFrames: 0,
    homeXG: 0,
    awayXG: 0,
  };
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function dist(x1: number, y1: number, x2: number, y2: number): number {
  return Math.hypot(x2 - x1, y2 - y1);
}

function normalize(x: number, y: number): { x: number; y: number; mag: number } {
  const m = Math.hypot(x, y);
  if (m < 0.0001) return { x: 0, y: 0, mag: 0 };
  return { x: x / m, y: y / m, mag: m };
}

export class FC27Engine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private settings: MatchSettings;
  private homeClub: Club;
  private awayClub: Club;
  private customStadium?: UTStadiumState;
  private onHUDUpdate: (hud: BroadcastHUDState) => void;
  private onMatchFinish: (summary: MatchResultSummary) => void;

  private rafId: number | null = null;
  private lastTime = 0;
  private hudThrottle = 0;

  private phase: MatchPhase = 'KICKOFF';
  private half: 1 | 2 = 1;
  private matchClockSec = 0;
  private stoppageMinutes = 2;
  private phaseTimer = 0;
  private worldTime = 0;
  private resumePhase: MatchPhase = 'PLAYING';

  private players: FieldPlayer[] = [];
  private ball: BallState;
  private controlledPlayer: FieldPlayer | null = null;
  private nextSwitchPlayer: FieldPlayer | null = null;
  private mentality: Mentality = 'BAL';

  private homeScore = 0;
  private awayScore = 0;
  private stats: MatchStats = createEmptyStats();
  private goals: GoalLog[] = [];

  // Set piece / Kickoff / Penalty state
  private kickoffTeam: 'home' | 'away' = 'home';
  private setPieceTeam: 'home' | 'away' = 'home';
  private setPieceType: 'CORNER' | 'THROW' | 'GOAL_KICK' | 'FREE_KICK' | 'PENALTY' | null = null;
  private setPiecePos = { x: PITCH_W / 2, y: PITCH_H / 2 };
  private setPieceTaker: FieldPlayer | null = null;

  // Penalty shootout state
  private isShootout = false;
  private homePens = 0;
  private awayPens = 0;
  private penRound = 1;
  private penTurn: 'home' | 'away' = 'home';
  private penTakenHome = 0;
  private penTakenAway = 0;
  private penAimY = PITCH_H / 2;
  private penPower = 0;
  private penShotActive = false;

  // Camera & Juice
  private camX = PITCH_W / 2;
  private camY = PITCH_H / 2;
  private camZoom = 1.02;
  private shakeTimer = 0;
  private shakeMag = 0;
  private hitstopTimer = 0;
  private netBulgeLeft = 0;
  private netBulgeRight = 0;
  private netBulgeY = PITCH_H / 2;
  private goalFlash = 0;

  // Broadcast banners
  private bannerText: string | null = null;
  private bannerSub: string | null = null;
  private bannerTeam: 'home' | 'away' | null = null;
  private bannerTimer = 0;
  private toastText: string | null = null;
  private toastTimer = 0;

  // Input state
  private keys = new Set<string>();
  private virtualInput: VirtualInput = {
    mx: 0,
    my: 0,
    sprint: false,
    pass: false,
    shoot: false,
    through: false,
    lob: false,
    skill: false,
    switchPlayer: false,
  };
  private chargingAction: 'SHOT' | 'LOB' | 'FINESSE' | null = null;
  private chargeValue = 0;
  private chargeDirX = 1;
  private chargeDirY = 0;
  private kickCooldown = 0;

  // Particles & ambiance
  private particles: Particle[] = [];
  private trail: TrailPoint[] = [];
  private crowd: CrowdDot[] = [];
  private rain: RainDrop[] = [];

  private passLockTimer = 0;
  private aiDecisionTimer = 0;
  private finishedEmitted = false;
  private pendingTimers: number[] = [];
  private destroyed = false;

  constructor(
    canvas: HTMLCanvasElement,
    settings: MatchSettings,
    onHUDUpdate: (hud: BroadcastHUDState) => void,
    onMatchFinish: (summary: MatchResultSummary) => void,
    customHomeClub?: Club,
    customStadium?: UTStadiumState
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D indisponível');
    this.ctx = ctx;
    this.settings = settings;
    this.homeClub = customHomeClub ?? getClubById(settings.homeClubId);
    this.awayClub = getClubById(settings.awayClubId);
    this.customStadium = customStadium;
    this.onHUDUpdate = onHUDUpdate;
    this.onMatchFinish = onMatchFinish;

    this.ball = {
      x: PITCH_W / 2,
      y: PITCH_H / 2,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      spin: 0,
      rollAngle: 0,
      owner: null,
      lastTouchTeam: 'home',
      lastTouchPlayer: null,
      isShot: false,
      shotTeam: null,
    };

    this.buildCrowd();
    this.buildRain();
    this.initPlayers();
    this.setupKickoff('home', true);
    this.bindEvents();
    stadiumAudio.setMuted(settings.muted);
    stadiumAudio.startCrowd();
  }

  private buildCrowd(): void {
    this.crowd = [];
    const st = this.customStadium;
    const rows = st ? Math.min(6, st.standsLevel + 1) : 5;
    const stepX = st ? Math.max(12, 26 - st.standsLevel * 3.5) : 14;
    const homePalette = st
      ? [st.seatColor, st.accentColor, this.homeClub.kit.primary, '#1F2937', '#E5E7EB']
      : [this.homeClub.kit.primary, this.homeClub.kit.secondary, '#1F2937', '#E5E7EB', this.homeClub.kit.trim];
    const awayPalette = [this.awayClub.kit.primary, this.awayClub.kit.secondary, '#1F2937', '#E5E7EB', this.awayClub.kit.trim];

    // Top & bottom stands
    for (let x = -110; x <= PITCH_W + 110; x += stepX) {
      for (let row = 0; row < rows; row++) {
        const pal = x < PITCH_W * 0.62 ? homePalette : awayPalette;
        this.crowd.push({
          x: x + (Math.random() - 0.5) * 6,
          y: -86 - row * 16 + (Math.random() - 0.5) * 4,
          color: pal[Math.floor(Math.random() * pal.length)],
          phase: Math.random() * Math.PI * 2,
          size: 3.4 + Math.random() * 1.4,
        });
        this.crowd.push({
          x: x + (Math.random() - 0.5) * 6,
          y: PITCH_H + 86 + row * 16 + (Math.random() - 0.5) * 4,
          color: pal[Math.floor(Math.random() * pal.length)],
          phase: Math.random() * Math.PI * 2,
          size: 3.4 + Math.random() * 1.4,
        });
      }
    }
    // Behind-goal stands
    for (let y = -60; y <= PITCH_H + 60; y += stepX + 1) {
      for (let row = 0; row < rows; row++) {
        this.crowd.push({
          x: -95 - row * 17 + (Math.random() - 0.5) * 5,
          y: y + (Math.random() - 0.5) * 6,
          color: homePalette[Math.floor(Math.random() * homePalette.length)],
          phase: Math.random() * Math.PI * 2,
          size: 3.5 + Math.random() * 1.4,
        });
        this.crowd.push({
          x: PITCH_W + 95 + row * 17 + (Math.random() - 0.5) * 5,
          y: y + (Math.random() - 0.5) * 6,
          color: st ? st.seatColor : awayPalette[Math.floor(Math.random() * awayPalette.length)],
          phase: Math.random() * Math.PI * 2,
          size: 3.5 + Math.random() * 1.4,
        });
      }
    }
  }

  private buildRain(): void {
    this.rain = [];
    for (let i = 0; i < 140; i++) {
      this.rain.push({
        x: Math.random() * 1800,
        y: Math.random() * 1100,
        len: 14 + Math.random() * 16,
        speed: 620 + Math.random() * 340,
      });
    }
  }

  private getAttackDir(team: 'home' | 'away'): number {
    // Half 1: home attacks RIGHT (+1), away attacks LEFT (-1). Swap in half 2!
    if (this.half === 1) return team === 'home' ? 1 : -1;
    return team === 'home' ? -1 : 1;
  }

  private initPlayers(): void {
    this.players = [];
    const homeLayout = FORMATION_LAYOUTS[this.settings.homeFormation] ?? FORMATION_LAYOUTS['4-3-3'];
    const awayLayout = FORMATION_LAYOUTS[this.settings.awayFormation] ?? FORMATION_LAYOUTS['4-3-3'];

    this.homeClub.players.forEach((p, idx) => {
      const slot = homeLayout[idx] ?? { x: 0.5, y: 0.5, role: p.position };
      const fp: FieldPlayer = {
        id: `h_${idx}`,
        team: 'home',
        index: idx,
        def: p,
        x: slot.x * PITCH_W,
        y: slot.y * PITCH_H,
        vx: 0,
        vy: 0,
        angle: 0,
        stamina: 1,
        stride: Math.random() * Math.PI * 2,
        tackleTimer: 0,
        stunTimer: 0,
        kickAnim: 0,
        diveTimer: 0,
        diveDirY: 0,
        skillTimer: 0,
        isGK: idx === 0,
        role: slot.role,
        baseX: slot.x,
        baseY: slot.y,
        cardYellow: false,
      };
      this.players.push(fp);
    });

    this.awayClub.players.forEach((p, idx) => {
      const slot = awayLayout[idx] ?? { x: 0.5, y: 0.5, role: p.position };
      const fp: FieldPlayer = {
        id: `a_${idx}`,
        team: 'away',
        index: idx,
        def: p,
        x: (1 - slot.x) * PITCH_W,
        y: (1 - slot.y) * PITCH_H,
        vx: 0,
        vy: 0,
        angle: Math.PI,
        stamina: 1,
        stride: Math.random() * Math.PI * 2,
        tackleTimer: 0,
        stunTimer: 0,
        kickAnim: 0,
        diveTimer: 0,
        diveDirY: 0,
        skillTimer: 0,
        isGK: idx === 0,
        role: slot.role,
        baseX: slot.x,
        baseY: slot.y,
        cardYellow: false,
      };
      this.players.push(fp);
    });
  }

  private getFormationHomePos(p: FieldPlayer, attackDir: number): { x: number; y: number } {
    const bx = attackDir === 1 ? p.baseX : 1 - p.baseX;
    const by = attackDir === 1 ? p.baseY : 1 - p.baseY;
    return { x: bx * PITCH_W, y: by * PITCH_H };
  }

  private setupKickoff(team: 'home' | 'away', isStartOfHalf = false): void {
    this.kickoffTeam = team;
    this.phase = 'KICKOFF';
    this.phaseTimer = isStartOfHalf ? 1.6 : 1.2;
    this.setPieceType = null;
    this.setPieceTaker = null;
    this.chargingAction = null;
    this.chargeValue = 0;

    this.ball.x = PITCH_W / 2;
    this.ball.y = PITCH_H / 2;
    this.ball.z = 0;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.spin = 0;
    this.ball.owner = null;
    this.ball.isShot = false;
    this.ball.shotTeam = null;
    this.trail = [];

    for (const p of this.players) {
      const dir = this.getAttackDir(p.team);
      const pos = this.getFormationHomePos(p, dir);
      // Keep everyone on their own half for kickoff
      if (dir === 1) {
        p.x = Math.min(pos.x * 0.78 + 30, PITCH_W / 2 - 42);
      } else {
        p.x = Math.max(PITCH_W - (PITCH_W - pos.x) * 0.78 - 30, PITCH_W / 2 + 42);
      }
      p.y = pos.y;
      p.vx = 0;
      p.vy = 0;
      p.angle = dir === 1 ? 0 : Math.PI;
      p.tackleTimer = 0;
      p.stunTimer = 0;
      p.diveTimer = 0;
      p.kickAnim = 0;
      if (isStartOfHalf) p.stamina = Math.min(1, p.stamina + 0.35);
    }

    // Place striker of kickoff team right at the center spot
    const kickoffStriker = this.players.find((p) => p.team === team && p.index === 9) ?? this.players.find((p) => p.team === team && !p.isGK)!;
    const dir = this.getAttackDir(team);
    kickoffStriker.x = PITCH_W / 2 - dir * 18;
    kickoffStriker.y = PITCH_H / 2;
    this.ball.owner = kickoffStriker;
    this.ball.lastTouchTeam = team;
    this.ball.lastTouchPlayer = kickoffStriker;

    if (team === 'home') {
      this.controlledPlayer = kickoffStriker;
    } else {
      const homeDef = this.players.find((p) => p.team === 'home' && p.index === 9) ?? this.players.find((p) => p.team === 'home' && !p.isGK)!;
      this.controlledPlayer = homeDef;
    }

    if (isStartOfHalf) {
      this.showBanner(
        this.half === 1 ? 'INÍCIO DE JOGO' : '2º TEMPO',
        `${this.homeClub.shortName}  ×  ${this.awayClub.shortName}`,
        null,
        1.6
      );
      stadiumAudio.playWhistle('short');
    }
    this.emitHUD();
  }

  private setupSetPiece(
    type: 'CORNER' | 'THROW' | 'GOAL_KICK' | 'FREE_KICK' | 'PENALTY',
    team: 'home' | 'away',
    x: number,
    y: number
  ): void {
    this.phase = type === 'PENALTY' ? 'PENALTY' : 'SET_PIECE';
    this.setPieceType = type;
    this.setPieceTeam = team;
    this.setPiecePos = { x: clamp(x, 24, PITCH_W - 24), y: clamp(y, 24, PITCH_H - 24) };
    this.phaseTimer = team === 'home' ? 1.1 : 1.0;
    this.chargingAction = null;
    this.chargeValue = 0;

    this.ball.x = this.setPiecePos.x;
    this.ball.y = this.setPiecePos.y;
    this.ball.z = 0;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.spin = 0;
    this.ball.owner = null;
    this.ball.isShot = false;
    this.ball.lastTouchTeam = team;

    const dir = this.getAttackDir(team);
    let taker: FieldPlayer;
    if (type === 'GOAL_KICK') {
      taker = this.getGK(team);
    } else if (type === 'PENALTY') {
      taker = this.getBestTaker(team, true);
    } else {
      taker = this.getClosestFieldPlayer(team, this.setPiecePos.x, this.setPiecePos.y, type !== 'THROW');
    }

    this.setPieceTaker = taker;
    taker.x = this.setPiecePos.x - dir * 16;
    taker.y = this.setPiecePos.y;
    taker.vx = 0;
    taker.vy = 0;
    taker.angle = type === 'PENALTY' ? (dir === 1 ? 0 : Math.PI) : Math.atan2(PITCH_H / 2 - taker.y, PITCH_W / 2 - taker.x);
    this.ball.owner = taker;
    this.ball.lastTouchPlayer = taker;

    if (type === 'PENALTY') {
      const oppGK = this.getGK(team === 'home' ? 'away' : 'home');
      const goalX = dir === 1 ? PITCH_W - 14 : 14;
      oppGK.x = goalX;
      oppGK.y = PITCH_H / 2;
      oppGK.vx = 0;
      oppGK.vy = 0;
      this.penAimY = PITCH_H / 2;
      this.penPower = 0;
      this.penShotActive = false;

      // Clear box
      for (const p of this.players) {
        if (p === taker || p === oppGK) continue;
        p.x = dir === 1 ? Math.min(p.x, PITCH_W - 260) : Math.max(p.x, 260);
        p.vx = 0;
        p.vy = 0;
      }
      this.showToast('PÊNALTI!');
      stadiumAudio.playWhistle('short');
    } else if (type === 'CORNER') {
      this.showToast('ESCANTEIO');
      if (team === 'home') this.stats.homeCorners++;
      else this.stats.awayCorners++;
    } else if (type === 'FREE_KICK') {
      this.showToast('FALTA');
      stadiumAudio.playWhistle('short');
    } else if (type === 'THROW') {
      this.showToast('LATERAL');
    } else if (type === 'GOAL_KICK') {
      this.showToast('TIRO DE META');
    }

    if (team === 'home') {
      this.controlledPlayer = taker;
    } else if (type === 'PENALTY') {
      this.controlledPlayer = this.getGK('home');
    }
    this.emitHUD();
  }

  private startShootout(): void {
    this.isShootout = true;
    this.phase = 'SHOOTOUT';
    this.homePens = 0;
    this.awayPens = 0;
    this.penRound = 1;
    this.penTakenHome = 0;
    this.penTakenAway = 0;
    this.penTurn = 'home';
    this.showBanner('DISPUTA DE PÊNALTIS', `${this.homeClub.shortName}  ×  ${this.awayClub.shortName}`, null, 2.0);
    stadiumAudio.playWhistle('short');
    this.setupNextShootoutKick();
  }

  private setupNextShootoutKick(): void {
    const team = this.penTurn;
    const opp = team === 'home' ? 'away' : 'home';
    const goalX = PITCH_W - 14;
    const spotX = PITCH_W - 155;
    const spotY = PITCH_H / 2;

    this.ball.x = spotX;
    this.ball.y = spotY;
    this.ball.z = 0;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.spin = 0;
    this.ball.isShot = false;
    this.ball.owner = null;

    const shooter = this.players.find((p) => p.team === team && !p.isGK && p.index === ((this.penRound % 10) + 1)) ?? this.getBestTaker(team, true);
    const gk = this.getGK(opp);

    // Park other players near midfield
    for (const p of this.players) {
      p.vx = 0;
      p.vy = 0;
      p.diveTimer = 0;
      p.kickAnim = 0;
      if (p !== shooter && p !== gk) {
        p.x = PITCH_W * 0.48 + (Math.random() - 0.5) * 30;
        p.y = 200 + p.index * 45;
        p.angle = 0;
      }
    }

    shooter.x = spotX - 24;
    shooter.y = spotY;
    shooter.angle = 0;
    this.ball.owner = shooter;
    this.setPieceTaker = shooter;

    gk.x = goalX;
    gk.y = spotY;
    gk.angle = Math.PI;

    this.controlledPlayer = team === 'home' ? shooter : gk;
    this.penAimY = spotY;
    this.penPower = 0;
    this.penShotActive = false;
    this.phaseTimer = team === 'home' ? 0 : 1.15;
    this.camX = PITCH_W - 280;
    this.camY = PITCH_H / 2;
    this.camZoom = 1.24;
    this.emitHUD();
  }

  private getGK(team: 'home' | 'away'): FieldPlayer {
    return this.players.find((p) => p.team === team && p.isGK)!;
  }

  private getBestTaker(team: 'home' | 'away', isPenalty: boolean): FieldPlayer {
    const candidates = this.players.filter((p) => p.team === team && !p.isGK);
    candidates.sort((a, b) => (isPenalty ? b.def.stats.fin - a.def.stats.fin : b.def.stats.pas - a.def.stats.pas));
    return candidates[0];
  }

  private getClosestFieldPlayer(team: 'home' | 'away', x: number, y: number, excludeGK = true): FieldPlayer {
    let best: FieldPlayer | null = null;
    let bestD = Infinity;
    for (const p of this.players) {
      if (p.team !== team) continue;
      if (excludeGK && p.isGK) continue;
      const d = dist(p.x, p.y, x, y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best ?? this.getGK(team);
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
  }

  private clearPendingTimers(): void {
    for (const id of this.pendingTimers) {
      window.clearTimeout(id);
    }
    this.pendingTimers = [];
  }

  public destroy(): void {
    this.destroyed = true;
    this.clearPendingTimers();
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    stadiumAudio.setCrowdExcitement(0);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(code)
    ) {
      e.preventDefault();
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.phase !== 'FULLTIME' && this.phase !== 'HALFTIME') {
        this.togglePause();
      }
      return;
    }

    if (code === 'Digit1') {
      this.mentality = 'DEF';
      this.showToast('TÁTICA: DEFENSIVA');
      this.emitHUD();
    } else if (code === 'Digit2') {
      this.mentality = 'BAL';
      this.showToast('TÁTICA: EQUILIBRADA');
      this.emitHUD();
    } else if (code === 'Digit3') {
      this.mentality = 'OFE';
      this.showToast('TÁTICA: OFENSIVA');
      this.emitHUD();
    }

    const wasDown = this.keys.has(code);
    this.keys.add(code);

    if (!wasDown) {
      this.onActionPress(code);
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    const code = e.code;
    this.keys.delete(code);
    if (
      (code === 'Space' || code === 'KeyK') &&
      this.chargingAction === 'SHOT'
    ) {
      this.releaseCharge();
    }
    if ((code === 'KeyI' || code === 'KeyC') && this.chargingAction === 'LOB') {
      this.releaseCharge();
    }
    if ((code === 'KeyU' || code === 'KeyF') && this.chargingAction === 'FINESSE') {
      this.releaseCharge();
    }
  };

  public setVirtualInput(partial: Partial<VirtualInput>): void {
    const prevShoot = this.virtualInput.shoot;
    const prevLob = this.virtualInput.lob;
    this.virtualInput = { ...this.virtualInput, ...partial };
    if (partial.pass) this.onActionPress('KeyJ');
    if (partial.through) this.onActionPress('KeyL');
    if (partial.skill) this.onActionPress('KeyU');
    if (partial.switchPlayer) this.onActionPress('KeyQ');
    if (partial.shoot && !prevShoot) this.onActionPress('KeyK');
    if (partial.shoot === false && prevShoot && this.chargingAction === 'SHOT') this.releaseCharge();
    if (partial.lob && !prevLob) this.onActionPress('KeyI');
    if (partial.lob === false && prevLob && this.chargingAction === 'LOB') this.releaseCharge();
  }

  public start(): void {
    this.lastTime = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public togglePause(): void {
    if (this.phase === 'PAUSED') {
      this.phase = this.resumePhase;
      stadiumAudio.playUIClick();
    } else if (this.phase !== 'FULLTIME' && this.phase !== 'HALFTIME') {
      this.resumePhase = this.phase;
      this.phase = 'PAUSED';
      stadiumAudio.playUIClick();
    }
    this.emitHUD();
  }

  public setMuted(muted: boolean): void {
    this.settings.muted = muted;
    stadiumAudio.setMuted(muted);
  }

  public setFormation(formation: MatchSettings['homeFormation']): void {
    this.settings.homeFormation = formation;
    const layout = FORMATION_LAYOUTS[formation];
    this.players
      .filter((p) => p.team === 'home')
      .forEach((p, idx) => {
        const slot = layout[idx];
        if (slot) {
          p.baseX = slot.x;
          p.baseY = slot.y;
          p.role = slot.role;
        }
      });
    this.showToast(`FORMAÇÃO ${formation}`);
  }

  public setMentality(m: Mentality): void {
    this.mentality = m;
    this.showToast(m === 'DEF' ? 'TÁTICA: DEFENSIVA' : m === 'OFE' ? 'TÁTICA: OFENSIVA' : 'TÁTICA: EQUILIBRADA');
    this.emitHUD();
  }

  public startSecondHalf(): void {
    if (this.phase !== 'HALFTIME') return;
    this.half = 2;
    this.matchClockSec = this.settings.halfDurationSec;
    this.stoppageMinutes = 1 + Math.floor(Math.random() * 4);
    this.setupKickoff('away', true);
  }

  public restartMatch(): void {
    this.clearPendingTimers();
    this.half = 1;
    this.matchClockSec = 0;
    this.homeScore = 0;
    this.awayScore = 0;
    this.homePens = 0;
    this.awayPens = 0;
    this.penRound = 1;
    this.isShootout = false;
    this.stats = createEmptyStats();
    this.goals = [];
    this.finishedEmitted = false;
    this.initPlayers();
    this.setupKickoff('home', true);
  }

  private getMoveVector(): { x: number; y: number } {
    let mx = this.virtualInput.mx;
    let my = this.virtualInput.my;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;
    const n = normalize(mx, my);
    return { x: n.x, y: n.y };
  }

  private isSprinting(): boolean {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.virtualInput.sprint;
  }

  private onActionPress(code: string): void {
    if (this.phase === 'PAUSED' || this.phase === 'FULLTIME' || this.phase === 'HALFTIME') return;

    // Shootout / Penalty quick kick
    if ((this.phase === 'PENALTY' || this.phase === 'SHOOTOUT') && !this.penShotActive) {
      const isHomeShooting = this.phase === 'SHOOTOUT' ? this.penTurn === 'home' : this.setPieceTeam === 'home';
      if (isHomeShooting && (code === 'Space' || code === 'KeyK' || code === 'KeyJ' || code === 'Enter')) {
        this.executePenaltyKick('home');
      } else if (!isHomeShooting && (code === 'Space' || code === 'KeyK' || code === 'KeyJ')) {
        // Player dives goalkeeper
        const mv = this.getMoveVector();
        const gk = this.getGK('home');
        if (gk.diveTimer <= 0) {
          gk.diveTimer = 0.55;
          gk.diveDirY = mv.y !== 0 ? Math.sign(mv.y) : Math.random() > 0.5 ? 1 : -1;
          gk.vy = gk.diveDirY * 320;
        }
      }
      return;
    }

    // Kickoff or Set Piece quick trigger
    if (this.phase === 'KICKOFF' && this.kickoffTeam === 'home') {
      if (code === 'KeyJ' || code === 'Enter' || code === 'KeyZ' || code === 'Space' || code === 'KeyK') {
        this.phase = 'PLAYING';
        const cp = this.controlledPlayer;
        if (cp && this.ball.owner === cp) {
          this.executePass(cp, false);
        }
      }
      return;
    }

    if (this.phase === 'SET_PIECE' && this.setPieceTeam === 'home' && this.setPieceTaker) {
      if (code === 'KeyJ' || code === 'Enter' || code === 'KeyZ') {
        this.phase = 'PLAYING';
        this.executePass(this.setPieceTaker, false);
        return;
      }
      if (code === 'KeyL' || code === 'KeyX') {
        this.phase = 'PLAYING';
        this.executePass(this.setPieceTaker, true);
        return;
      }
      if (code === 'KeyI' || code === 'KeyC' || code === 'Space' || code === 'KeyK') {
        this.phase = 'PLAYING';
        this.executeLob(this.setPieceTaker, 0.72);
        return;
      }
    }

    if (this.phase !== 'PLAYING') return;

    const cp = this.controlledPlayer;
    if (!cp) return;
    const weHaveBall = this.ball.owner === cp;

    // Manual switch
    if (code === 'KeyQ' || code === 'Tab') {
      if (!weHaveBall) {
        this.switchToBestDefender();
      }
      return;
    }

    // Pass / Press
    if (code === 'KeyJ' || code === 'Enter' || code === 'KeyZ') {
      if (weHaveBall) {
        this.executePass(cp, false);
      } else {
        this.attemptStandingTackle(cp);
      }
      return;
    }

    // Through ball / Switch
    if (code === 'KeyL' || code === 'KeyX') {
      if (weHaveBall) {
        this.executePass(cp, true);
      } else {
        this.switchToBestDefender();
      }
      return;
    }

    // Charge Shot / Slide tackle
    if (code === 'Space' || code === 'KeyK') {
      if (weHaveBall) {
        this.chargingAction = 'SHOT';
        this.chargeValue = 0.15;
        const mv = this.getMoveVector();
        const dir = this.getAttackDir('home');
        this.chargeDirX = mv.x !== 0 || mv.y !== 0 ? mv.x : dir;
        this.chargeDirY = mv.x !== 0 || mv.y !== 0 ? mv.y : 0;
      } else {
        this.attemptSlideTackle(cp);
      }
      return;
    }

    // Lob / Cross
    if (code === 'KeyI' || code === 'KeyC') {
      if (weHaveBall) {
        this.chargingAction = 'LOB';
        this.chargeValue = 0.2;
      } else {
        this.switchToBestDefender();
      }
      return;
    }

    // Finesse / Skill burst
    if (code === 'KeyU' || code === 'KeyF') {
      if (weHaveBall) {
        const oppGoalX = this.getAttackDir('home') === 1 ? PITCH_W : 0;
        const distToGoal = dist(cp.x, cp.y, oppGoalX, PITCH_H / 2);
        if (distToGoal < 370) {
          this.chargingAction = 'FINESSE';
          this.chargeValue = 0.2;
        } else {
          this.performSkillDash(cp);
        }
      } else {
        this.attemptStandingTackle(cp);
      }
    }
  }

  private releaseCharge(): void {
    const action = this.chargingAction;
    const val = this.chargeValue;
    this.chargingAction = null;
    this.chargeValue = 0;

    const cp = this.controlledPlayer;
    if (!cp || this.ball.owner !== cp || !action) return;

    if (action === 'LOB') {
      this.executeLob(cp, val);
    } else {
      const timedGreen = val >= 0.68 && val <= 0.85;
      this.executeShot(cp, val, action === 'FINESSE', timedGreen);
    }
  }

  private performSkillDash(p: FieldPlayer): void {
    if (p.skillTimer > 0 || p.stamina < 0.14) return;
    const mv = this.getMoveVector();
    const angle = mv.x !== 0 || mv.y !== 0 ? Math.atan2(mv.y, mv.x) : p.angle;
    p.skillTimer = 0.32;
    p.stamina = Math.max(0.05, p.stamina - 0.14);
    p.vx = Math.cos(angle) * 340;
    p.vy = Math.sin(angle) * 340;
    p.angle = angle;
    stadiumAudio.playKick(0.35);
    this.spawnTurf(p.x, p.y, 7);
    this.showToast('DRIBLE RÁPIDO');
  }

  private switchToBestDefender(): void {
    const target = this.nextSwitchPlayer ?? this.findSwitchCandidate();
    if (target && target !== this.controlledPlayer) {
      this.controlledPlayer = target;
      stadiumAudio.playUIClick();
    }
  }

  private findSwitchCandidate(): FieldPlayer | null {
    let best: FieldPlayer | null = null;
    let bestD = Infinity;
    for (const p of this.players) {
      if (p.team !== 'home' || p.isGK || p === this.controlledPlayer) continue;
      const d = dist(p.x, p.y, this.ball.x, this.ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  private attemptStandingTackle(p: FieldPlayer): void {
    if (p.tackleTimer > 0 || p.stunTimer > 0) return;
    p.tackleTimer = 0.25;
    const toBall = normalize(this.ball.x - p.x, this.ball.y - p.y);
    p.vx += toBall.x * 165;
    p.vy += toBall.y * 165;
    p.angle = Math.atan2(toBall.y, toBall.x);

    const d = dist(p.x, p.y, this.ball.x, this.ball.y);
    if (d < 40 && this.ball.z < 24) {
      this.stealBall(p, false);
    }
  }

  private attemptSlideTackle(p: FieldPlayer): void {
    if (p.tackleTimer > 0 || p.stunTimer > 0 || p.stamina < 0.08) return;
    const mv = this.getMoveVector();
    const angle = mv.x !== 0 || mv.y !== 0 ? Math.atan2(mv.y, mv.x) : Math.atan2(this.ball.y - p.y, this.ball.x - p.x);
    p.tackleTimer = 0.44;
    p.stamina = Math.max(0.05, p.stamina - 0.1);
    p.angle = angle;
    p.vx = Math.cos(angle) * 355;
    p.vy = Math.sin(angle) * 355;
    stadiumAudio.playTackle();
    this.spawnTurf(p.x, p.y, 12);
  }

  private stealBall(newOwner: FieldPlayer, wasSlide: boolean): void {
    const prev = this.ball.owner;
    if (prev && prev.team === newOwner.team) return;

    this.ball.owner = newOwner;
    this.ball.isShot = false;
    this.ball.shotTeam = null;
    this.ball.lastTouchTeam = newOwner.team;
    this.ball.lastTouchPlayer = newOwner;
    this.kickCooldown = 0.2;
    this.passLockTimer = 0.18;

    if (prev) {
      prev.stunTimer = wasSlide ? 0.65 : 0.35;
      if (newOwner.team === 'home') this.stats.homeTackles++;
      else this.stats.awayTackles++;
    }

    if (newOwner.team === 'home' && !newOwner.isGK) {
      this.controlledPlayer = newOwner;
    }
    stadiumAudio.playKick(0.32);
    this.spawnTurf(this.ball.x, this.ball.y, 6);
  }

  private findPassTarget(passer: FieldPlayer, aimX: number, aimY: number, isThrough: boolean): FieldPlayer | null {
    const mates = this.players.filter((p) => p.team === passer.team && p !== passer);
    const hasAim = Math.hypot(aimX, aimY) > 0.2;
    const attackDir = this.getAttackDir(passer.team);
    const refDirX = hasAim ? aimX : attackDir;
    const refDirY = hasAim ? aimY : 0;

    let best: FieldPlayer | null = null;
    let bestScore = -Infinity;

    for (const m of mates) {
      const dx = m.x - passer.x;
      const dy = m.y - passer.y;
      const d = Math.hypot(dx, dy);
      if (d < 45 || d > 680) continue;

      const dot = (dx * refDirX + dy * refDirY) / d;
      if (hasAim && dot < 0.25) continue;

      let score = dot * 220 - d * 0.22;
      if (isThrough && dx * attackDir > 30) score += 90;
      if (m.isGK) score -= 240;

      // Penalize tightly marked targets
      for (const opp of this.players) {
        if (opp.team === passer.team) continue;
        const od = dist(opp.x, opp.y, m.x, m.y);
        if (od < 55) score -= (55 - od) * 1.4;
      }

      if (score > bestScore) {
        bestScore = score;
        best = m;
      }
    }
    return best;
  }

  private executePass(passer: FieldPlayer, isThrough: boolean): void {
    const mv = passer.team === 'home' ? this.getMoveVector() : { x: Math.cos(passer.angle), y: Math.sin(passer.angle) };
    const attackDir = this.getAttackDir(passer.team);
    const target = this.findPassTarget(passer, mv.x, mv.y, isThrough);

    let tx = passer.x + (mv.x !== 0 || mv.y !== 0 ? mv.x : attackDir) * 240;
    let ty = passer.y + (mv.x !== 0 || mv.y !== 0 ? mv.y : 0) * 240;

    if (target) {
      tx = target.x + target.vx * (isThrough ? 0.55 : 0.25);
      ty = target.y + target.vy * (isThrough ? 0.55 : 0.25);
      if (isThrough) tx += attackDir * 58;
    }

    const d = dist(passer.x, passer.y, tx, ty);
    const n = normalize(tx - passer.x, ty - passer.y);
    const speed = clamp(290 + d * 0.72 + (isThrough ? 60 : 0), 340, 620);

    this.ball.owner = null;
    this.ball.vx = n.x * speed;
    this.ball.vy = n.y * speed;
    this.ball.vz = isThrough ? 48 : 12;
    this.ball.spin = 0;
    this.ball.isShot = false;
    this.ball.shotTeam = null;
    this.ball.lastTouchTeam = passer.team;
    this.ball.lastTouchPlayer = passer;

    passer.angle = Math.atan2(n.y, n.x);
    passer.kickAnim = 0.22;
    this.kickCooldown = 0.28;
    this.passLockTimer = 0.14;

    if (passer.team === 'home') {
      this.stats.homePasses++;
      this.stats.homePassesCompleted++; // optimistic; adjusted on steal
      if (target && !target.isGK) {
        this.controlledPlayer = target;
      }
    } else {
      this.stats.awayPasses++;
    }

    stadiumAudio.playKick(isThrough ? 0.55 : 0.35);
    this.spawnTurf(passer.x, passer.y, 4);
  }

  private executeLob(passer: FieldPlayer, power: number): void {
    const mv = passer.team === 'home' ? this.getMoveVector() : { x: this.getAttackDir(passer.team), y: 0 };
    const attackDir = this.getAttackDir(passer.team);
    const target = this.findPassTarget(passer, mv.x, mv.y, true);

    let dx = mv.x !== 0 || mv.y !== 0 ? mv.x : attackDir;
    let dy = mv.x !== 0 || mv.y !== 0 ? mv.y : 0;
    if (target) {
      const n = normalize(target.x + attackDir * 40 - passer.x, target.y - passer.y);
      dx = n.x;
      dy = n.y;
    }

    const speed = 320 + power * 280;
    this.ball.owner = null;
    this.ball.vx = dx * speed;
    this.ball.vy = dy * speed;
    this.ball.vz = 240 + power * 180;
    this.ball.spin = 0;
    this.ball.isShot = false;
    this.ball.lastTouchTeam = passer.team;
    this.ball.lastTouchPlayer = passer;
    passer.kickAnim = 0.26;
    passer.angle = Math.atan2(dy, dx);
    this.kickCooldown = 0.32;

    if (passer.team === 'home' && target && !target.isGK) {
      this.controlledPlayer = target;
      this.stats.homePasses++;
    } else if (passer.team === 'away') {
      this.stats.awayPasses++;
    }

    stadiumAudio.playKick(0.65);
    this.spawnTurf(passer.x, passer.y, 6);
  }

  private executeShot(shooter: FieldPlayer, power: number, isFinesse: boolean, timedGreen: boolean): void {
    const attackDir = this.getAttackDir(shooter.team);
    const goalX = attackDir === 1 ? PITCH_W : 0;
    const mv = shooter.team === 'home' ? this.getMoveVector() : { x: attackDir, y: 0 };

    // Smart goal corner aiming based on vertical input
    let aimY = PITCH_H / 2;
    if (shooter.team === 'home') {
      if (mv.y < -0.2) aimY = GOAL_Y1 + 26;
      else if (mv.y > 0.2) aimY = GOAL_Y2 - 26;
      else aimY = PITCH_H / 2 + (shooter.y < PITCH_H / 2 ? 42 : -42);
    } else {
      aimY = PITCH_H / 2 + (Math.random() - 0.5) * (GOAL_H - 36);
    }

    const finFactor = shooter.def.stats.fin / 100;
    const spreadBase = timedGreen ? 14 : isFinesse ? 26 : 38;
    const spread = spreadBase * (1.25 - finFactor * 0.75) * (shooter.team === 'away' ? (1.25 - DIFF_CONFIG[this.settings.difficulty].aiShotAcc * 0.6) : 1);
    aimY += (Math.random() - 0.5) * spread;

    const n = normalize(goalX - shooter.x, aimY - shooter.y);
    const speedBase = isFinesse ? 560 : 620;
    const bonus = timedGreen ? 195 : 0;
    const speed = speedBase + power * 280 + finFactor * 90 + bonus;

    // Calculate xG
    const dGoal = dist(shooter.x, shooter.y, goalX, PITCH_H / 2);
    const xg = clamp(0.68 * Math.exp(-dGoal / 290) * (isFinesse || timedGreen ? 1.15 : 1), 0.02, 0.78);

    this.ball.owner = null;
    this.ball.vx = n.x * speed;
    this.ball.vy = n.y * speed;
    this.ball.vz = isFinesse ? 120 + power * 90 : 85 + power * 185;
    this.ball.spin = isFinesse ? (shooter.y < PITCH_H / 2 ? -1 : 1) * (attackDir === 1 ? 1.55 : -1.55) : 0;
    this.ball.isShot = true;
    this.ball.shotTeam = shooter.team;
    this.ball.lastTouchTeam = shooter.team;
    this.ball.lastTouchPlayer = shooter;

    shooter.angle = Math.atan2(n.y, n.x);
    shooter.kickAnim = 0.28;
    this.kickCooldown = 0.35;

    if (shooter.team === 'home') {
      this.stats.homeShots++;
      this.stats.homeXG = Number((this.stats.homeXG + xg).toFixed(2));
      if (aimY > GOAL_Y1 + 8 && aimY < GOAL_Y2 - 8) this.stats.homeOnTarget++;
    } else {
      this.stats.awayShots++;
      this.stats.awayXG = Number((this.stats.awayXG + xg).toFixed(2));
      if (aimY > GOAL_Y1 + 8 && aimY < GOAL_Y2 - 8) this.stats.awayOnTarget++;
    }

    if (timedGreen && shooter.team === 'home') {
      this.showToast('FINALIZAÇÃO CALIBRADA!');
      this.triggerShake(0.2, 6.5);
      this.camZoom = Math.min(1.18, this.camZoom + 0.06);
      this.spawnSpark(this.ball.x, this.ball.y, '#C8FF00', 14);
      this.spawnSpark(this.ball.x, this.ball.y, '#FFFFFF', 8);
    } else if (isFinesse && shooter.team === 'home') {
      this.showToast('CHUTE COLOCADO!');
    } else if (power > 0.78) {
      this.triggerShake(0.14, 4);
    }

    stadiumAudio.playKick(clamp(0.55 + power * 0.45, 0.5, 1));
    this.spawnTurf(shooter.x, shooter.y, 9);
  }

  private executePenaltyKick(team: 'home' | 'away'): void {
    const shooter = this.setPieceTaker;
    if (!shooter || this.penShotActive) return;

    this.penShotActive = true;
    const isShootout = this.phase === 'SHOOTOUT';
    const dir = isShootout ? 1 : this.getAttackDir(team);
    const goalX = dir === 1 ? PITCH_W : 0;

    let aimY: number;
    if (team === 'home') {
      const mv = this.getMoveVector();
      aimY = mv.y < -0.15 ? GOAL_Y1 + 24 : mv.y > 0.15 ? GOAL_Y2 - 24 : this.penAimY;
    } else {
      const corner = Math.random() > 0.5 ? GOAL_Y1 + 26 : GOAL_Y2 - 26;
      aimY = corner + (Math.random() - 0.5) * 32;
    }

    const n = normalize(goalX - this.ball.x, aimY - this.ball.y);
    const speed = 780 + Math.random() * 140;
    this.ball.owner = null;
    this.ball.vx = n.x * speed;
    this.ball.vy = n.y * speed;
    this.ball.vz = 72 + Math.random() * 75;
    this.ball.spin = 0;
    this.ball.isShot = true;
    this.ball.shotTeam = team;
    this.ball.lastTouchTeam = team;
    this.ball.lastTouchPlayer = shooter;
    shooter.kickAnim = 0.3;
    stadiumAudio.playKick(0.95);

    // AI Goalkeeper dive choice
    const opp = team === 'home' ? 'away' : 'home';
    const gk = this.getGK(opp);
    if (opp === 'away') {
      const guessRight = Math.random() < (DIFF_CONFIG[this.settings.difficulty].gkReact * 0.42);
      const diveSide = guessRight ? Math.sign(aimY - PITCH_H / 2) : (Math.random() > 0.5 ? 1 : -1);
      gk.diveTimer = 0.6;
      gk.diveDirY = diveSide || 1;
      gk.vy = gk.diveDirY * 320;
    }

    this.phaseTimer = 1.75;
  }

  private showBanner(text: string, sub: string | null, team: 'home' | 'away' | null, dur = 2.4): void {
    this.bannerText = text;
    this.bannerSub = sub;
    this.bannerTeam = team;
    this.bannerTimer = dur;
    this.emitHUD();
  }

  private showToast(text: string, dur = 1.55): void {
    this.toastText = text;
    this.toastTimer = dur;
  }

  private triggerShake(duration: number, mag: number): void {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeMag = Math.max(this.shakeMag, mag);
  }

  private spawnTurf(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x,
        y,
        z: 2,
        vx: (Math.random() - 0.5) * 160,
        vy: (Math.random() - 0.5) * 160,
        vz: 45 + Math.random() * 95,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        size: 2.5 + Math.random() * 2.5,
        color: Math.random() > 0.4 ? '#2E7D32' : '#4E342E',
      });
    }
  }

  private spawnSpark(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        z: 10,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 60 + Math.random() * 110,
        life: 0.28 + Math.random() * 0.25,
        maxLife: 0.53,
        size: 2.6 + Math.random() * 2.2,
        color,
      });
    }
  }

  private getCurrentMinute(): number {
    const totalGameSec = this.settings.halfDurationSec * 2;
    const raw = (this.matchClockSec / totalGameSec) * 90;
    return clamp(Math.floor(raw), 0, 90 + this.stoppageMinutes);
  }

  private scoreGoal(scoringTeam: 'home' | 'away', isPenalty = false): void {
    if (this.phase === 'GOAL' || this.phase === 'FULLTIME' || this.phase === 'HALFTIME') return;

    const scorer =
      this.ball.lastTouchTeam === scoringTeam && this.ball.lastTouchPlayer
        ? this.ball.lastTouchPlayer
        : this.players.find((p) => p.team === scoringTeam && p.index === 9) ?? this.players.find((p) => p.team === scoringTeam)!;

    if (this.phase === 'SHOOTOUT') {
      if (scoringTeam === 'home') this.homePens++;
      else this.awayPens++;
      this.showBanner('GOL DE PÊNALTI!', `${scorer.def.shortName}  #${scorer.def.number}`, scoringTeam, 1.5);
      stadiumAudio.playGoalRoar();
      this.goalFlash = 1;
      this.netBulgeRight = 32;
      this.netBulgeY = this.ball.y;
      this.finishShootoutKick(true);
      return;
    }

    if (scoringTeam === 'home') {
      this.homeScore++;
      this.stats.homeGoals++;
    } else {
      this.awayScore++;
      this.stats.awayGoals++;
    }

    const min = Math.max(1, this.getCurrentMinute());
    this.goals.push({
      minute: min,
      team: scoringTeam,
      scorer: scorer.def.shortName,
      number: scorer.def.number,
      isPenalty,
    });

    this.phase = 'GOAL';
    this.phaseTimer = 2.6;
    this.hitstopTimer = 0.08;
    this.goalFlash = 1.0;
    this.triggerShake(0.45, 9);
    stadiumAudio.playGoalRoar();

    const clubName = scoringTeam === 'home' ? this.homeClub.name : this.awayClub.name;
    this.showBanner(`GOL! ${clubName}`, `${scorer.def.shortName}  #${scorer.def.number}  ·  ${min}'`, scoringTeam, 2.5);
    this.spawnSpark(this.ball.x, this.ball.y, '#C8FF00', 22);
    this.spawnSpark(this.ball.x, this.ball.y, '#FFFFFF', 16);
    this.kickoffTeam = scoringTeam === 'home' ? 'away' : 'home';
    this.emitHUD();
  }

  private finishShootoutKick(scored: boolean): void {
    if (this.penTurn === 'home') {
      this.penTakenHome++;
      this.penTurn = 'away';
    } else {
      this.penTakenAway++;
      this.penTurn = 'home';
      this.penRound++;
    }
    this.penShotActive = false;

    // Check if shootout is decided
    const homeRem = Math.max(0, 5 - this.penTakenHome);
    const awayRem = Math.max(0, 5 - this.penTakenAway);
    let decided = false;

    if (this.penTakenHome <= 5 && this.penTakenAway <= 5) {
      if (this.homePens > this.awayPens + awayRem) decided = true;
      if (this.awayPens > this.homePens + homeRem) decided = true;
    }
    if (this.penTakenHome >= 5 && this.penTakenHome === this.penTakenAway && this.homePens !== this.awayPens) {
      decided = true;
    }

    if (decided) {
      const id = window.setTimeout(() => {
        if (!this.destroyed) this.finishMatch();
      }, 1500);
      this.pendingTimers.push(id);
    } else {
      this.phaseTimer = scored ? 1.5 : 1.3;
      const id = window.setTimeout(() => {
        if (!this.destroyed && this.phase === 'SHOOTOUT') this.setupNextShootoutKick();
      }, scored ? 1500 : 1250);
      this.pendingTimers.push(id);
    }
    this.emitHUD();
  }

  private finishMatch(): void {
    if (this.finishedEmitted) return;
    this.finishedEmitted = true;
    this.phase = 'FULLTIME';
    stadiumAudio.playWhistle('full');
    stadiumAudio.setCrowdExcitement(0.2);

    let winner: 'home' | 'away' | 'draw' = 'draw';
    if (this.homeScore > this.awayScore) winner = 'home';
    else if (this.awayScore > this.homeScore) winner = 'away';
    else if (this.isShootout) winner = this.homePens > this.awayPens ? 'home' : 'away';

    const summary: MatchResultSummary = {
      id: `m_${Date.now()}`,
      date: new Date().toLocaleDateString('pt-BR'),
      mode: this.settings.isCopaMatch ? 'Copa' : 'Amistoso',
      difficulty: this.settings.difficulty,
      weather: this.settings.weather,
      homeClubId: this.homeClub.id,
      awayClubId: this.awayClub.id,
      homeScore: this.homeScore,
      awayScore: this.awayScore,
      homePenalties: this.isShootout ? this.homePens : undefined,
      awayPenalties: this.isShootout ? this.awayPens : undefined,
      stats: { ...this.stats },
      goals: [...this.goals],
      winner,
    };

    this.onMatchFinish(summary);
    this.emitHUD();
  }

  private update(dt: number): void {
    this.worldTime += dt;
    if (this.phase === 'PAUSED') return;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerText = null;
        this.bannerSub = null;
        this.bannerTeam = null;
      }
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastText = null;
    }
    if (this.shakeTimer > 0) this.shakeTimer -= dt;
    if (this.goalFlash > 0) this.goalFlash = Math.max(0, this.goalFlash - dt * 1.4);
    if (this.netBulgeLeft > 0) this.netBulgeLeft = Math.max(0, this.netBulgeLeft - dt * 28);
    if (this.netBulgeRight > 0) this.netBulgeRight = Math.max(0, this.netBulgeRight - dt * 28);
    if (this.kickCooldown > 0) this.kickCooldown -= dt;
    if (this.passLockTimer > 0) this.passLockTimer -= dt;

    // Rain update
    if (this.settings.weather === 'Chuva') {
      for (const r of this.rain) {
        r.y += r.speed * dt;
        r.x -= r.speed * 0.22 * dt;
        if (r.y > 1100) {
          r.y = -20;
          r.x = Math.random() * 1900;
        }
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z = Math.max(0, pt.z + pt.vz * dt);
      pt.vz -= 420 * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    // Ball trail
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].alpha -= dt * 3.8;
      if (this.trail[i].alpha <= 0) this.trail.splice(i, 1);
    }

    // Phase-specific logic
    if (this.phase === 'KICKOFF') {
      this.phaseTimer -= dt;
      if (this.kickoffTeam === 'away' && this.phaseTimer <= 0) {
        this.phase = 'PLAYING';
        const taker = this.ball.owner;
        if (taker) this.executePass(taker, false);
      } else if (this.kickoffTeam === 'home') {
        const mv = this.getMoveVector();
        if (mv.x !== 0 || mv.y !== 0) {
          this.phase = 'PLAYING';
        }
      }
    } else if (this.phase === 'GOAL') {
      this.phaseTimer -= dt;
      this.updateBallPhysics(dt, true);
      if (this.phaseTimer <= 0) {
        this.setupKickoff(this.kickoffTeam, false);
      }
    } else if (this.phase === 'SET_PIECE') {
      this.phaseTimer -= dt;
      if (this.setPieceTeam === 'away' && this.phaseTimer <= 0 && this.setPieceTaker) {
        this.phase = 'PLAYING';
        if (this.setPieceType === 'CORNER') this.executeLob(this.setPieceTaker, 0.72);
        else this.executePass(this.setPieceTaker, false);
      }
    } else if (this.phase === 'PENALTY' || this.phase === 'SHOOTOUT') {
      this.updatePenaltyPhase(dt);
    } else if (this.phase === 'PLAYING') {
      this.updateMatchClock(dt);
      this.updateCharge(dt);
      this.updatePlayers(dt);
      this.updateBallPhysics(dt, false);
      this.updatePossessionAndCrowd();
    }

    this.updateCamera(dt);

    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.08) {
      this.hudThrottle = 0;
      this.emitHUD();
    }
  }

  private updateMatchClock(dt: number): void {
    this.matchClockSec += dt;
    const endHalf = this.half === 1 ? this.settings.halfDurationSec : this.settings.halfDurationSec * 2;
    const stoppageSec = (this.stoppageMinutes / 90) * (this.settings.halfDurationSec * 2);

    if (this.matchClockSec >= endHalf + stoppageSec) {
      if (this.half === 1) {
        this.phase = 'HALFTIME';
        stadiumAudio.playWhistle('double');
        this.showBanner('FIM DO 1º TEMPO', `${this.homeClub.shortName} ${this.homeScore} × ${this.awayScore} ${this.awayClub.shortName}`, null, 2.2);
        this.emitHUD();
      } else {
        if (this.settings.isCopaMatch && this.homeScore === this.awayScore) {
          this.startShootout();
        } else {
          this.finishMatch();
        }
      }
    }
  }

  private updateCharge(dt: number): void {
    if (!this.chargingAction) return;
    this.chargeValue = clamp(this.chargeValue + dt * 1.18, 0, 1);
    if (this.chargeValue >= 1) {
      this.releaseCharge();
    }
  }

  private updatePenaltyPhase(dt: number): void {
    const isShootout = this.phase === 'SHOOTOUT';
    const shooterTeam = isShootout ? this.penTurn : this.setPieceTeam;

    if (!this.penShotActive) {
      if (shooterTeam === 'home') {
        const mv = this.getMoveVector();
        this.penAimY = clamp(this.penAimY + mv.y * 230 * dt, GOAL_Y1 + 18, GOAL_Y2 - 18);
      } else {
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.executePenaltyKick('away');
        }
      }
      return;
    }

    // Move goalkeeper if diving
    const oppGK = this.getGK(shooterTeam === 'home' ? 'away' : 'home');
    if (oppGK.diveTimer > 0) {
      oppGK.diveTimer -= dt;
      oppGK.y = clamp(oppGK.y + oppGK.vy * dt, GOAL_Y1 + 10, GOAL_Y2 - 10);
    }

    this.updateBallPhysics(dt, false);

    this.phaseTimer -= dt;
    if (this.phaseTimer <= 0 && this.penShotActive) {
      this.penShotActive = false;
      if (isShootout) {
        this.finishShootoutKick(false);
      } else {
        this.phase = 'PLAYING';
      }
    }
  }

  private updatePlayers(dt: number): void {
    const diff = DIFF_CONFIG[this.settings.difficulty];
    this.aiDecisionTimer -= dt;
    const allowAIKick = this.aiDecisionTimer <= 0;
    if (allowAIKick) this.aiDecisionTimer = 0.14;

    this.nextSwitchPlayer = this.findSwitchCandidate();

    // Determine closest chaser for AI team
    const awayChaser = this.getClosestFieldPlayer('away', this.ball.x, this.ball.y, true);
    const homeChaser = this.ball.owner?.team === 'away' ? this.controlledPlayer : null;

    for (const p of this.players) {
      if (p.kickAnim > 0) p.kickAnim -= dt;
      if (p.skillTimer > 0) p.skillTimer -= dt;
      if (p.diveTimer > 0) p.diveTimer -= dt;
      if (p.stunTimer > 0) {
        p.stunTimer -= dt;
        p.vx *= Math.pow(0.05, dt);
        p.vy *= Math.pow(0.05, dt);
        this.movePlayerBody(p, dt);
        continue;
      }

      if (p.tackleTimer > 0) {
        p.tackleTimer -= dt;
        p.vx *= Math.pow(0.18, dt);
        p.vy *= Math.pow(0.18, dt);
        this.movePlayerBody(p, dt);

        // Slide tackle hit detection
        if (this.ball.z < 22) {
          const dBall = dist(p.x, p.y, this.ball.x, this.ball.y);
          if (dBall < 32 && this.ball.owner?.team !== p.team) {
            this.stealBall(p, true);
          } else {
            // Check reckless foul on opponent player without ball contact
            for (const opp of this.players) {
              if (opp.team === p.team || opp.stunTimer > 0) continue;
              if (opp === this.ball.owner && dist(p.x, p.y, opp.x, opp.y) < 25 && dBall > 28) {
                const inBox = this.isInsidePenaltyBox(opp.x, opp.y, opp.team === 'home' ? 'home' : 'away');
                if (Math.random() < 0.38) {
                  if (p.team === 'home') this.stats.homeFouls++;
                  else this.stats.awayFouls++;
                  if (inBox) {
                    this.setupSetPiece('PENALTY', opp.team, this.getAttackDir(opp.team) === 1 ? PITCH_W - 155 : 155, PITCH_H / 2);
                  } else {
                    this.setupSetPiece('FREE_KICK', opp.team, opp.x, opp.y);
                  }
                  return;
                }
              }
            }
          }
        }
        continue;
      }

      if (p.isGK) {
        this.updateGoalkeeper(p, dt, diff.gkReact);
        continue;
      }

      // Controlled human player
      if (p === this.controlledPlayer && p.team === 'home') {
        const mv = this.getMoveVector();
        const sprint = this.isSprinting() && p.stamina > 0.08 && !this.chargingAction;
        const speedStat = 205 + (p.def.stats.vel - 65) * 2.15;
        const dribblePenalty = this.ball.owner === p ? 0.94 : 1.0;
        const maxSpeed = speedStat * (sprint ? 1.32 : 1.0) * dribblePenalty * (this.chargingAction ? 0.65 : 1.0);

        if (p.skillTimer <= 0) {
          const targetVx = mv.x * maxSpeed;
          const targetVy = mv.y * maxSpeed;
          const accel = 13;
          p.vx += (targetVx - p.vx) * Math.min(1, accel * dt);
          p.vy += (targetVy - p.vy) * Math.min(1, accel * dt);
        }

        if (mv.x !== 0 || mv.y !== 0) {
          p.angle = Math.atan2(mv.y, mv.x);
          if (sprint) p.stamina = Math.max(0.05, p.stamina - dt * 0.16);
          else p.stamina = Math.min(1, p.stamina + dt * 0.075);
        } else {
          p.stamina = Math.min(1, p.stamina + dt * 0.14);
        }

        this.movePlayerBody(p, dt);
        continue;
      }

      // AI player (both home teammates and away opponents)
      this.updateAIPlayer(p, dt, diff, p === awayChaser, p === homeChaser, allowAIKick);
    }

    // Soft player-to-player separation so they never stack
    for (let i = 0; i < this.players.length; i++) {
      for (let j = i + 1; j < this.players.length; j++) {
        const a = this.players[i];
        const b = this.players[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const minD = PLAYER_RADIUS * 2.05;
        if (d > 0.01 && d < minD) {
          const push = (minD - d) * 0.5;
          const nx = dx / d;
          const ny = dy / d;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
        }
      }
    }
  }

  private isInsidePenaltyBox(x: number, y: number, defendingTeam: 'home' | 'away'): boolean {
    const dir = this.getAttackDir(defendingTeam);
    const inY = y > PITCH_H * 0.22 && y < PITCH_H * 0.78;
    if (dir === 1) return x < 235 && inY;
    return x > PITCH_W - 235 && inY;
  }

  private updateGoalkeeper(gk: FieldPlayer, dt: number, react: number): void {
    const dir = this.getAttackDir(gk.team);
    const goalX = dir === 1 ? 26 : PITCH_W - 26;
    const targetX = goalX + (this.ball.x - goalX) * 0.04;
    const targetY = clamp(this.ball.y, GOAL_Y1 + 22, GOAL_Y2 - 22);

    const speed = 225 * (0.85 + react * 0.35);
    const dx = targetX - gk.x;
    const dy = targetY - gk.y;
    const d = Math.hypot(dx, dy);
    if (d > 3 && gk.diveTimer <= 0) {
      gk.vx = (dx / d) * Math.min(speed, d * 6);
      gk.vy = (dy / d) * Math.min(speed, d * 6);
    } else if (gk.diveTimer <= 0) {
      gk.vx *= 0.8;
      gk.vy *= 0.8;
    }

    gk.angle = Math.atan2(this.ball.y - gk.y, this.ball.x - gk.x);
    this.movePlayerBody(gk, dt);

    // GK catch / parry incoming ball
    const dBall = dist(gk.x, gk.y, this.ball.x, this.ball.y);
    const catchRange = gk.diveTimer > 0 ? 34 : 26;
    if (this.ball.owner === gk && this.kickCooldown <= 0) {
      // Distribute quickly to a teammate!
      this.executePass(gk, false);
      return;
    }

    if (
      this.ball.owner !== gk &&
      dBall < catchRange &&
      this.ball.z < 52 &&
      this.kickCooldown <= 0
    ) {
      const ballSpeed = Math.hypot(this.ball.vx, this.ball.vy);
      if (this.ball.isShot && ballSpeed > 440) {
        // Parry / acrobatic dive save!
        const parryAngle = dir === 1 ? (Math.random() - 0.5) * 1.1 : Math.PI + (Math.random() - 0.5) * 1.1;
        this.ball.vx = Math.cos(parryAngle) * 320;
        this.ball.vy = Math.sin(parryAngle) * 320;
        this.ball.vz = 110;
        this.ball.isShot = false;
        this.ball.owner = null;
        this.ball.lastTouchTeam = gk.team;
        this.ball.lastTouchPlayer = gk;
        gk.diveTimer = 0.48;
        gk.diveDirY = this.ball.vy >= 0 ? 1 : -1;
        this.kickCooldown = 0.35;
        stadiumAudio.playSave();
        this.showToast('DEFESAÇA!');
        this.spawnSpark(this.ball.x, this.ball.y, '#FFFFFF', 10);
      } else {
        this.ball.owner = gk;
        this.ball.vx = 0;
        this.ball.vy = 0;
        this.ball.vz = 0;
        this.ball.isShot = false;
        this.ball.lastTouchTeam = gk.team;
        this.ball.lastTouchPlayer = gk;
        this.kickCooldown = 0.55;
        stadiumAudio.playSave();
      }
    }
  }

  private updateAIPlayer(
    p: FieldPlayer,
    dt: number,
    diff: typeof DIFF_CONFIG['Profissional'],
    isAwayChaser: boolean,
    isHomeChaser: boolean,
    allowAIKick: boolean
  ): void {
    const dir = this.getAttackDir(p.team);
    const ballOwner = this.ball.owner;
    const teamHasBall = ballOwner?.team === p.team || (!ballOwner && this.ball.lastTouchTeam === p.team);
    const isAway = p.team === 'away';
    const baseSpeed = (182 + (p.def.stats.vel - 65) * 1.9) * (isAway ? diff.aiSpeed : 0.96);

    let targetX = p.x;
    let targetY = p.y;
    let wantSprint = false;

    // 1. This AI has the ball!
    if (ballOwner === p && isAway) {
      const oppGoalX = dir === 1 ? PITCH_W : 0;
      const distGoal = dist(p.x, p.y, oppGoalX, PITCH_H / 2);
      targetX = oppGoalX - dir * 70;
      targetY = PITCH_H / 2 + Math.sin(this.worldTime * 1.8 + p.index) * 90;
      wantSprint = true;

      if (allowAIKick && this.kickCooldown <= 0) {
        // Shoot when inside attacking range
        if (distGoal < 305 && Math.random() < 0.28 * diff.aiReaction) {
          this.executeShot(p, 0.55 + Math.random() * 0.35, Math.random() < 0.35, false);
          return;
        }
        // Check defender pressure for pass
        let pressed = false;
        for (const opp of this.players) {
          if (opp.team === p.team) continue;
          if (dist(opp.x, opp.y, p.x, p.y) < 88) {
            pressed = true;
            break;
          }
        }
        if ((pressed && Math.random() < 0.42 * diff.aiReaction) || Math.random() < 0.08) {
          this.executePass(p, Math.random() < 0.35);
          return;
        }
      }
    } else if (isAway && isAwayChaser && (!ballOwner || ballOwner.team === 'home')) {
      // Press ball carrier
      targetX = this.ball.x;
      targetY = this.ball.y;
      wantSprint = true;

      const dBall = dist(p.x, p.y, this.ball.x, this.ball.y);
      if (dBall < 32 && this.ball.z < 20 && Math.random() < 0.16 * diff.aggro) {
        this.stealBall(p, false);
      } else if (dBall < 85 && dBall > 45 && allowAIKick && Math.random() < 0.08 * diff.aggro) {
        this.attemptSlideTackle(p);
        return;
      }
    } else if (!ballOwner && dist(p.x, p.y, this.ball.x, this.ball.y) < 165 && !isHomeChaser) {
      targetX = this.ball.x;
      targetY = this.ball.y;
      wantSprint = true;
    } else {
      // Tactical formation positioning relative to ball & mentality
      const homePos = this.getFormationHomePos(p, dir);
      const mentalityShift = p.team === 'home' ? (this.mentality === 'OFE' ? 115 : this.mentality === 'DEF' ? -95 : 0) : 0;
      const ballRatioX = (this.ball.x - PITCH_W / 2) / (PITCH_W / 2);
      const ballShiftX = ballRatioX * (teamHasBall ? 245 : 195);
      const ballShiftY = (this.ball.y - PITCH_H / 2) * 0.28;

      targetX = clamp(homePos.x + ballShiftX + dir * mentalityShift, 60, PITCH_W - 60);
      targetY = clamp(homePos.y + ballShiftY, 55, PITCH_H - 55);

      // Forwards make overlapping runs when teammate has ball
      if (teamHasBall && (p.role === 'ATA' || p.role === 'PON') && ballOwner !== p) {
        targetX = clamp(targetX + dir * 100, 80, PITCH_W - 80);
      }
    }

    const dx = targetX - p.x;
    const dy = targetY - p.y;
    const d = Math.hypot(dx, dy);
    const maxS = baseSpeed * (wantSprint ? 1.15 : 0.92);

    if (d > 8) {
      const n = normalize(dx, dy);
      p.vx += (n.x * maxS - p.vx) * Math.min(1, 8.5 * dt);
      p.vy += (n.y * maxS - p.vy) * Math.min(1, 8.5 * dt);
      p.angle = Math.atan2(p.vy, p.vx);
    } else {
      p.vx *= Math.pow(0.08, dt);
      p.vy *= Math.pow(0.08, dt);
      p.angle = Math.atan2(this.ball.y - p.y, this.ball.x - p.x);
    }

    this.movePlayerBody(p, dt);
  }

  private movePlayerBody(p: FieldPlayer, dt: number): void {
    p.x = clamp(p.x + p.vx * dt, 16, PITCH_W - 16);
    p.y = clamp(p.y + p.vy * dt, 16, PITCH_H - 16);
    const spd = Math.hypot(p.vx, p.vy);
    if (spd > 15) {
      p.stride += dt * (spd * 0.055);
    }
  }

  private updateBallPhysics(dt: number, ignoreOutOfBounds: boolean): void {
    const isWet = this.settings.weather === 'Chuva';

    if (this.ball.owner) {
      const o = this.ball.owner;
      const pushDist = o.isGK ? 12 : 16 + Math.min(10, Math.hypot(o.vx, o.vy) * 0.025);
      const targetX = o.x + Math.cos(o.angle) * pushDist;
      const targetY = o.y + Math.sin(o.angle) * pushDist;
      this.ball.x += (targetX - this.ball.x) * Math.min(1, 18 * dt);
      this.ball.y += (targetY - this.ball.y) * Math.min(1, 18 * dt);
      this.ball.z = 0;
      this.ball.vx = o.vx;
      this.ball.vy = o.vy;
      this.ball.vz = 0;
      this.ball.rollAngle += Math.hypot(o.vx, o.vy) * dt * 0.14;
      return;
    }

    // Magnus curve spin
    if (Math.abs(this.ball.spin) > 0.05) {
      const speed = Math.hypot(this.ball.vx, this.ball.vy);
      if (speed > 80) {
        const perpX = -this.ball.vy / speed;
        const perpY = this.ball.vx / speed;
        this.ball.vx += perpX * this.ball.spin * 150 * dt;
        this.ball.vy += perpY * this.ball.spin * 150 * dt;
      }
      this.ball.spin *= Math.pow(0.45, dt);
    }

    this.ball.x += this.ball.vx * dt;
    this.ball.y += this.ball.vy * dt;
    this.ball.z += this.ball.vz * dt;
    this.ball.vz -= 760 * dt;

    // Ground bounce & friction
    if (this.ball.z <= 0) {
      this.ball.z = 0;
      if (Math.abs(this.ball.vz) > 45) {
        this.ball.vz = -this.ball.vz * 0.56;
        if (isWet) this.spawnSpark(this.ball.x, this.ball.y, '#BAE6FD', 4);
      } else {
        this.ball.vz = 0;
      }
      const friction = isWet ? 0.34 : 0.22;
      this.ball.vx *= Math.pow(friction, dt);
      this.ball.vy *= Math.pow(friction, dt);
    } else {
      // Air drag
      this.ball.vx *= Math.pow(0.76, dt);
      this.ball.vy *= Math.pow(0.76, dt);
    }

    const ballSpeed = Math.hypot(this.ball.vx, this.ball.vy);
    this.ball.rollAngle += ballSpeed * dt * 0.14;

    if (ballSpeed > 440 || this.ball.isShot) {
      this.trail.push({
        x: this.ball.x,
        y: this.ball.y,
        z: this.ball.z,
        alpha: 0.72,
        color: this.ball.isShot ? '#C8FF00' : '#FFFFFF',
      });
    }

    if (ignoreOutOfBounds) {
      this.ball.x = clamp(this.ball.x, -GOAL_DEPTH + 10, PITCH_W + GOAL_DEPTH - 10);
      if (this.ball.x < 0 || this.ball.x > PITCH_W) {
        this.ball.y = clamp(this.ball.y, GOAL_Y1 + 8, GOAL_Y2 - 8);
      }
      return;
    }

    // Player pickup / interception
    if (this.kickCooldown <= 0 && this.ball.z < 22) {
      for (const p of this.players) {
        if (p.stunTimer > 0) continue;
        if (p.isGK) continue; // handled in updateGoalkeeper
        if (this.passLockTimer > 0 && p === this.ball.lastTouchPlayer) continue;
        const d = dist(p.x, p.y, this.ball.x, this.ball.y);
        if (d < PLAYER_RADIUS + BALL_RADIUS + 4) {
          this.ball.owner = p;
          this.ball.isShot = false;
          this.ball.lastTouchTeam = p.team;
          this.ball.lastTouchPlayer = p;
          if (p.team === 'home') {
            this.controlledPlayer = p;
          }
          break;
        }
      }
    }

    // Goalpost collision
    const posts = [
      { x: 0, y: GOAL_Y1 },
      { x: 0, y: GOAL_Y2 },
      { x: PITCH_W, y: GOAL_Y1 },
      { x: PITCH_W, y: GOAL_Y2 },
    ];
    for (const post of posts) {
      const d = dist(this.ball.x, this.ball.y, post.x, post.y);
      if (d < 13 && this.ball.z < GOAL_HEIGHT_Z + 8) {
        const n = normalize(this.ball.x - post.x, this.ball.y - post.y);
        const spd = Math.max(240, ballSpeed * 0.72);
        this.ball.vx = n.x * spd;
        this.ball.vy = n.y * spd;
        this.ball.x = post.x + n.x * 14;
        this.ball.y = post.y + n.y * 14;
        this.ball.isShot = false;
        stadiumAudio.playPostClang();
        this.triggerShake(0.24, 7);
        this.showToast('NA TRAVE!');
        this.spawnSpark(post.x, post.y, '#FFFFFF', 14);
        return;
      }
    }

    // Goal check (Left & Right goals)
    const inGoalY = this.ball.y > GOAL_Y1 + 5 && this.ball.y < GOAL_Y2 - 5;
    const underCrossbar = this.ball.z < GOAL_HEIGHT_Z;

    if (this.ball.x < -BALL_RADIUS && inGoalY && underCrossbar) {
      const scoringTeam: 'home' | 'away' = this.getAttackDir('home') === -1 ? 'home' : 'away';
      this.netBulgeLeft = 36;
      this.netBulgeY = this.ball.y;
      this.scoreGoal(scoringTeam, this.phase === 'PENALTY' || this.phase === 'SHOOTOUT');
      return;
    }

    if (this.ball.x > PITCH_W + BALL_RADIUS && inGoalY && underCrossbar) {
      const scoringTeam: 'home' | 'away' = this.getAttackDir('home') === 1 ? 'home' : 'away';
      this.netBulgeRight = 36;
      this.netBulgeY = this.ball.y;
      this.scoreGoal(scoringTeam, this.phase === 'PENALTY' || this.phase === 'SHOOTOUT');
      return;
    }

    if (this.phase === 'SHOOTOUT') return;

    // Out of bounds: Touchline (Throw-in)
    if (this.ball.y < 0 || this.ball.y > PITCH_H) {
      const restartTeam = this.ball.lastTouchTeam === 'home' ? 'away' : 'home';
      const edgeY = this.ball.y < 0 ? 10 : PITCH_H - 10;
      this.setupSetPiece('THROW', restartTeam, clamp(this.ball.x, 40, PITCH_W - 40), edgeY);
      return;
    }

    // Out of bounds: Goal line (Corner or Goal Kick)
    if (this.ball.x < 0 || this.ball.x > PITCH_W) {
      const leftSide = this.ball.x < 0;
      const defendingTeam: 'home' | 'away' = leftSide
        ? this.getAttackDir('home') === 1 ? 'home' : 'away'
        : this.getAttackDir('home') === 1 ? 'away' : 'home';

      if (this.ball.lastTouchTeam === defendingTeam) {
        // Corner kick!
        const cx = leftSide ? 14 : PITCH_W - 14;
        const cy = this.ball.y < PITCH_H / 2 ? 14 : PITCH_H - 14;
        this.setupSetPiece('CORNER', defendingTeam === 'home' ? 'away' : 'home', cx, cy);
      } else {
        // Goal kick!
        const gx = leftSide ? 85 : PITCH_W - 85;
        this.setupSetPiece('GOAL_KICK', defendingTeam, gx, PITCH_H / 2);
      }
    }
  }

  private updatePossessionAndCrowd(): void {
    const owner = this.ball.owner;
    if (owner) {
      if (owner.team === 'home') this.stats.homePossessionFrames++;
      else this.stats.awayPossessionFrames++;
    } else if (this.ball.lastTouchTeam === 'home') {
      this.stats.homePossessionFrames++;
    } else {
      this.stats.awayPossessionFrames++;
    }

    const attackDist = Math.min(this.ball.x, PITCH_W - this.ball.x);
    const excitement = clamp(1 - attackDist / (PITCH_W * 0.42), 0, 1);
    stadiumAudio.setCrowdExcitement(excitement);
  }

  private updateCamera(dt: number): void {
    if (this.phase === 'SHOOTOUT') return;

    const targetX = this.ball.x + this.ball.vx * 0.14;
    const targetY = this.ball.y + this.ball.vy * 0.08;
    const targetZoom = this.phase === 'GOAL' ? 1.24 : this.phase === 'PENALTY' ? 1.22 : 1.02;

    this.camX += (targetX - this.camX) * Math.min(1, 5.2 * dt);
    this.camY += (targetY - this.camY) * Math.min(1, 4.6 * dt);
    this.camZoom += (targetZoom - this.camZoom) * Math.min(1, 3.2 * dt);
  }

  private emitHUD(): void {
    const min = this.getCurrentMinute();
    const displayClock =
      this.half === 1 && min >= 45
        ? `45+${Math.min(this.stoppageMinutes, min - 45)}'`
        : this.half === 2 && min >= 90
        ? `90+${Math.min(this.stoppageMinutes, min - 90)}'`
        : `${String(min).padStart(2, '0')}'`;

    const cp = this.controlledPlayer;
    this.onHUDUpdate({
      phase: this.phase,
      half: this.half,
      minute: min,
      stoppageMinutes: this.stoppageMinutes,
      displayClock,
      homeScore: this.homeScore,
      awayScore: this.awayScore,
      homePens: this.homePens,
      awayPens: this.awayPens,
      penRound: this.penRound,
      penTurn: this.penTurn,
      stats: { ...this.stats },
      goals: [...this.goals],
      bannerText: this.bannerText,
      bannerSub: this.bannerSub,
      bannerTeam: this.bannerTeam,
      toastText: this.toastText,
      mentality: this.mentality,
      activePlayerName: cp?.def.shortName ?? '',
      activePlayerNumber: cp?.def.number ?? 0,
      activePlayerStamina: cp?.stamina ?? 1,
      hasBall: this.ball.owner === cp,
      setPieceLabel:
        this.phase === 'PENALTY'
          ? 'PÊNALTI'
          : this.phase === 'SET_PIECE'
          ? this.setPieceType === 'CORNER'
            ? 'ESCANTEIO'
            : this.setPieceType === 'FREE_KICK'
            ? 'FALTA'
            : this.setPieceType === 'THROW'
            ? 'LATERAL'
            : 'TIRO DE META'
          : null,
    });
  }

  private render(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const targetW = Math.floor(rect.width * dpr);
    const targetH = Math.floor(rect.height * dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    const vw = rect.width;
    const vh = rect.height;

    // Outer stadium dark background
    ctx.fillStyle = this.settings.weather === 'Dia' ? '#16251B' : this.settings.weather === 'Pôr do Sol' ? '#1B1821' : '#090D12';
    ctx.fillRect(0, 0, vw, vh);

    // Responsive base scale so the tactical field view is wide & glorious
    const baseScale = Math.max(vw / 1480, vh / 860) * 0.94 * this.camZoom;
    const shakeX = this.shakeTimer > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
    const shakeY = this.shakeTimer > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;

    // Clamp camera view softly so we don't drift way off stadium
    const halfViewW = vw / (2 * baseScale);
    const halfViewH = vh / (2 * baseScale);
    const clampedCamX = clamp(this.camX, Math.min(PITCH_W / 2, halfViewW - 140), Math.max(PITCH_W / 2, PITCH_W - halfViewW + 140));
    const clampedCamY = clamp(this.camY, Math.min(PITCH_H / 2, halfViewH - 120), Math.max(PITCH_H / 2, PITCH_H - halfViewH + 120));

    ctx.translate(vw / 2 + shakeX, vh / 2 + shakeY);
    ctx.scale(baseScale, baseScale);
    ctx.translate(-clampedCamX, -clampedCamY);

    this.drawStadiumAndCrowd(ctx);
    this.drawPitch(ctx);
    this.drawAdBoards(ctx);
    this.drawGoalNets(ctx, 'back');

    // Penalty aim target guide
    if ((this.phase === 'PENALTY' && this.setPieceTeam === 'home' && !this.penShotActive) || (this.phase === 'SHOOTOUT' && this.penTurn === 'home' && !this.penShotActive)) {
      const dir = this.phase === 'SHOOTOUT' ? 1 : this.getAttackDir('home');
      const goalX = dir === 1 ? PITCH_W : 0;
      ctx.save();
      ctx.strokeStyle = 'rgba(200, 255, 0, 0.85)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(this.ball.x, this.ball.y);
      ctx.lineTo(goalX, this.penAimY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#C8FF00';
      ctx.beginPath();
      ctx.arc(goalX, this.penAimY, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Active / next switch ground rings before players
    this.drawPlayerIndicators(ctx);

    // Depth-sorted players + ball
    const renderItems: Array<{ y: number; draw: () => void }> = [];
    for (const p of this.players) {
      renderItems.push({ y: p.y, draw: () => this.drawPlayer(ctx, p) });
    }
    renderItems.push({ y: this.ball.y + 0.5, draw: () => this.drawBall(ctx) });
    renderItems.sort((a, b) => a.y - b.y);

    this.drawBallTrail(ctx);
    for (const item of renderItems) item.draw();

    this.drawGoalNets(ctx, 'front');
    this.drawParticles(ctx);
    this.drawWeatherLighting(ctx);

    ctx.restore();

    // Screen-space rain streaks
    if (this.settings.weather === 'Chuva') {
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.strokeStyle = 'rgba(210, 232, 255, 0.28)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (const r of this.rain) {
        const rx = (r.x / 1800) * vw;
        const ry = (r.y / 1100) * vh;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - r.len * 0.22, ry + r.len);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Goal flash overlay
    if (this.goalFlash > 0) {
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = `rgba(200, 255, 0, ${this.goalFlash * 0.14})`;
      ctx.fillRect(0, 0, vw, vh);
      ctx.restore();
    }

    // Broadcast tactical minimap radar (screen space)
    if (this.settings.showRadar) {
      ctx.save();
      ctx.scale(dpr, dpr);
      this.drawRadar(ctx, vw, vh);
      ctx.restore();
    }
  }

  private drawStadiumAndCrowd(ctx: CanvasRenderingContext2D): void {
    // Concrete stadium bowl surround
    ctx.fillStyle = '#11161E';
    ctx.fillRect(-200, -190, PITCH_W + 400, PITCH_H + 380);

    // Track/apron around pitch
    ctx.fillStyle = this.settings.weather === 'Dia' ? '#1E3A24' : '#132619';
    ctx.fillRect(-68, -62, PITCH_W + 136, PITCH_H + 124);

    // Crowd dots with gentle bounce
    const excited = this.phase === 'GOAL' ? 1 : 0.25;
    for (const c of this.crowd) {
      const bounce = Math.sin(this.worldTime * (excited > 0.5 ? 11 : 2.8) + c.phase) * (excited > 0.5 ? 3.5 : 0.8);
      ctx.fillStyle = c.color;
      ctx.fillRect(c.x - c.size / 2, c.y + bounce - c.size / 2, c.size, c.size * 1.15);
    }
  }

  private drawAdBoards(ctx: CanvasRenderingContext2D): void {
    const st = this.customStadium;
    const ledColor = st?.accentColor ?? '#4ADE80';
    const flash = this.phase === 'GOAL' && Math.floor(this.worldTime * 8) % 2 === 0;
    const arenaTitle = st ? st.name.toUpperCase() : 'FC 27 ARENA';
    const drawStrip = (x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = flash ? ledColor : '#0B1A14';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = flash ? '#0E1319' : ledColor;
      ctx.lineWidth = st && st.boardsLevel >= 3 ? 2.5 : 1.8;
      ctx.strokeRect(x, y, w, h);

      ctx.font = '800 13px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = flash ? '#0B0E11' : ledColor;
      const labels = [
        'ULTIMATE TEAM',
        `${this.homeClub.shortName} × ${this.awayClub.shortName}`,
        arenaTitle,
        'ULTIMATE TEAM',
        'FC 27',
      ];
      const segW = w / labels.length;
      for (let i = 0; i < labels.length; i++) {
        ctx.fillText(labels[i], x + segW * (i + 0.5), y + h / 2);
      }
    };

    // Top & bottom glowing LED ribbons
    drawStrip(0, -48, PITCH_W, 20);
    drawStrip(0, PITCH_H + 28, PITCH_W, 20);

    // Side glowing goal-line perimeter boards (wrap-around FUT stadium look)
    const drawSide = (x: number, label: string) => {
      ctx.fillStyle = flash ? ledColor : '#0B1A14';
      ctx.fillRect(x, -26, 16, PITCH_H + 52);
      ctx.strokeStyle = flash ? '#0E1319' : ledColor;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x, -26, 16, PITCH_H + 52);
      ctx.save();
      ctx.translate(x + 8, PITCH_H / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.font = '800 11px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = flash ? '#0B0E11' : ledColor;
      ctx.fillText(label, 0, 0);
      ctx.restore();
    };
    drawSide(-62, 'ULTIMATE TEAM · FUT · ULTIMATE TEAM');
    drawSide(PITCH_W + 46, 'ULTIMATE TEAM · FUT · ULTIMATE TEAM');
  }

  private drawPitch(ctx: CanvasRenderingContext2D): void {
    const st = this.customStadium;
    const stripeCount = 14;
    const stripeW = PITCH_W / stripeCount;

    const grassA = this.settings.weather === 'Dia' ? '#238239' : this.settings.weather === 'Pôr do Sol' ? '#1E6E33' : this.settings.weather === 'Chuva' ? '#165229' : st && st.turfLevel >= 4 ? '#1E823C' : '#1B6B33';
    const grassB = this.settings.weather === 'Dia' ? '#1E7533' : this.settings.weather === 'Pôr do Sol' ? '#1A622E' : this.settings.weather === 'Chuva' ? '#134723' : st && st.turfLevel >= 4 ? '#187032' : '#175E2D';

    ctx.fillStyle = grassA;
    ctx.fillRect(0, 0, PITCH_W, PITCH_H);

    if (!st || st.pitchPattern === 'stripes') {
      for (let i = 0; i < stripeCount; i++) {
        if (i % 2 === 1) {
          ctx.fillStyle = grassB;
          ctx.fillRect(i * stripeW, 0, stripeW + 1, PITCH_H);
        }
      }
    } else if (st.pitchPattern === 'checkers') {
      const rows = 8;
      const cellH = PITCH_H / rows;
      for (let c = 0; c < stripeCount; c++) {
        for (let r = 0; r < rows; r++) {
          if ((c + r) % 2 === 1) {
            ctx.fillStyle = grassB;
            ctx.fillRect(c * stripeW, r * cellH, stripeW + 1, cellH + 1);
          }
        }
      }
    }

    // Subtle horizontal lawn sheen bands
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let r = 0; r < 6; r++) {
      if (r % 2 === 0) ctx.fillRect(0, r * (PITCH_H / 6), PITCH_W, PITCH_H / 6);
    }

    // Regulation white chalk lines
    ctx.strokeStyle = 'rgba(245, 250, 245, 0.86)';
    ctx.lineWidth = 3;

    // Outer boundary
    ctx.strokeRect(0, 0, PITCH_W, PITCH_H);

    // Halfway line
    ctx.beginPath();
    ctx.moveTo(PITCH_W / 2, 0);
    ctx.lineTo(PITCH_W / 2, PITCH_H);
    ctx.stroke();

    // Center circle & spot
    ctx.beginPath();
    ctx.arc(PITCH_W / 2, PITCH_H / 2, 108, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#F5FAF5';
    ctx.beginPath();
    ctx.arc(PITCH_W / 2, PITCH_H / 2, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Penalty boxes (left & right)
    const boxW = 228;
    const boxH = 470;
    const boxY = (PITCH_H - boxH) / 2;
    const sixW = 78;
    const sixH = 248;
    const sixY = (PITCH_H - sixH) / 2;

    // Left
    ctx.strokeRect(0, boxY, boxW, boxH);
    ctx.strokeRect(0, sixY, sixW, sixH);
    ctx.beginPath();
    ctx.arc(155, PITCH_H / 2, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(155, PITCH_H / 2, 102, -0.68, 0.68);
    ctx.stroke();

    // Right
    ctx.strokeRect(PITCH_W - boxW, boxY, boxW, boxH);
    ctx.strokeRect(PITCH_W - sixW, sixY, sixW, sixH);
    ctx.beginPath();
    ctx.arc(PITCH_W - 155, PITCH_H / 2, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(PITCH_W - 155, PITCH_H / 2, 102, Math.PI - 0.68, Math.PI + 0.68);
    ctx.stroke();

    // Corner arcs & waving flags
    const corners: Array<[number, number, number, number]> = [
      [0, 0, 0, Math.PI / 2],
      [PITCH_W, 0, Math.PI / 2, Math.PI],
      [PITCH_W, PITCH_H, Math.PI, Math.PI * 1.5],
      [0, PITCH_H, Math.PI * 1.5, Math.PI * 2],
    ];
    for (const [cx, cy, a1, a2] of corners) {
      ctx.beginPath();
      ctx.arc(cx, cy, 18, a1, a2);
      ctx.stroke();
      const wave = Math.sin(this.worldTime * 5 + cx + cy) * 4;
      ctx.fillStyle = '#C8FF00';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx, cy - 20);
      ctx.lineTo(cx + 12 + wave, cy - 15);
      ctx.lineTo(cx, cy - 10);
      ctx.fill();
    }
  }

  private drawGoalNets(ctx: CanvasRenderingContext2D, layer: 'back' | 'front'): void {
    const drawGoal = (isLeft: boolean) => {
      const gx = isLeft ? 0 : PITCH_W;
      const dir = isLeft ? -1 : 1;
      const bulge = isLeft ? this.netBulgeLeft : this.netBulgeRight;
      const depth = GOAL_DEPTH;

      if (layer === 'back') {
        // Soft ground shadow inside goal
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(isLeft ? -depth : gx, GOAL_Y1, depth, GOAL_H);

        // Net mesh lines with dynamic bulge!
        ctx.strokeStyle = 'rgba(240, 245, 250, 0.34)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        const rows = 10;
        for (let i = 0; i <= rows; i++) {
          const y = GOAL_Y1 + (GOAL_H / rows) * i;
          const distBulge = Math.max(0, 1 - Math.abs(y - this.netBulgeY) / 80);
          ctx.moveTo(gx, y);
          ctx.lineTo(gx + dir * (depth + bulge * distBulge), y);
        }
        const cols = 4;
        for (let c = 1; c <= cols; c++) {
          const xBase = gx + dir * (depth / cols) * c;
          ctx.moveTo(xBase, GOAL_Y1);
          for (let i = 1; i <= rows; i++) {
            const y = GOAL_Y1 + (GOAL_H / rows) * i;
            const distBulge = Math.max(0, 1 - Math.abs(y - this.netBulgeY) / 80);
            const offset = dir * bulge * distBulge * (c / cols);
            ctx.lineTo(xBase + offset, y);
          }
        }
        ctx.stroke();
      } else {
        // Rear red/orange stanchion support bars (authentic FUT goal look)
        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(gx + dir * depth, GOAL_Y1);
        ctx.lineTo(gx + dir * depth, GOAL_Y2);
        ctx.stroke();

        // Crisp 3D white frame posts & crossbar
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(gx, GOAL_Y1);
        ctx.lineTo(gx + dir * depth, GOAL_Y1);
        ctx.moveTo(gx, GOAL_Y2);
        ctx.lineTo(gx + dir * depth, GOAL_Y2);
        ctx.moveTo(gx, GOAL_Y1);
        ctx.lineTo(gx, GOAL_Y2);
        ctx.stroke();
      }
    };
    drawGoal(true);
    drawGoal(false);
  }

  private drawPlayerIndicators(ctx: CanvasRenderingContext2D): void {
    // Next switch hollow ring
    const ns = this.nextSwitchPlayer;
    if (ns && ns !== this.controlledPlayer && this.ball.owner?.team !== 'home') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.ellipse(ns.x, ns.y + 4, 21, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Controlled FC 27 volt-lime ring + aim arrow + power gauge
    const cp = this.controlledPlayer;
    if (!cp) return;
    ctx.save();
    ctx.strokeStyle = '#C8FF00';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cp.x, cp.y + 4, 23, 14, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Directional aim chevron
    const mv = this.getMoveVector();
    const ang = mv.x !== 0 || mv.y !== 0 ? Math.atan2(mv.y, mv.x) : cp.angle;

    // Smart pass target preview when carrying the ball
    if (this.ball.owner === cp && cp.team === 'home' && this.phase === 'PLAYING' && !this.chargingAction) {
      const target = this.findPassTarget(cp, mv.x, mv.y, false);
      if (target) {
        ctx.save();
        ctx.strokeStyle = 'rgba(200, 255, 0, 0.34)';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(cp.x, cp.y + 4);
        ctx.lineTo(target.x, target.y + 4);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(200, 255, 0, 0.65)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(target.x, target.y + 4, 20, 12, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    const ax = cp.x + Math.cos(ang) * 29;
    const ay = cp.y + 4 + Math.sin(ang) * 19;
    ctx.fillStyle = '#C8FF00';
    ctx.beginPath();
    ctx.arc(ax, ay, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Floating overhead cursor chevron (iconic FC triangle)
    const bob = Math.sin(this.worldTime * 6) * 2;
    ctx.fillStyle = '#C8FF00';
    ctx.beginPath();
    ctx.moveTo(cp.x, cp.y - 26 + bob);
    ctx.lineTo(cp.x - 6, cp.y - 34 + bob);
    ctx.lineTo(cp.x + 6, cp.y - 34 + bob);
    ctx.closePath();
    ctx.fill();

    // Power shot / timed finishing arc + directional aim guide!
    if (this.chargingAction) {
      const startA = -Math.PI * 0.85;
      const totalA = Math.PI * 1.7;
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.beginPath();
      ctx.arc(cp.x, cp.y + 2, 34, startA, startA + totalA);
      ctx.stroke();

      const inSweet = this.chargeValue >= 0.68 && this.chargeValue <= 0.85;
      const gaugeColor = inSweet ? '#C8FF00' : this.chargeValue > 0.85 ? '#EF4444' : '#FACC15';
      ctx.strokeStyle = gaugeColor;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y + 2, 34, startA, startA + totalA * this.chargeValue);
      ctx.stroke();

      if ((this.chargingAction === 'SHOT' || this.chargingAction === 'FINESSE') && cp.team === 'home') {
        const attackDir = this.getAttackDir(cp.team);
        const goalX = attackDir === 1 ? PITCH_W : 0;
        let aimY = PITCH_H / 2 + (cp.y < PITCH_H / 2 ? 42 : -42);
        if (mv.y < -0.2) aimY = GOAL_Y1 + 26;
        else if (mv.y > 0.2) aimY = GOAL_Y2 - 26;
        const shotAng = Math.atan2(aimY - cp.y, goalX - cp.x);
        const len = 58 + this.chargeValue * 62;
        const ex = cp.x + Math.cos(shotAng) * len;
        const ey = cp.y + 2 + Math.sin(shotAng) * len * 0.78;

        ctx.save();
        ctx.strokeStyle = gaugeColor;
        ctx.globalAlpha = 0.82;
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(cp.x + Math.cos(shotAng) * 26, cp.y + 2 + Math.sin(shotAng) * 20);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.setLineDash([]);

        const headAng = Math.atan2(ey - (cp.y + 2), ex - cp.x);
        ctx.fillStyle = gaugeColor;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - Math.cos(headAng - 0.5) * 10, ey - Math.sin(headAng - 0.5) * 10);
        ctx.lineTo(ex - Math.cos(headAng + 0.5) * 10, ey - Math.sin(headAng + 0.5) * 10);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (cp.stamina < 0.85) {
      // Subtle stamina bar under controlled player
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(cp.x - 16, cp.y + 18, 32, 4);
      ctx.fillStyle = cp.stamina > 0.35 ? '#C8FF00' : '#EF4444';
      ctx.fillRect(cp.x - 16, cp.y + 18, 32 * cp.stamina, 4);
    }

    ctx.restore();
  }

  private drawPlayer(ctx: CanvasRenderingContext2D, p: FieldPlayer): void {
    const club = p.team === 'home' ? this.homeClub : this.awayClub;
    const kit = club.kit;
    const jersey = p.isGK ? kit.gk : kit.primary;

    ctx.save();
    ctx.translate(p.x, p.y);

    // Grounded elliptical shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 7, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Skill burst glow
    if (p.skillTimer > 0) {
      ctx.strokeStyle = 'rgba(200, 255, 0, 0.7)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Slide tackle / GK dive tilt
    if (p.tackleTimer > 0 || p.diveTimer > 0) {
      ctx.rotate(p.diveTimer > 0 ? p.diveDirY * 0.85 : p.angle);
      ctx.scale(1.18, 0.78);
    }

    // Animated legs/stride
    const spd = Math.hypot(p.vx, p.vy);
    const legSwing = spd > 20 ? Math.sin(p.stride) * 6 : 0;
    ctx.fillStyle = kit.socks;
    ctx.beginPath();
    ctx.arc(-5, 3 + legSwing * 0.5, 3.6, 0, Math.PI * 2);
    ctx.arc(5, 3 - legSwing * 0.5, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Jersey torso
    ctx.fillStyle = jersey;
    ctx.beginPath();
    ctx.ellipse(0, -4, 12.5, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Kit pattern details
    if (!p.isGK && kit.pattern === 'stripes') {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, -4, 12, 9, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = kit.secondary;
      ctx.fillRect(-5, -15, 4, 24);
      ctx.fillRect(3, -15, 4, 24);
      ctx.restore();
    } else if (!p.isGK && kit.pattern === 'halves') {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, -4, 12, 9, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = kit.secondary;
      ctx.fillRect(0, -15, 14, 24);
      ctx.restore();
    } else if (!p.isGK && kit.pattern === 'sash') {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, -4, 12, 9, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = kit.secondary;
      ctx.fillRect(-3, -15, 6, 24);
      ctx.restore();
    } else if (!p.isGK && kit.pattern === 'hoops') {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, -4, 12, 9, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = kit.secondary;
      ctx.fillRect(-14, -7, 28, 4.5);
      ctx.restore();
    }

    // Outline for crisp pitch separation
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, -4, 12.5, 9.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // GK gloves
    if (p.isGK) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-11, -3, 3.2, 0, Math.PI * 2);
      ctx.arc(11, -3, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Head & Hair
    ctx.fillStyle = p.def.skin;
    ctx.beginPath();
    ctx.arc(Math.cos(p.angle) * 2, -13, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.def.hair;
    ctx.beginPath();
    ctx.arc(Math.cos(p.angle) * 2, -15, 5.2, Math.PI, Math.PI * 2);
    ctx.fill();

    // Shirt number micro-label on torso
    ctx.fillStyle = p.isGK ? '#0B0E11' : kit.text;
    ctx.font = '700 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.def.number), 0, -2.5);

    // Subtle name tag on active player
    if (p === this.controlledPlayer && p.team === 'home') {
      ctx.font = '700 10px "Barlow Condensed", sans-serif';
      ctx.fillStyle = 'rgba(11,14,17,0.72)';
      const label = p.def.shortName;
      const tw = ctx.measureText(label).width + 10;
      ctx.fillRect(-tw / 2, 19, tw, 13);
      ctx.fillStyle = '#F4F6F8';
      ctx.fillText(label, 0, 25.5);
    }

    ctx.restore();
  }

  private drawBallTrail(ctx: CanvasRenderingContext2D): void {
    const len = this.trail.length;
    if (len < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < len; i++) {
      const prev = this.trail[i - 1];
      const curr = this.trail[i];
      const progress = i / len;
      ctx.globalAlpha = curr.alpha * 0.55 * progress;
      ctx.strokeStyle = curr.color;
      ctx.lineWidth = Math.max(1.5, BALL_RADIUS * 1.9 * progress * curr.alpha);
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y - prev.z * 0.6);
      ctx.lineTo(curr.x, curr.y - curr.z * 0.6);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawBall(ctx: CanvasRenderingContext2D): void {
    const b = this.ball;
    const visualScale = 1 + Math.min(0.65, b.z / 170);
    const drawY = b.y - b.z * 0.62;

    // Aerial landing guide ring when ball is high in the air
    if (b.z > 28 && !b.owner) {
      const ringAlpha = clamp((b.z - 28) / 110, 0.18, 0.55);
      const ringR = clamp(12 + b.z * 0.08, 12, 24);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 255, 255, ${ringAlpha})`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.ellipse(b.x, b.y + 4, ringR, ringR * 0.58, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Ground shadow
    ctx.fillStyle = `rgba(0,0,0,${clamp(0.38 - b.z / 420, 0.12, 0.38)})`;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 4, BALL_RADIUS * 1.15, BALL_RADIUS * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp soccer ball body
    ctx.save();
    ctx.translate(b.x, drawY);
    ctx.scale(visualScale, visualScale);
    ctx.rotate(b.rollAngle);

    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(0, 0, BALL_RADIUS, 0, Math.PI * 2);
    ctx.fill();

    // Modern FC geometric panel stripes
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(0, 0, 2.7, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 5.2, Math.sin(a) * 5.2, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, BALL_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const pt of this.particles) {
      ctx.save();
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.z * 0.5 - pt.size / 2, pt.size, pt.size);
      ctx.restore();
    }
  }

  private drawWeatherLighting(ctx: CanvasRenderingContext2D): void {
    if (this.settings.weather === 'Pôr do Sol') {
      const grad = ctx.createLinearGradient(0, 0, PITCH_W, PITCH_H);
      grad.addColorStop(0, 'rgba(255, 132, 48, 0.14)');
      grad.addColorStop(0.5, 'rgba(255, 190, 100, 0.04)');
      grad.addColorStop(1, 'rgba(24, 16, 48, 0.22)');
      ctx.fillStyle = grad;
      ctx.fillRect(-100, -100, PITCH_W + 200, PITCH_H + 200);
    } else if (this.settings.weather === 'Noite') {
      const lightAlpha = this.customStadium ? 0.06 + this.customStadium.lightsLevel * 0.032 : 0.1;
      const corners = [
        [0, 0],
        [PITCH_W, 0],
        [0, PITCH_H],
        [PITCH_W, PITCH_H],
      ];
      for (const [cx, cy] of corners) {
        const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, this.customStadium ? 520 + this.customStadium.lightsLevel * 90 : 620);
        g.addColorStop(0, `rgba(220, 240, 255, ${lightAlpha})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(-100, -100, PITCH_W + 200, PITCH_H + 200);
      }
    } else if (this.settings.weather === 'Chuva') {
      ctx.fillStyle = 'rgba(15, 28, 46, 0.22)';
      ctx.fillRect(-100, -100, PITCH_W + 200, PITCH_H + 200);

      // Animated diagonal rain streaks across the pitch
      ctx.save();
      ctx.strokeStyle = 'rgba(205, 230, 255, 0.28)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      const spanW = PITCH_W + 220;
      const spanH = PITCH_H + 220;
      const speedY = 640;
      const speedX = -150;
      const t = this.worldTime;
      for (let i = 0; i < 95; i++) {
        const seedX = (i * 197.3) % spanW;
        const seedY = (i * 113.7) % spanH;
        const rx = (((seedX + t * speedX) % spanW) + spanW) % spanW - 110;
        const ry = (((seedY + t * speedY) % spanH) + spanH) % spanH - 110;
        const streakLen = 14 + (i % 5) * 3.5;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - streakLen * 0.24, ry + streakLen);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawRadar(ctx: CanvasRenderingContext2D, vw: number, vh: number): void {
    const rw = vw < 640 ? 148 : 204;
    const rh = rw * (PITCH_H / PITCH_W);
    const rx = (vw - rw) / 2;
    const ry = vh - rh - 14;

    ctx.save();
    ctx.fillStyle = 'rgba(8, 12, 16, 0.56)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.lineWidth = 1;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.strokeRect(rx, ry, rw, rh);

    // Pitch outline lines & penalty boxes on radar (clean EA FC style)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.moveTo(rx + rw / 2, ry);
    ctx.lineTo(rx + rw / 2, ry + rh);
    ctx.stroke();
    ctx.strokeRect(rx, ry + rh * 0.22, rw * 0.16, rh * 0.56);
    ctx.strokeRect(rx + rw * 0.84, ry + rh * 0.22, rw * 0.16, rh * 0.56);
    ctx.beginPath();
    ctx.arc(rx + rw / 2, ry + rh / 2, rh * 0.14, 0, Math.PI * 2);
    ctx.stroke();

    // Players
    for (const p of this.players) {
      const px = rx + (p.x / PITCH_W) * rw;
      const py = ry + (p.y / PITCH_H) * rh;
      const isCtrl = p === this.controlledPlayer;
      ctx.fillStyle = p.team === 'home' ? (isCtrl ? '#C8FF00' : this.homeClub.kit.primary) : this.awayClub.kit.primary;
      ctx.beginPath();
      ctx.arc(px, py, isCtrl ? 4 : 2.9, 0, Math.PI * 2);
      ctx.fill();
      if (isCtrl) {
        ctx.strokeStyle = '#0B0E11';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Ball
    const bx = rx + (this.ball.x / PITCH_W) * rw;
    const by = ry + (this.ball.y / PITCH_H) * rh;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
