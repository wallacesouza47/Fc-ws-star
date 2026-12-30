import { useCallback, useEffect, useRef, useState } from 'react';
import { MatchHUD } from './components/MatchHUD';
import {
  CopaScreen,
  HomeHub,
  HistoryScreen,
  SquadScreen,
  TeamSelectScreen,
  TopNav,
} from './components/MenuScreens';
import { UTScreen } from './components/UTScreen';
import { stadiumAudio } from './game/audio';
import { CLUBS, getClubById } from './game/data';
import { FC27Engine } from './game/engine';
import {
  advanceCopaWithResult,
  appendMatchHistory,
  createCopaTournament,
  loadCareer,
  saveCareer,
} from './game/storage';
import {
  BroadcastHUDState,
  CampaignMatchMeta,
  CareerStorage,
  Club,
  Difficulty,
  FormationId,
  MatchResultSummary,
  MatchSettings,
  Mentality,
  ScreenMode,
  UTState,
  WeatherTime,
} from './game/types';
import {
  buildUTClubForMatch,
  calculateUTMatchCoins,
  createStarterUTState,
} from './game/ut';

function makeInitialHUD(): BroadcastHUDState {
  return {
    phase: 'KICKOFF',
    half: 1,
    minute: 0,
    stoppageMinutes: 2,
    displayClock: "00'",
    homeScore: 0,
    awayScore: 0,
    homePens: 0,
    awayPens: 0,
    penRound: 1,
    penTurn: 'home',
    stats: {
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
    },
    goals: [],
    bannerText: null,
    bannerSub: null,
    bannerTeam: null,
    toastText: null,
    mentality: 'BAL',
    activePlayerName: '',
    activePlayerNumber: 0,
    activePlayerStamina: 1,
    hasBall: false,
    setPieceLabel: null,
  };
}

export default function App() {
  const [career, setCareer] = useState<CareerStorage>(() => loadCareer());
  const [mode, setMode] = useState<ScreenMode>('TITLE');
  const [squadClubId, setSquadClubId] = useState<string>(() => loadCareer().settings.homeClubId);
  const [activeMatchSettings, setActiveMatchSettings] = useState<MatchSettings | null>(null);
  const [activeUTClub, setActiveUTClub] = useState<Club | undefined>(undefined);
  const [activeCampaignMatch, setActiveCampaignMatch] = useState<CampaignMatchMeta | null>(null);
  const [lastCampaignLabel, setLastCampaignLabel] = useState<string | null>(null);
  const [utInitialTab, setUtInitialTab] = useState<'OVERVIEW' | 'CAMPAIGNS'>('OVERVIEW');
  const [lastUTCoinsEarned, setLastUTCoinsEarned] = useState<number | null>(null);
  const [hud, setHud] = useState<BroadcastHUDState>(makeInitialHUD);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<FC27Engine | null>(null);
  const joyOriginRef = useRef<{ x: number; y: number } | null>(null);

  const currentUT: UTState = career.ut ?? createStarterUTState();

  const updateSettings = useCallback((partial: Partial<MatchSettings>) => {
    setCareer((prev) => {
      const next: CareerStorage = {
        ...prev,
        settings: { ...prev.settings, ...partial },
      };
      saveCareer(next);
      return next;
    });
  }, []);

  const handleUpdateUT = useCallback((updater: (prev: UTState) => UTState) => {
    setCareer((prev) => {
      const base = prev.ut ?? createStarterUTState();
      const nextUT = updater(base);
      const next: CareerStorage = { ...prev, ut: nextUT };
      saveCareer(next);
      return next;
    });
  }, []);

  const launchMatch = useCallback(
    (matchSettings: MatchSettings, customHomeClub?: Club, campaignMeta?: CampaignMatchMeta | null) => {
      stadiumAudio.playUIClick();
      setHud(makeInitialHUD());
      setLastUTCoinsEarned(null);
      setLastCampaignLabel(null);
      setActiveCampaignMatch(campaignMeta ?? null);
      setActiveUTClub(customHomeClub);
      setActiveMatchSettings(matchSettings);
      setMode('PLAYING');
    },
    []
  );

  const handleQuickPlay = useCallback(() => {
    launchMatch({
      ...career.settings,
      isCopaMatch: false,
      isUTMatch: false,
    });
  }, [career.settings, launchMatch]);

  const handlePlaySquadBattles = useCallback(
    (opponentClubId: string, difficulty: Difficulty) => {
      setUtInitialTab('OVERVIEW');
      const utClub = buildUTClubForMatch(currentUT);
      const oppClub = getClubById(opponentClubId);
      launchMatch(
        {
          ...career.settings,
          homeClubId: utClub.id,
          awayClubId: oppClub.id,
          homeFormation: currentUT.formation,
          awayFormation: oppClub.defaultFormation,
          difficulty,
          isCopaMatch: false,
          isUTMatch: true,
        },
        utClub,
        null
      );
    },
    [career.settings, currentUT, launchMatch]
  );

  const handlePlayCampaignStage = useCallback(
    (
      opponentClubId: string,
      difficulty: Difficulty,
      weather: WeatherTime | undefined,
      meta: CampaignMatchMeta
    ) => {
      setUtInitialTab('CAMPAIGNS');
      const utClub = buildUTClubForMatch(currentUT);
      const oppClub = getClubById(opponentClubId);
      launchMatch(
        {
          ...career.settings,
          homeClubId: utClub.id,
          awayClubId: oppClub.id,
          homeFormation: currentUT.formation,
          awayFormation: oppClub.defaultFormation,
          difficulty,
          weather: weather ?? career.settings.weather,
          isCopaMatch: false,
          isUTMatch: true,
        },
        utClub,
        meta
      );
    },
    [career.settings, currentUT, launchMatch]
  );

  const handleStartCopa = useCallback((clubId: string, difficulty: Difficulty) => {
    stadiumAudio.playUIClick();
    const copa = createCopaTournament(clubId, difficulty);
    setCareer((prev) => {
      const next: CareerStorage = {
        ...prev,
        copa,
        settings: {
          ...prev.settings,
          homeClubId: clubId,
          difficulty,
          homeFormation: getClubById(clubId).defaultFormation,
        },
      };
      saveCareer(next);
      return next;
    });
  }, []);

  const handlePlayNextCopaMatch = useCallback(() => {
    const copa = career.copa;
    if (!copa || !copa.active) return;
    const rounds: Array<'QF' | 'SF' | 'FINAL'> = ['QF', 'SF', 'FINAL'];
    const curRound = rounds[copa.roundIndex];
    const fixture = copa.fixtures.find(
      (f) => f.round === curRound && (f.homeId === copa.userClubId || f.awayId === copa.userClubId)
    );
    if (!fixture || !fixture.homeId || !fixture.awayId) return;
    const oppId = fixture.homeId === copa.userClubId ? fixture.awayId : fixture.homeId;
    const oppClub = getClubById(oppId);
    const userClub = getClubById(copa.userClubId);

    launchMatch({
      ...career.settings,
      homeClubId: userClub.id,
      awayClubId: oppClub.id,
      homeFormation: career.settings.homeClubId === userClub.id ? career.settings.homeFormation : userClub.defaultFormation,
      awayFormation: oppClub.defaultFormation,
      difficulty: copa.difficulty,
      isCopaMatch: true,
      isUTMatch: false,
    });
  }, [career, launchMatch]);

  const handleMatchFinish = useCallback(
    (summary: MatchResultSummary) => {
      const isUT = Boolean(activeMatchSettings?.isUTMatch);
      const baseCoins = isUT
        ? calculateUTMatchCoins(
            summary.winner,
            summary.homeScore,
            summary.awayScore,
            summary.difficulty,
            currentUT.stadium
          )
        : 0;

      const campMeta = isUT ? activeCampaignMatch : null;
      const alreadyDone = campMeta
        ? (currentUT.campaignProgress?.[campMeta.campaignId] ?? []).includes(campMeta.stageId)
        : false;
      const wonCampaignStage = Boolean(campMeta && summary.winner === 'home');
      const campBonusCoins = wonCampaignStage && !alreadyDone && campMeta ? campMeta.rewardCoins : 0;
      const earnedCoins = baseCoins + campBonusCoins;

      if (isUT) {
        setLastUTCoinsEarned(earnedCoins);
        if (campMeta) {
          setLastCampaignLabel(
            wonCampaignStage
              ? !alreadyDone
                ? `Campanha · ${campMeta.stageTitle} concluída!`
                : `Campanha · Vitória em ${campMeta.stageTitle}`
              : `Campanha · Tente vencer ${campMeta.stageTitle}`
          );
        } else {
          setLastCampaignLabel(null);
        }
      }

      const enrichedSummary: MatchResultSummary = {
        ...summary,
        mode: isUT ? 'UT' : summary.mode,
        homeClubId: isUT ? currentUT.kitClubId : summary.homeClubId,
        coinsEarned: isUT ? earnedCoins : undefined,
      };

      setCareer((prev) => {
        let next = appendMatchHistory(prev, enrichedSummary);
        if (isUT) {
          const baseUT = next.ut ?? createStarterUTState();
          let nextProgress = baseUT.campaignProgress;
          if (campMeta && summary.winner === 'home') {
            const existingMap = baseUT.campaignProgress ?? {};
            const curIds = existingMap[campMeta.campaignId] ?? [];
            if (!curIds.includes(campMeta.stageId)) {
              nextProgress = {
                ...existingMap,
                [campMeta.campaignId]: [...curIds, campMeta.stageId],
              };
            }
          }
          next = {
            ...next,
            ut: {
              ...baseUT,
              coins: baseUT.coins + earnedCoins,
              matchesPlayed: baseUT.matchesPlayed + 1,
              wins: baseUT.wins + (summary.winner === 'home' ? 1 : 0),
              goalsScored: baseUT.goalsScored + summary.homeScore,
              campaignProgress: nextProgress,
            },
          };
          saveCareer(next);
        } else if (summary.mode === 'Copa' && next.copa && next.copa.active) {
          const res = advanceCopaWithResult(
            next.copa,
            summary.homeScore,
            summary.awayScore,
            summary.homePenalties,
            summary.awayPenalties
          );
          next = {
            ...next,
            copa: res.copa,
            trophies: next.trophies + (res.wonTrophy ? 1 : 0),
          };
          saveCareer(next);
        }
        return next;
      });
    },
    [
      activeMatchSettings?.isUTMatch,
      activeCampaignMatch,
      currentUT.campaignProgress,
      currentUT.kitClubId,
      currentUT.stadium,
    ]
  );

  // Lifecycle of FC27Engine when playing
  useEffect(() => {
    if (mode !== 'PLAYING' || !activeMatchSettings || !canvasRef.current) return;

    const engine = new FC27Engine(
      canvasRef.current,
      activeMatchSettings,
      (nextHud) => setHud(nextHud),
      (summary) => handleMatchFinish(summary),
      activeUTClub,
      activeMatchSettings.isUTMatch ? currentUT.stadium : undefined
    );
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [mode, activeMatchSettings, activeUTClub, handleMatchFinish, currentUT.stadium]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = !career.settings.muted;
    updateSettings({ muted: nextMuted });
    engineRef.current?.setMuted(nextMuted);
  }, [career.settings.muted, updateSettings]);

  const handleChangeFormation = useCallback(
    (f: FormationId) => {
      if (activeMatchSettings?.isUTMatch) {
        handleUpdateUT((prev) => ({ ...prev, formation: f }));
      } else {
        updateSettings({ homeFormation: f });
      }
      engineRef.current?.setFormation(f);
      setActiveMatchSettings((prev) => (prev ? { ...prev, homeFormation: f } : prev));
    },
    [activeMatchSettings?.isUTMatch, handleUpdateUT, updateSettings]
  );

  const handleChangeMentality = useCallback((m: Mentality) => {
    engineRef.current?.setMentality(m);
  }, []);

  const handleNavigate = useCallback((m: ScreenMode) => {
    stadiumAudio.playUIClick();
    setMode(m);
  }, []);

  const handleTouchMoveStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (!t) return;
    joyOriginRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const origin = joyOriginRef.current;
    const t = e.touches[0];
    if (!origin || !t) return;
    const dx = Math.max(-1, Math.min(1, (t.clientX - origin.x) / 38));
    const dy = Math.max(-1, Math.min(1, (t.clientY - origin.y) / 38));
    engineRef.current?.setVirtualInput({ mx: dx, my: dy, sprint: Math.hypot(dx, dy) > 0.72 });
  };

  const handleTouchMoveEnd = () => {
    joyOriginRef.current = null;
    engineRef.current?.setVirtualInput({ mx: 0, my: 0, sprint: false });
  };

  // Match screen
  if (mode === 'PLAYING' && activeMatchSettings) {
    const homeClub = activeUTClub ?? getClubById(activeMatchSettings.homeClubId);
    const awayClub = getClubById(activeMatchSettings.awayClubId);

    return (
      <div className="relative h-screen w-screen overflow-hidden bg-[#090D12]">
        <canvas ref={canvasRef} className="block h-full w-full touch-none" />

        {/* Mobile left-thumb analog pad */}
        <div
          className="fixed bottom-16 left-3 z-20 h-28 w-28 rounded-full border border-white/15 bg-[#0B0E11]/45 flex items-center justify-center lg:hidden touch-none"
          onTouchStart={handleTouchMoveStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchMoveEnd}
          onTouchCancel={handleTouchMoveEnd}
          aria-label="Controle direcional"
        >
          <div className="h-9 w-9 rounded-full bg-white/25 border border-white/40 pointer-events-none" />
        </div>

        <MatchHUD
          hud={hud}
          homeClub={homeClub}
          awayClub={awayClub}
          muted={career.settings.muted}
          showControls={career.settings.showControls}
          homeFormation={activeMatchSettings.homeFormation}
          onToggleMute={handleToggleMute}
          onTogglePause={() => engineRef.current?.togglePause()}
          onChangeFormation={handleChangeFormation}
          onChangeMentality={handleChangeMentality}
          onStartSecondHalf={() => engineRef.current?.startSecondHalf()}
          onRestart={() => engineRef.current?.restartMatch()}
          onQuit={() => {
            stadiumAudio.playUIClick();
            setMode(activeMatchSettings.isUTMatch ? 'UT' : 'TITLE');
          }}
          onTouchInput={(p) => engineRef.current?.setVirtualInput(p)}
          isCopaMatch={activeMatchSettings.isCopaMatch}
          onContinueCopa={() => {
            stadiumAudio.playUIClick();
            setMode('COPA');
          }}
          isUTMatch={Boolean(activeMatchSettings.isUTMatch)}
          utCoinsEarned={lastUTCoinsEarned}
          campaignResultLabel={lastCampaignLabel}
          stadiumName={activeMatchSettings.isUTMatch ? currentUT.stadium?.name : undefined}
          onContinueUT={() => {
            stadiumAudio.playUIClick();
            setMode('UT');
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#0B0E11] text-[#F4F6F8]">
      <TopNav mode={mode} onNavigate={handleNavigate} onQuickPlay={handleQuickPlay} />

      {mode === 'TITLE' && (
        <HomeHub
          career={career}
          onNavigate={handleNavigate}
          onQuickPlay={handleQuickPlay}
        />
      )}

      {mode === 'UT' && (
        <UTScreen
          ut={currentUT}
          difficulty={career.settings.difficulty}
          initialTab={utInitialTab}
          onUpdateUT={handleUpdateUT}
          onPlaySquadBattles={handlePlaySquadBattles}
          onPlayCampaignStage={handlePlayCampaignStage}
        />
      )}

      {mode === 'TEAM_SELECT' && (
        <TeamSelectScreen
          settings={career.settings}
          onUpdate={updateSettings}
          onStartMatch={handleQuickPlay}
        />
      )}

      {mode === 'SQUAD' && (
        <SquadScreen
          selectedClubId={squadClubId}
          formation={career.settings.homeFormation}
          onSelectClub={(id) => {
            stadiumAudio.playUIClick();
            setSquadClubId(id);
          }}
          onChangeFormation={(f) => {
            stadiumAudio.playUIClick();
            updateSettings({ homeFormation: f });
          }}
          onPlayWithClub={(clubId) => {
            const awayId =
              career.settings.awayClubId === clubId
                ? CLUBS.find((c) => c.id !== clubId)!.id
                : career.settings.awayClubId;
            const nextSettings: MatchSettings = {
              ...career.settings,
              homeClubId: clubId,
              awayClubId: awayId,
              isCopaMatch: false,
              isUTMatch: false,
            };
            updateSettings({ homeClubId: clubId, awayClubId: awayId });
            launchMatch(nextSettings);
          }}
        />
      )}

      {mode === 'COPA' && (
        <CopaScreen
          copa={career.copa}
          defaultClubId={career.settings.homeClubId}
          difficulty={career.settings.difficulty}
          onStartCopa={handleStartCopa}
          onPlayNextCopaMatch={handlePlayNextCopaMatch}
          onResetCopa={() => {
            stadiumAudio.playUIClick();
            setCareer((prev) => {
              const next = { ...prev, copa: null };
              saveCareer(next);
              return next;
            });
          }}
        />
      )}

      {mode === 'HISTORY' && <HistoryScreen career={career} />}
    </div>
  );
}
