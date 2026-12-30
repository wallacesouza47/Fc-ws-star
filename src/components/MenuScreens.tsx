import { useState } from 'react';
import { ChevronRight, Trophy, Play, RotateCcw, ArrowLeftRight } from 'lucide-react';
import { CLUBS, FORMATION_LAYOUTS, getClubById } from '../game/data';
import {
  CareerStorage,
  CopaState,
  Difficulty,
  FormationId,
  MatchSettings,
  ScreenMode,
  WeatherTime,
} from '../game/types';
import { ClubCrest } from './ClubCrest';
import { PlayerCard } from './PlayerCard';

const HERO_STADIUM_IMG = '/src/assets/images/fc27_hero_stadium_1798599999646.jpg';
const PITCH_BALL_IMG = '/src/assets/images/fc27_pitch_ball_1798599999937.jpg';
const CAREER_MODE_IMG = '/src/assets/images/fc27_mode_career_1798600001048.jpg';

const DIFFICULTIES: Difficulty[] = ['Iniciante', 'Profissional', 'Internacional', 'Lendário'];
const WEATHERS: WeatherTime[] = ['Noite', 'Pôr do Sol', 'Dia', 'Chuva'];
const DURATIONS: Array<{ label: string; sec: number }> = [
  { label: '2 min', sec: 60 },
  { label: '3 min', sec: 90 },
  { label: '4 min', sec: 120 },
  { label: '6 min', sec: 180 },
];
const FORMATIONS: FormationId[] = ['4-3-3', '4-4-2', '4-2-3-1', '3-5-2', '5-3-2'];

interface TopNavProps {
  mode: ScreenMode;
  onNavigate: (m: ScreenMode) => void;
  onQuickPlay: () => void;
}

export function TopNav({ mode, onNavigate, onQuickPlay }: TopNavProps) {
  const links: Array<{ id: ScreenMode; label: string }> = [
    { id: 'TITLE', label: 'Início' },
    { id: 'UT', label: 'Ultimate Team' },
    { id: 'TEAM_SELECT', label: 'Amistoso' },
    { id: 'COPA', label: 'Copa' },
    { id: 'HISTORY', label: 'Histórico' },
  ];

  return (
    <header className="relative z-20 flex items-center justify-between gap-8 px-6 md:px-10 py-4 bg-[#0B0E11]/88 border-b border-white/10 backdrop-blur-md">
      {/* Zone 1: Single wordmark */}
      <button
        type="button"
        onClick={() => onNavigate('TITLE')}
        className="font-display text-2xl font-extrabold italic tracking-tight text-white whitespace-nowrap shrink-0"
      >
        FC <span className="text-[#C8FF00]">27</span>
      </button>

      {/* Zone 2: 5 concise single-line nav links */}
      <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
        {links.map((item) => {
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                active ? 'text-[#C8FF00]' : 'text-[#A6B0BE] hover:text-white'
              }`}
            >
              {item.label}
              {active && <span className="absolute left-0 right-0 -bottom-[17px] h-0.5 bg-[#C8FF00]" />}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: 1 primary action */}
      <button
        type="button"
        onClick={onQuickPlay}
        className="fc-slant px-5 py-2 bg-[#C8FF00] text-[#0B0E11] font-display text-base font-extrabold tracking-wide hover:bg-[#D8FF45] transition-colors whitespace-nowrap shrink-0"
      >
        Jogar agora
      </button>
    </header>
  );
}

interface HomeHubProps {
  career: CareerStorage;
  onNavigate: (m: ScreenMode) => void;
  onQuickPlay: () => void;
}

export function HomeHub({ career, onNavigate, onQuickPlay }: HomeHubProps) {
  const homeClub = getClubById(career.settings.homeClubId);
  const awayClub = getClubById(career.settings.awayClubId);
  const wins = career.history.filter((h) => h.winner === 'home').length;

  return (
    <main className="relative flex-1 overflow-y-auto">
      {/* Full-bleed stadium backdrop with measured dark scrim */}
      <div className="absolute inset-0 z-0 overflow-hidden bg-[#0B0E11]">
        <img
          src={HERO_STADIUM_IMG}
          alt="Estádio iluminado à noite"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-42"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E11] via-[#0B0E11]/72 to-[#0B0E11]/55" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0E11] via-[#0B0E11]/60 to-transparent" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-6 md:px-10 py-10 md:py-14 flex flex-col gap-10">
        {/* Hero Asymmetric Focal Anchor */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <div className="text-xs font-medium tracking-wider text-[#C8FF00] mb-3">
              Temporada 2027 · 12 clubes e seleções · Modo Copa
            </div>
            <h1 className="font-display text-6xl sm:text-7xl lg:text-8xl font-extrabold italic leading-[0.9] tracking-tight text-white [text-wrap:balance]">
              O gramado é seu.
            </h1>
            <p className="mt-4 text-base text-[#C0C8D4] max-w-xl leading-relaxed">
              Passe em profundidade, finalização calibrada, drible rápido e disputa de pênaltis em
              uma experiência de futebol feita para resposta imediata no navegador.
            </p>

            {/* Primary CTA + Quick Match Preview */}
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onQuickPlay}
                className="fc-slant inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#C8FF00] text-[#0B0E11] font-display text-2xl font-extrabold tracking-wide hover:bg-[#D8FF45] transition-colors whitespace-nowrap"
              >
                <Play size={20} fill="currentColor" /> Partida rápida
              </button>
              <button
                type="button"
                onClick={() => onNavigate('UT')}
                className="inline-flex items-center gap-2 px-5 py-3.5 border border-[#C8FF00]/60 text-[#C8FF00] font-display text-xl font-bold tracking-wide hover:bg-[#C8FF00] hover:text-[#0B0E11] transition-colors whitespace-nowrap"
              >
                Ultimate Team <ChevronRight size={18} />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('TEAM_SELECT')}
                className="inline-flex items-center gap-2 px-5 py-3.5 border border-white/20 text-white font-display text-xl font-bold tracking-wide hover:border-white transition-colors whitespace-nowrap"
              >
                Amistoso
              </button>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#9BA6B5] font-mono-num">
              <span>{wins} vitórias registradas</span>
              <span aria-hidden="true">·</span>
              <span>{career.trophies} taças da Copa</span>
              <span aria-hidden="true">·</span>
              <span>{career.settings.difficulty}</span>
              <span aria-hidden="true">·</span>
              <span>Estádio {career.settings.weather}</span>
            </div>
          </div>

          {/* Right showcase card: Current quick matchup */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="relative h-full min-h-[280px] overflow-hidden border border-white/12 bg-[#121820] flex flex-col justify-end">
              <img
                src={PITCH_BALL_IMG}
                alt="Bola de futebol no gramado molhado"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E11] via-[#0B0E11]/60 to-transparent" />
              <div className="relative p-6">
                <div className="text-xs font-medium text-[#C8FF00] mb-3">
                  Confronto rápido configurado
                </div>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <ClubCrest club={homeClub} size={46} />
                    <div>
                      <div className="font-display text-xl font-extrabold text-white leading-none">
                        {homeClub.shortName}
                      </div>
                      <div className="font-mono-num text-xs text-[#9BA6B5] mt-1">
                        OVR {homeClub.ovr}
                      </div>
                    </div>
                  </div>
                  <span className="font-display text-xl font-bold text-[#6E7A8A]">×</span>
                  <div className="flex items-center gap-2.5">
                    <div className="text-right">
                      <div className="font-display text-xl font-extrabold text-white leading-none">
                        {awayClub.shortName}
                      </div>
                      <div className="font-mono-num text-xs text-[#9BA6B5] mt-1">
                        OVR {awayClub.ovr}
                      </div>
                    </div>
                    <ClubCrest club={awayClub} size={46} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Secondary Mode Selector Strip */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5 border-t border-white/10 pt-8">
          <button
            type="button"
            onClick={() => onNavigate('UT')}
            className="group bg-[#141D11] border border-[#C8FF00]/40 text-left h-48 flex flex-col justify-between p-5 hover:border-[#C8FF00] transition-colors"
          >
            <div className="text-xs text-[#C8FF00] font-medium font-mono-num">
              {(career.ut?.coins ?? 15000).toLocaleString('pt-BR')} moedas · Escolha sua liga
            </div>
            <div>
              <div className="font-display text-3xl font-extrabold text-white flex items-center justify-between">
                Ultimate Team <ChevronRight size={22} className="text-[#C8FF00]" />
              </div>
              <p className="text-xs text-[#CBD5E1] mt-1">
                Comece do zero com Bronze, Prata e Ouro, personalize tudo e busque Pelé, R9 e TOTY.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('COPA')}
            className="group relative overflow-hidden bg-[#121820] border border-white/10 text-left h-48 flex flex-col justify-end p-5 hover:border-[#C8FF00] transition-colors"
          >
            <img
              src={CAREER_MODE_IMG}
              alt="Treinador na beira do campo"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover object-top opacity-45 group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E11] via-[#0B0E11]/70 to-transparent" />
            <div className="relative">
              <div className="text-xs text-[#C8FF00] font-medium">Mata-mata · 8 clubes</div>
              <div className="font-display text-3xl font-extrabold text-white mt-0.5 flex items-center justify-between">
                Copa de Elite <ChevronRight size={22} className="text-[#C8FF00]" />
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('SQUAD')}
            className="group bg-[#121820] border border-white/10 text-left h-48 flex flex-col justify-between p-5 hover:border-[#C8FF00] transition-colors"
          >
            <div className="text-xs text-[#9BA6B5] font-medium">Prancheta · 5 formações</div>
            <div>
              <div className="font-display text-3xl font-extrabold text-white flex items-center justify-between">
                Elencos e táticas <ChevronRight size={22} className="text-[#C8FF00]" />
              </div>
              <p className="text-xs text-[#9BA6B5] mt-1">
                Explore os 11 titulares e atributos completos de cada clube.
              </p>
            </div>
          </button>
        </section>

        {/* Compact mobile nav bar links */}
        <div className="flex md:hidden flex-wrap gap-2 border-t border-white/10 pt-5">
          {(['UT', 'TEAM_SELECT', 'COPA', 'SQUAD', 'HISTORY'] as ScreenMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onNavigate(m)}
              className={`px-4 py-2 text-xs font-semibold border ${
                m === 'UT'
                  ? 'bg-[#C8FF00] text-[#0B0E11] border-[#C8FF00]'
                  : 'bg-[#161C24] border-white/10 text-white'
              }`}
            >
              {m === 'UT' ? 'UT' : m === 'TEAM_SELECT' ? 'Amistoso' : m === 'COPA' ? 'Copa' : m === 'SQUAD' ? 'Elencos' : 'Histórico'}
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}

interface TeamSelectProps {
  settings: MatchSettings;
  onUpdate: (partial: Partial<MatchSettings>) => void;
  onStartMatch: () => void;
}

export function TeamSelectScreen({ settings, onUpdate, onStartMatch }: TeamSelectProps) {
  const home = getClubById(settings.homeClubId);
  const away = getClubById(settings.awayClubId);

  const swapClubs = () => {
    onUpdate({
      homeClubId: away.id,
      awayClubId: home.id,
      homeFormation: away.defaultFormation,
      awayFormation: home.defaultFormation,
    });
  };

  return (
    <main className="flex-1 overflow-y-auto px-6 md:px-10 py-8">
      <div className="max-w-6xl mx-auto animate-fc-in">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <div className="text-xs text-[#C8FF00] font-medium">Partida amistosa</div>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-white tracking-tight mt-0.5">
              Escolha os clubes
            </h1>
          </div>
          <button
            type="button"
            onClick={onStartMatch}
            className="fc-slant inline-flex items-center justify-center gap-2 px-8 py-3 bg-[#C8FF00] text-[#0B0E11] font-display text-2xl font-extrabold tracking-wide hover:bg-[#D8FF45] transition-colors whitespace-nowrap"
          >
            <Play size={18} fill="currentColor" /> Entrar em campo
          </button>
        </div>

        {/* Face-off banner */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-11 gap-4 items-center bg-[#121820] border border-white/10 p-5">
          {/* Home */}
          <div className="md:col-span-5 flex items-center gap-4">
            <ClubCrest club={home} size={64} />
            <div className="flex-1 min-w-0">
              <div className="text-xs text-[#C8FF00] font-medium">Seu time</div>
              <div className="font-display text-3xl font-extrabold text-white truncate">{home.name}</div>
              <div className="mt-1 flex items-center gap-3 text-xs font-mono-num text-[#B8C2D0]">
                <span>ATA {home.att}</span>
                <span>MEI {home.mid}</span>
                <span>DEF {home.def}</span>
                <span className="text-[#C8FF00] font-bold">OVR {home.ovr}</span>
              </div>
            </div>
          </div>

          <div className="md:col-span-1 flex justify-center">
            <button
              type="button"
              onClick={swapClubs}
              className="h-10 w-10 flex items-center justify-center border border-white/15 text-[#CBD5E1] hover:text-[#C8FF00] hover:border-[#C8FF00] transition-colors"
              title="Inverter mandante e visitante"
            >
              <ArrowLeftRight size={16} />
            </button>
          </div>

          {/* Away */}
          <div className="md:col-span-5 flex items-center justify-end gap-4 text-right">
            <div className="flex-1 min-w-0">
              <div className="text-xs text-[#94A0B0] font-medium">Adversário</div>
              <div className="font-display text-3xl font-extrabold text-white truncate">{away.name}</div>
              <div className="mt-1 flex items-center justify-end gap-3 text-xs font-mono-num text-[#B8C2D0]">
                <span>ATA {away.att}</span>
                <span>MEI {away.mid}</span>
                <span>DEF {away.def}</span>
                <span className="text-white font-bold">OVR {away.ovr}</span>
              </div>
            </div>
            <ClubCrest club={away} size={64} />
          </div>
        </div>

        {/* Two club pickers */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h2 className="text-xs font-semibold text-[#C8FF00] mb-3">Selecionar seu time</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {CLUBS.map((club) => {
                const selected = club.id === settings.homeClubId;
                return (
                  <button
                    key={club.id}
                    type="button"
                    onClick={() =>
                      onUpdate({
                        homeClubId: club.id,
                        homeFormation: club.defaultFormation,
                        awayClubId: settings.awayClubId === club.id ? CLUBS.find((c) => c.id !== club.id)!.id : settings.awayClubId,
                      })
                    }
                    className={`flex items-center gap-2.5 p-3 border text-left transition-colors ${
                      selected
                        ? 'bg-[#192214] border-[#C8FF00]'
                        : 'bg-[#121820] border-white/10 hover:border-white/30'
                    }`}
                  >
                    <ClubCrest club={club} size={34} />
                    <div className="min-w-0">
                      <div className="font-display text-base font-bold text-white truncate leading-tight">
                        {club.name}
                      </div>
                      <div className="font-mono-num text-[11px] text-[#94A0B0]">OVR {club.ovr}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h2 className="text-xs font-semibold text-[#9BA6B5] mb-3">Selecionar adversário</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {CLUBS.map((club) => {
                const selected = club.id === settings.awayClubId;
                return (
                  <button
                    key={club.id}
                    type="button"
                    onClick={() =>
                      onUpdate({
                        awayClubId: club.id,
                        awayFormation: club.defaultFormation,
                        homeClubId: settings.homeClubId === club.id ? CLUBS.find((c) => c.id !== club.id)!.id : settings.homeClubId,
                      })
                    }
                    className={`flex items-center gap-2.5 p-3 border text-left transition-colors ${
                      selected
                        ? 'bg-[#1C2430] border-white'
                        : 'bg-[#121820] border-white/10 hover:border-white/30'
                    }`}
                  >
                    <ClubCrest club={club} size={34} />
                    <div className="min-w-0">
                      <div className="font-display text-base font-bold text-white truncate leading-tight">
                        {club.name}
                      </div>
                      <div className="font-mono-num text-[11px] text-[#94A0B0]">OVR {club.ovr}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Match options strip */}
        <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 border-t border-white/10 pt-6">
          <div>
            <label className="block text-xs font-medium text-[#94A0B0] mb-2">Dificuldade</label>
            <div className="grid grid-cols-2 gap-1.5">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onUpdate({ difficulty: d })}
                  className={`py-2 px-2 text-xs font-semibold border transition-colors ${
                    settings.difficulty === d
                      ? 'bg-[#C8FF00] text-[#0B0E11] border-[#C8FF00]'
                      : 'bg-[#121820] text-[#CBD5E1] border-white/10 hover:border-white/30'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A0B0] mb-2">Duração total</label>
            <div className="grid grid-cols-2 gap-1.5">
              {DURATIONS.map((item) => (
                <button
                  key={item.sec}
                  type="button"
                  onClick={() => onUpdate({ halfDurationSec: item.sec })}
                  className={`py-2 px-2 text-xs font-mono-num font-bold border transition-colors ${
                    settings.halfDurationSec === item.sec
                      ? 'bg-[#C8FF00] text-[#0B0E11] border-[#C8FF00]'
                      : 'bg-[#121820] text-[#CBD5E1] border-white/10 hover:border-white/30'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A0B0] mb-2">Clima e horário</label>
            <div className="grid grid-cols-2 gap-1.5">
              {WEATHERS.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => onUpdate({ weather: w })}
                  className={`py-2 px-2 text-xs font-semibold border transition-colors ${
                    settings.weather === w
                      ? 'bg-[#C8FF00] text-[#0B0E11] border-[#C8FF00]'
                      : 'bg-[#121820] text-[#CBD5E1] border-white/10 hover:border-white/30'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A0B0] mb-2">Sua formação</label>
            <div className="grid grid-cols-3 gap-1.5">
              {FORMATIONS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => onUpdate({ homeFormation: f })}
                  className={`py-2 px-1 text-xs font-mono-num font-bold border transition-colors ${
                    settings.homeFormation === f
                      ? 'bg-[#C8FF00] text-[#0B0E11] border-[#C8FF00]'
                      : 'bg-[#121820] text-[#CBD5E1] border-white/10 hover:border-white/30'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

interface SquadScreenProps {
  selectedClubId: string;
  formation: FormationId;
  onSelectClub: (clubId: string) => void;
  onChangeFormation: (f: FormationId) => void;
  onPlayWithClub: (clubId: string) => void;
}

export function SquadScreen({
  selectedClubId,
  formation,
  onSelectClub,
  onChangeFormation,
  onPlayWithClub,
}: SquadScreenProps) {
  const club = getClubById(selectedClubId);
  const [selectedIdx, setSelectedIdx] = useState(9);
  const layout = FORMATION_LAYOUTS[formation];
  const activePlayer = club.players[selectedIdx] ?? club.players[0];

  return (
    <main className="flex-1 overflow-y-auto px-6 md:px-10 py-8">
      <div className="max-w-6xl mx-auto animate-fc-in">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-4">
            <ClubCrest club={club} size={56} />
            <div>
              <div className="text-xs text-[#C8FF00] font-medium">
                {club.league} · {club.city}
              </div>
              <h1 className="font-display text-4xl font-extrabold text-white leading-none mt-0.5">
                {club.name}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {FORMATIONS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => onChangeFormation(f)}
                className={`px-3 py-1.5 text-xs font-mono-num font-bold border transition-colors ${
                  formation === f
                    ? 'bg-[#C8FF00] text-[#0B0E11] border-[#C8FF00]'
                    : 'bg-[#121820] text-[#CBD5E1] border-white/10 hover:border-white/30'
                }`}
              >
                {f}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onPlayWithClub(club.id)}
              className="fc-slant ml-2 px-5 py-2 bg-[#C8FF00] text-[#0B0E11] font-display text-base font-extrabold tracking-wide hover:bg-[#D8FF45]"
            >
              Jogar com {club.shortName}
            </button>
          </div>
        </div>

        {/* Club selector row */}
        <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
          {CLUBS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                onSelectClub(c.id);
                setSelectedIdx(9);
              }}
              className={`flex items-center gap-2 px-3 py-2 border shrink-0 transition-colors ${
                c.id === club.id
                  ? 'bg-[#1A2414] border-[#C8FF00] text-white'
                  : 'bg-[#121820] border-white/10 text-[#9BA6B5] hover:text-white'
              }`}
            >
              <ClubCrest club={c} size={24} />
              <span className="font-display text-sm font-bold whitespace-nowrap">{c.shortName}</span>
            </button>
          ))}
        </div>

        {/* Tactical Pitch + Spotlight Card */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Pitch board */}
          <div className="lg:col-span-8 relative aspect-[16/10] w-full overflow-hidden border border-white/15 bg-[#155228]">
            {/* Mowed pitch stripes */}
            <div className="absolute inset-0 grid grid-cols-10">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className={i % 2 === 0 ? 'bg-[#1A6330]' : 'bg-[#165629]'} />
              ))}
            </div>
            {/* Pitch markings */}
            <div className="absolute inset-4 border border-white/45 pointer-events-none">
              <div className="absolute top-0 bottom-0 left-1/2 border-l border-white/45" />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border border-white/45" />
              <div className="absolute left-0 top-[22%] bottom-[22%] w-[16%] border-y border-r border-white/45" />
              <div className="absolute right-0 top-[22%] bottom-[22%] w-[16%] border-y border-l border-white/45" />
            </div>

            {/* 11 Player markers */}
            {club.players.map((p, idx) => {
              const slot = layout[idx];
              if (!slot) return null;
              const isSelected = idx === selectedIdx;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  style={{ left: `${slot.x * 100}%`, top: `${slot.y * 100}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group focus-visible:outline-none"
                >
                  <div
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-mono-num text-xs font-bold border-2 transition-transform ${
                      isSelected
                        ? 'scale-115 border-[#C8FF00] shadow-lg'
                        : 'border-white/80 group-hover:scale-110'
                    }`}
                    style={{
                      backgroundColor: idx === 0 ? club.kit.gk : club.kit.primary,
                      color: idx === 0 ? '#0B0E11' : club.kit.text,
                    }}
                  >
                    {p.number}
                  </div>
                  <span
                    className={`mt-1 px-1.5 py-0.5 text-[10px] font-display font-bold tracking-wide whitespace-nowrap ${
                      isSelected ? 'bg-[#C8FF00] text-[#0B0E11]' : 'bg-[#0B0E11]/85 text-white'
                    }`}
                  >
                    {p.shortName}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Spotlight FC 27 Card */}
          <div className="lg:col-span-4 flex flex-col items-center bg-[#121820] border border-white/10 p-6">
            <PlayerCard player={activePlayer} club={club} selected />
            <div className="mt-5 w-full border-t border-white/10 pt-4 text-xs text-[#9BA6B5] flex items-center justify-between font-mono-num">
              <span>Camisa #{activePlayer.number}</span>
              <span>Posição {activePlayer.position}</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

interface CopaScreenProps {
  copa: CopaState | null;
  defaultClubId: string;
  difficulty: Difficulty;
  onStartCopa: (clubId: string, diff: Difficulty) => void;
  onPlayNextCopaMatch: () => void;
  onResetCopa: () => void;
}

export function CopaScreen({
  copa,
  defaultClubId,
  difficulty,
  onStartCopa,
  onPlayNextCopaMatch,
  onResetCopa,
}: CopaScreenProps) {
  const [pickClub, setPickClub] = useState(defaultClubId);
  const [pickDiff, setPickDiff] = useState<Difficulty>(difficulty);

  if (!copa) {
    return (
      <main className="flex-1 overflow-y-auto px-6 md:px-10 py-10">
        <div className="max-w-5xl mx-auto animate-fc-in">
          <div className="text-xs text-[#C8FF00] font-medium">Torneio mata-mata</div>
          <h1 className="font-display text-5xl font-extrabold text-white mt-0.5">
            Copa de Elite
          </h1>
          <p className="mt-2 text-sm text-[#A6B0BE] max-w-xl">
            8 clubes em chave eliminatória direta (Quartas, Semifinal e Final). Empates são
            decididos nos pênaltis.
          </p>

          <div className="mt-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {CLUBS.map((club) => {
              const selected = club.id === pickClub;
              return (
                <button
                  key={club.id}
                  type="button"
                  onClick={() => setPickClub(club.id)}
                  className={`flex items-center gap-3 p-3.5 border text-left transition-colors ${
                    selected
                      ? 'bg-[#192214] border-[#C8FF00]'
                      : 'bg-[#121820] border-white/10 hover:border-white/30'
                  }`}
                >
                  <ClubCrest club={club} size={36} />
                  <div className="min-w-0">
                    <div className="font-display text-lg font-bold text-white truncate">{club.name}</div>
                    <div className="font-mono-num text-xs text-[#94A0B0]">OVR {club.ovr}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
            <div className="flex items-center gap-2">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setPickDiff(d)}
                  className={`px-3.5 py-2 text-xs font-semibold border ${
                    pickDiff === d
                      ? 'bg-[#C8FF00] text-[#0B0E11] border-[#C8FF00]'
                      : 'bg-[#121820] text-[#CBD5E1] border-white/10'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onStartCopa(pickClub, pickDiff)}
              className="fc-slant inline-flex items-center gap-2 px-8 py-3 bg-[#C8FF00] text-[#0B0E11] font-display text-2xl font-extrabold hover:bg-[#D8FF45]"
            >
              <Trophy size={18} /> Iniciar Copa
            </button>
          </div>
        </div>
      </main>
    );
  }

  const userClub = getClubById(copa.userClubId);
  const champion = copa.championId ? getClubById(copa.championId) : null;
  const roundNames = ['Quartas de final', 'Semifinal', 'Final', 'Torneio encerrado'];
  const qfs = copa.fixtures.filter((f) => f.round === 'QF');
  const sfs = copa.fixtures.filter((f) => f.round === 'SF');
  const fin = copa.fixtures.find((f) => f.round === 'FINAL')!;

  const renderFixture = (f: CopaState['fixtures'][number]) => {
    const hc = f.homeId ? getClubById(f.homeId) : null;
    const ac = f.awayId ? getClubById(f.awayId) : null;
    const isUser = f.homeId === copa.userClubId || f.awayId === copa.userClubId;
    return (
      <div
        key={f.id}
        className={`p-3 border bg-[#121820] ${isUser && !f.winnerId ? 'border-[#C8FF00]' : 'border-white/10'}`}
      >
        <div className="flex items-center justify-between gap-2 py-1">
          <div className="flex items-center gap-2 min-w-0">
            {hc && <ClubCrest club={hc} size={22} />}
            <span
              className={`font-display text-base font-bold truncate ${
                f.winnerId && f.winnerId === f.homeId ? 'text-[#C8FF00]' : 'text-white'
              }`}
            >
              {hc ? hc.name : 'A definir'}
            </span>
          </div>
          <span className="font-mono-num text-sm font-bold text-white">
            {f.homeScore !== null ? `${f.homeScore}${f.homePens !== undefined ? ` (${f.homePens})` : ''}` : '–'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 py-1 border-t border-white/5">
          <div className="flex items-center gap-2 min-w-0">
            {ac && <ClubCrest club={ac} size={22} />}
            <span
              className={`font-display text-base font-bold truncate ${
                f.winnerId && f.winnerId === f.awayId ? 'text-[#C8FF00]' : 'text-white'
              }`}
            >
              {ac ? ac.name : 'A definir'}
            </span>
          </div>
          <span className="font-mono-num text-sm font-bold text-white">
            {f.awayScore !== null ? `${f.awayScore}${f.awayPens !== undefined ? ` (${f.awayPens})` : ''}` : '–'}
          </span>
        </div>
      </div>
    );
  };

  return (
    <main className="flex-1 overflow-y-auto px-6 md:px-10 py-8">
      <div className="max-w-6xl mx-auto animate-fc-in">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-4">
            <ClubCrest club={userClub} size={52} />
            <div>
              <div className="text-xs text-[#C8FF00] font-medium">
                {roundNames[copa.roundIndex] ?? 'Copa'} · {copa.difficulty}
              </div>
              <h1 className="font-display text-4xl font-extrabold text-white">
                Copa de Elite
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {copa.active && copa.roundIndex < 3 && (
              <button
                type="button"
                onClick={onPlayNextCopaMatch}
                className="fc-slant inline-flex items-center gap-2 px-7 py-3 bg-[#C8FF00] text-[#0B0E11] font-display text-xl font-extrabold hover:bg-[#D8FF45]"
              >
                <Play size={18} fill="currentColor" /> Jogar próxima partida
              </button>
            )}
            <button
              type="button"
              onClick={onResetCopa}
              className="inline-flex items-center gap-2 px-4 py-3 bg-[#171E28] border border-white/12 text-white font-display text-base font-bold hover:border-white/30"
            >
              <RotateCcw size={15} /> Nova Copa
            </button>
          </div>
        </div>

        {/* Champion / Eliminated status */}
        {!copa.active && (
          <div className="mt-6 p-6 border border-[#C8FF00]/40 bg-[#141D11] flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-[#C8FF00]">
                {champion?.id === copa.userClubId ? 'Campeão da Copa de Elite!' : 'Fim da campanha'}
              </div>
              <div className="font-display text-3xl font-extrabold text-white mt-0.5">
                {champion
                  ? `${champion.name} levantou a taça.`
                  : 'Seu time foi eliminado nesta fase.'}
              </div>
            </div>
            <Trophy size={42} className="text-[#C8FF00] shrink-0" />
          </div>
        )}

        {/* Bracket */}
        <div className="mt-7 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="space-y-3">
            <div className="text-xs font-semibold text-[#9BA6B5]">Quartas de final</div>
            {qfs.map(renderFixture)}
          </div>
          <div className="space-y-6">
            <div className="text-xs font-semibold text-[#9BA6B5]">Semifinais</div>
            {sfs.map(renderFixture)}
          </div>
          <div className="space-y-3">
            <div className="text-xs font-semibold text-[#C8FF00]">Grande Final</div>
            {renderFixture(fin)}
          </div>
        </div>
      </div>
    </main>
  );
}

interface HistoryScreenProps {
  career: CareerStorage;
}

export function HistoryScreen({ career }: HistoryScreenProps) {
  const total = career.history.length;
  const wins = career.history.filter((m) => m.winner === 'home').length;
  const draws = career.history.filter((m) => m.winner === 'draw').length;
  const losses = career.history.filter((m) => m.winner === 'away').length;
  const gf = career.history.reduce((acc, m) => acc + m.homeScore, 0);
  const ga = career.history.reduce((acc, m) => acc + m.awayScore, 0);

  return (
    <main className="flex-1 overflow-y-auto px-6 md:px-10 py-8">
      <div className="max-w-5xl mx-auto animate-fc-in">
        <div className="border-b border-white/10 pb-5">
          <div className="text-xs text-[#C8FF00] font-medium">Desempenho salvo</div>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-white mt-0.5">
            Histórico e taças
          </h1>
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-5 gap-4 border-b border-white/10 pb-6">
          {[
            ['Partidas', total],
            ['Vitórias', wins],
            ['Empates', draws],
            ['Derrotas', losses],
            ['Taças da Copa', career.trophies],
          ].map(([label, val]) => (
            <div key={String(label)} className="bg-[#121820] border border-white/10 p-4">
              <div className="text-xs text-[#94A0B0]">{label}</div>
              <div className="font-mono-num text-3xl font-bold text-[#C8FF00] mt-1">{val}</div>
            </div>
          ))}
        </div>

        <div className="mt-4 text-xs font-mono-num text-[#9BA6B5]">
          Gols marcados: {gf} · Gols sofridos: {ga} · Saldo: {gf - ga >= 0 ? `+${gf - ga}` : gf - ga}
        </div>

        {/* Match log */}
        <div className="mt-6 space-y-2">
          {career.history.length === 0 ? (
            <div className="bg-[#121820] border border-white/10 p-8 text-center text-sm text-[#9BA6B5]">
              Nenhuma partida concluída ainda. Entre em campo para registrar seus resultados.
            </div>
          ) : (
            career.history.map((m) => {
              const hc = getClubById(m.homeClubId);
              const ac = getClubById(m.awayClubId);
              const resultLabel = m.winner === 'home' ? 'Vitória' : m.winner === 'draw' ? 'Empate' : 'Derrota';
              return (
                <div
                  key={m.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#121820] border border-white/10 px-4 py-3"
                >
                  <div className="flex items-center gap-3 text-xs text-[#94A0B0] font-mono-num">
                    <span>{m.date}</span>
                    <span>·</span>
                    <span>{m.mode}</span>
                    <span>·</span>
                    <span>{m.difficulty}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <ClubCrest club={hc} size={26} />
                    <span className="font-display text-lg font-bold text-white">{hc.shortName}</span>
                    <span className="font-mono-num text-lg font-bold text-[#C8FF00]">
                      {m.homeScore} × {m.awayScore}
                    </span>
                    <span className="font-display text-lg font-bold text-white">{ac.shortName}</span>
                    <ClubCrest club={ac} size={26} />
                  </div>

                  <div
                    className={`text-xs font-semibold sm:w-20 sm:text-right ${
                      m.winner === 'home'
                        ? 'text-[#C8FF00]'
                        : m.winner === 'draw'
                        ? 'text-[#CBD5E1]'
                        : 'text-[#F87171]'
                    }`}
                  >
                    {resultLabel}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </main>
  );
}
