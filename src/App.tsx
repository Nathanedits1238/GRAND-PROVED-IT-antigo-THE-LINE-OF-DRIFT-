import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Award } from 'lucide-react';
import { TitleScreen } from './components/TitleScreen';
import { StoryScreen } from './components/StoryScreen';
import { CareerScreen } from './components/CareerScreen';
import { GarageScreen } from './components/GarageScreen';
import { MultiplayerScreen } from './components/MultiplayerScreen';
import { ChallengesScreen } from './components/ChallengesScreen';
import { LeaderboardScreen } from './components/LeaderboardScreen';
import { AchievementsScreen } from './components/AchievementsScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { GamePlayScreen } from './components/GamePlayScreen';
import {
  INITIAL_PROFILE,
  INITIAL_VEHICLES,
  STORY_CHAPTERS,
  CHALLENGES,
  ACHIEVEMENTS,
  GAME_MAPS,
  DEFAULT_CHARACTER
} from './data/gameData';
import {
  PlayerProfile,
  Vehicle,
  StoryChapterModel,
  ChallengeModel,
  AchievementModel,
  MapId,
  LocomotionMode,
  PhoneShopItem,
  GraphicsQuality,
  HudStyleId,
  CharacterProfileConfig,
  ServerModeId,
  DifficultyLevel
} from './types/game';
import { detectDeviceGraphicsCapability } from './utils/deviceCapabilities';

const VALID_MAP_IDS: MapId[] = ['the_jounnte', 'the_chamed', 'the_laymed'];
const VALID_LOCOMOTION: LocomotionMode[] = ['car', 'motorcycle', 'bicycle', 'skateboard', 'on_foot'];
const VALID_GRAPHICS: GraphicsQuality[] = ['low', 'medium', 'high', 'ultra'];
const VALID_HUD_STYLES: HudStyleId[] = ['tactical', 'racing_pro', 'minimal', 'retro_led'];
const VALID_DIFFICULTIES: DifficultyLevel[] = ['iniciante', 'amador', 'medio', 'alta', 'profissional'];

function normalizeDifficulty(value: unknown): DifficultyLevel {
  return typeof value === 'string' && VALID_DIFFICULTIES.includes(value as DifficultyLevel)
    ? (value as DifficultyLevel)
    : 'amador';
}

function normalizeGraphicsQuality(value: unknown): GraphicsQuality {
  const cap = detectDeviceGraphicsCapability();
  if (typeof value === 'string' && VALID_GRAPHICS.includes(value as GraphicsQuality)) {
    if (value === 'ultra' && !cap.ultraSupported) return 'high';
    return value as GraphicsQuality;
  }
  return 'high';
}

function normalizeMapId(value: unknown): MapId {
  return typeof value === 'string' && VALID_MAP_IDS.includes(value as MapId)
    ? (value as MapId)
    : 'the_jounnte';
}

function normalizeLocomotion(value: unknown): LocomotionMode {
  return typeof value === 'string' && VALID_LOCOMOTION.includes(value as LocomotionMode)
    ? (value as LocomotionMode)
    : 'car';
}

function normalizeHudStyle(value: unknown): HudStyleId {
  return typeof value === 'string' && VALID_HUD_STYLES.includes(value as HudStyleId)
    ? (value as HudStyleId)
    : 'tactical';
}

function normalizeCharacter(value: unknown): CharacterProfileConfig {
  if (value && typeof value === 'object') {
    return {
      ...DEFAULT_CHARACTER,
      ...(value as Partial<CharacterProfileConfig>)
    };
  }
  return DEFAULT_CHARACTER;
}

export const App: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<string>('title');

  const [profile, setProfile] = useState<PlayerProfile>(() => {
    try {
      const saved = localStorage.getItem('lod_profile');
      if (!saved) return INITIAL_PROFILE;
      const parsed = JSON.parse(saved);
      return {
        ...INITIAL_PROFILE,
        ...parsed,
        selectedTrackId: normalizeMapId(parsed?.selectedTrackId),
        selectedLocomotion: normalizeLocomotion(parsed?.selectedLocomotion),
        graphicsQuality: normalizeGraphicsQuality(parsed?.graphicsQuality),
        difficulty: normalizeDifficulty(parsed?.difficulty),
        hudStyle: normalizeHudStyle(parsed?.hudStyle),
        character: normalizeCharacter(parsed?.character)
      };
    } catch {
      return INITIAL_PROFILE;
    }
  });

  const [vehicles, setVehicles] = useState<Vehicle[]>(() => {
    try {
      const saved = localStorage.getItem('lod_vehicles');
      return saved ? JSON.parse(saved) : INITIAL_VEHICLES;
    } catch {
      return INITIAL_VEHICLES;
    }
  });

  const [chapters, setChapters] = useState<StoryChapterModel[]>(() => {
    try {
      const saved = localStorage.getItem('lod_chapters');
      if (!saved) return STORY_CHAPTERS;
      const parsed = JSON.parse(saved) as StoryChapterModel[];
      return STORY_CHAPTERS.map((base) => {
        const match = parsed.find((c) => c.id === base.id);
        return match ? { ...base, ...match, mapId: base.mapId } : base;
      });
    } catch {
      return STORY_CHAPTERS;
    }
  });

  const [challenges] = useState<ChallengeModel[]>(CHALLENGES);
  const [achievements, setAchievements] = useState<AchievementModel[]>(() => {
    try {
      const saved = localStorage.getItem('lod_achievements');
      if (!saved) return ACHIEVEMENTS;
      const parsed = JSON.parse(saved) as AchievementModel[];
      return ACHIEVEMENTS.map((base) => {
        const match = parsed.find((a) => a.id === base.id);
        return match ? { ...base, unlocked: Boolean(match.unlocked || base.unlocked) } : base;
      });
    } catch {
      return ACHIEVEMENTS;
    }
  });
  const [achievementToast, setAchievementToast] = useState<AchievementModel | null>(null);
  const unlockedIdsRef = useRef<Set<string>>(
    new Set(achievements.filter((a) => a.unlocked).map((a) => a.id))
  );

  const [gameplaySession, setGameplaySession] = useState<{
    heatLevel: number;
    mapId?: MapId;
    locomotionMode?: LocomotionMode;
    isTutorial?: boolean;
    chapterId?: number;
    challengeId?: number;
    multiplayerCode?: string;
    multiplayerMode?: ServerModeId;
    multiplayerServerName?: string;
    runKey?: number;
  }>({ heatLevel: 2, runKey: 1 });

  useEffect(() => {
    try {
      localStorage.setItem('lod_profile', JSON.stringify(profile));
    } catch {}
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem('lod_vehicles', JSON.stringify(vehicles));
    } catch {}
  }, [vehicles]);

  useEffect(() => {
    try {
      localStorage.setItem('lod_chapters', JSON.stringify(chapters));
    } catch {}
  }, [chapters]);

  useEffect(() => {
    achievements.forEach((a) => {
      if (a.unlocked) unlockedIdsRef.current.add(a.id);
    });
    try {
      localStorage.setItem('lod_achievements', JSON.stringify(achievements));
    } catch {}
  }, [achievements]);

  useEffect(() => {
    if (!achievementToast) return;
    const timer = window.setTimeout(() => setAchievementToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [achievementToast]);

  const unlockAchievement = useCallback((achievementId: string) => {
    if (unlockedIdsRef.current.has(achievementId)) return;
    const target = ACHIEVEMENTS.find((a) => a.id === achievementId);
    if (!target) return;

    unlockedIdsRef.current.add(achievementId);
    const unlockedCopy: AchievementModel = { ...target, unlocked: true };
    setAchievements((prev) =>
      prev.map((ach) => (ach.id === achievementId ? unlockedCopy : ach))
    );
    setProfile((prev) => ({
      ...prev,
      cash: prev.cash + target.rewardCash,
      repPoints: prev.repPoints + 150
    }));
    setAchievementToast(unlockedCopy);
  }, []);

  useEffect(() => {
    const unlockedVehicles = vehicles.filter((v) => v.unlocked).length;
    const hasFullyUpgraded = vehicles.some(
      (v) =>
        v.unlocked &&
        v.levelEngine >= 5 &&
        v.levelHandling >= 5 &&
        v.levelNitro >= 5 &&
        v.levelArmor >= 5
    );
    if (unlockedVehicles >= 3 || hasFullyUpgraded) {
      unlockAchievement('garage_collector');
    }
  }, [vehicles, unlockAchievement]);

  useEffect(() => {
    const visited = profile.visitedMaps ?? [profile.selectedTrackId];
    if (VALID_MAP_IDS.every((id) => visited.includes(id))) {
      unlockAchievement('grand_explorer');
    }
  }, [profile.visitedMaps, profile.selectedTrackId, unlockAchievement]);

  const selectedCar = vehicles.find((v) => v.id === profile.selectedCarId) || vehicles[0];
  const selectedLocomotion: LocomotionMode = profile.selectedLocomotion ?? 'car';

  const handleSelectCar = (carId: string) => {
    setProfile((prev) => ({ ...prev, selectedCarId: carId }));
  };

  const recordVisitedMap = useCallback((mapId: MapId) => {
    setProfile((prev) => {
      const currentVisited = prev.visitedMaps ?? [prev.selectedTrackId];
      const nextVisited = currentVisited.includes(mapId)
        ? currentVisited
        : [...currentVisited, mapId];
      return {
        ...prev,
        selectedTrackId: mapId,
        visitedMaps: nextVisited
      };
    });
  }, []);

  const visitedLocationsRef = useRef<string[]>(profile.visitedLocations ?? []);
  useEffect(() => {
    visitedLocationsRef.current = profile.visitedLocations ?? [];
  }, [profile.visitedLocations]);

  const recordVisitedLocation = useCallback(
    (locationId: string) => {
      const current = visitedLocationsRef.current;
      const next = current.includes(locationId) ? current : [...current, locationId];
      visitedLocationsRef.current = next;
      if (locationId === 'jounnte_mansion') {
        unlockAchievement('mansao_fugitivos');
      }
      if (next.length >= 3) {
        unlockAchievement('explorador_interiores');
      }
      if (!current.includes(locationId)) {
        setProfile((prev) => {
          const prevList = prev.visitedLocations ?? [];
          if (prevList.includes(locationId)) return prev;
          return { ...prev, visitedLocations: [...prevList, locationId] };
        });
      }
    },
    [unlockAchievement]
  );

  const handleAdjustCashRep = useCallback((cashDelta: number, repDelta: number) => {
    setProfile((prev) => ({
      ...prev,
      cash: Math.max(0, prev.cash + cashDelta),
      repPoints: Math.max(0, prev.repPoints + repDelta)
    }));
  }, []);

  const handleSelectMap = (mapId: MapId) => {
    recordVisitedMap(mapId);
  };

  const handleSelectLocomotion = (mode: LocomotionMode) => {
    setProfile((prev) => ({ ...prev, selectedLocomotion: mode }));
  };

  const handlePurchasePhoneItem = (item: PhoneShopItem): boolean => {
    if (profile.cash < item.price) return false;
    setProfile((prev) => {
      if (prev.cash < item.price) return prev;
      const existing = prev.purchasedItems ?? [];
      return {
        ...prev,
        cash: prev.cash - item.price,
        purchasedItems: existing.includes(item.id) ? existing : [...existing, item.id]
      };
    });
    unlockAchievement('driftmarket_vip');
    return true;
  };

  const handlePayToll = (amount: number): boolean => {
    if (profile.cash < amount) return false;
    setProfile((prev) => {
      if (prev.cash < amount) return prev;
      return {
        ...prev,
        cash: prev.cash - amount
      };
    });
    unlockAchievement('atlas_traveler');
    return true;
  };

  const handleCompleteTutorial = () => {
    setProfile((prev) => {
      if (prev.tutorialCompleted) return prev;
      return {
        ...prev,
        tutorialCompleted: true,
        cash: prev.cash + 5000,
        repPoints: prev.repPoints + 200
      };
    });
    unlockAchievement('gpi_graduate');
  };

  const handleExportBackup = () => {
    const payload = JSON.stringify({ profile, vehicles, chapters, achievements }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grand-proved-it-save-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (jsonText: string): boolean => {
    try {
      const parsed = JSON.parse(jsonText);
      if (parsed?.profile) {
        setProfile({
          ...INITIAL_PROFILE,
          ...parsed.profile,
          selectedTrackId: normalizeMapId(parsed.profile.selectedTrackId),
          selectedLocomotion: normalizeLocomotion(parsed.profile.selectedLocomotion),
          graphicsQuality: normalizeGraphicsQuality(parsed.profile.graphicsQuality),
          difficulty: normalizeDifficulty(parsed.profile.difficulty),
          hudStyle: normalizeHudStyle(parsed.profile.hudStyle),
          character: normalizeCharacter(parsed.profile.character)
        });
      }
      if (Array.isArray(parsed?.vehicles)) {
        setVehicles(parsed.vehicles);
      }
      if (Array.isArray(parsed?.chapters)) {
        setChapters(parsed.chapters);
      }
      if (Array.isArray(parsed?.achievements)) {
        const imported = parsed.achievements as AchievementModel[];
        setAchievements(
          ACHIEVEMENTS.map((base) => {
            const match = imported.find((a) => a.id === base.id);
            return match ? { ...base, unlocked: Boolean(match.unlocked || base.unlocked) } : base;
          })
        );
      }
      return Boolean(parsed?.profile);
    } catch {
      return false;
    }
  };

  const handleUnlockCar = (carId: string) => {
    const targetCar = vehicles.find((v) => v.id === carId);
    if (!targetCar || profile.cash < targetCar.price) return;

    setProfile((prev) => ({ ...prev, cash: prev.cash - targetCar.price }));
    setVehicles((prev) =>
      prev.map((c) => (c.id === carId ? { ...c, unlocked: true } : c))
    );
  };

  const handleUpgradeCar = (carId: string, upgradeType: 'engine' | 'handling' | 'nitro' | 'armor') => {
    setVehicles((prev) =>
      prev.map((car) => {
        if (car.id !== carId) return car;
        const currentLevel =
          upgradeType === 'engine'
            ? car.levelEngine
            : upgradeType === 'handling'
            ? car.levelHandling
            : upgradeType === 'nitro'
            ? car.levelNitro
            : car.levelArmor;

        const cost =
          upgradeType === 'engine'
            ? currentLevel * 8000
            : upgradeType === 'handling'
            ? currentLevel * 6000
            : upgradeType === 'nitro'
            ? currentLevel * 7000
            : currentLevel * 9000;

        if (profile.cash < cost || currentLevel >= 5) return car;

        setProfile((p) => ({ ...p, cash: p.cash - cost }));

        const updated = { ...car };
        if (upgradeType === 'engine') {
          updated.levelEngine += 1;
          updated.topSpeed += 15;
          updated.acceleration = Math.min(100, updated.acceleration + 4);
        } else if (upgradeType === 'handling') {
          updated.levelHandling += 1;
          updated.handling = Math.min(100, updated.handling + 5);
        } else if (upgradeType === 'nitro') {
          updated.levelNitro += 1;
        } else if (upgradeType === 'armor') {
          updated.levelArmor += 1;
        }
        return updated;
      })
    );
  };

  const handleUpdateColors = (carId: string, color: string, neonColor: string, neonEnabled: boolean) => {
    setVehicles((prev) =>
      prev.map((c) => (c.id === carId ? { ...c, color, neonColor, neonEnabled } : c))
    );
  };

  const handleStartChapter = (chapter: StoryChapterModel) => {
    const targetMap = chapter.mapId ?? profile.selectedTrackId;
    recordVisitedMap(targetMap);
    setGameplaySession({
      heatLevel: chapter.targetHeatLevel || 2,
      mapId: targetMap,
      isTutorial: false,
      chapterId: chapter.id
    });
    setCurrentScreen('gameplay');
  };

  const handleStartChallenge = (challenge: ChallengeModel) => {
    setGameplaySession({
      heatLevel: challenge.targetType === 'escape' ? 3 : 2,
      mapId: profile.selectedTrackId,
      isTutorial: false,
      challengeId: challenge.id
    });
    setCurrentScreen('gameplay');
  };

  const handleJoinMultiplayerRoom = (
    roomCode: string,
    mapId?: MapId,
    mode?: ServerModeId,
    serverName?: string
  ) => {
    const targetMap = mapId ?? profile.selectedTrackId;
    recordVisitedMap(targetMap);
    setGameplaySession({
      heatLevel: mode === 'coop_escape' ? 3 : 2,
      mapId: targetMap,
      isTutorial: false,
      multiplayerCode: roomCode,
      multiplayerMode: mode ?? 'free_roam',
      multiplayerServerName: serverName
    });
    setCurrentScreen('gameplay');
  };

  const handleGameFinish = (result: {
    driftScore: number;
    copsDestroyed: number;
    escaped: boolean;
    keepPlaying?: boolean;
    reason?: 'busted' | 'hp_zero';
  }) => {
    if (result.keepPlaying && result.escaped) {
      // Mid-run infinite escape wave payout
      const nextTotalEscapes = profile.totalEscapes + 1;
      setProfile((prev) => ({
        ...prev,
        cash: prev.cash + 15000,
        repPoints: prev.repPoints + 450,
        careerWins: prev.careerWins + 1,
        totalEscapes: prev.totalEscapes + 1
      }));
      unlockAchievement('clean_getaway');
      if (nextTotalEscapes >= 5) unlockAchievement('shadow_legend');

      if (gameplaySession.chapterId) {
        setChapters((prev) =>
          prev.map((ch) => {
            if (ch.id === gameplaySession.chapterId) {
              return { ...ch, completed: true };
            }
            if (ch.id === gameplaySession.chapterId! + 1) {
              return { ...ch, unlocked: true };
            }
            return ch;
          })
        );
      }
      return;
    }

    // Final end of infinite run (HP = 0 or Busted by police): bank accumulated drift & takedowns
    const earnedCash = 2000 + Math.round(result.driftScore / 4) + result.copsDestroyed * 1500;
    const earnedRep = 120 + Math.round(result.driftScore / 120);
    const nextCopsDestroyed = profile.copsDestroyed + result.copsDestroyed;

    setProfile((prev) => ({
      ...prev,
      cash: prev.cash + earnedCash,
      repPoints: prev.repPoints + earnedRep,
      copsDestroyed: prev.copsDestroyed + result.copsDestroyed
    }));

    if (result.driftScore >= 25000) unlockAchievement('drift_king');
    if (nextCopsDestroyed >= 1) unlockAchievement('cop_smasher');
    if (nextCopsDestroyed >= 5) unlockAchievement('squad_wrecker');

    if (result.driftScore > 1000) {
      const activeMap = GAME_MAPS.find((m) => m.id === (gameplaySession.mapId ?? profile.selectedTrackId));
      fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pilotName: profile.name,
          car: selectedCar.name,
          scoreNum: result.driftScore,
          track: activeMap ? activeMap.name : 'The Jounnte'
        })
      }).catch(() => {});
    }
  };

  return (
    <div className="w-screen h-screen overflow-hidden bg-zinc-950 text-zinc-100 font-sans select-none">
      {currentScreen === 'title' && (
        <TitleScreen
          onNavigate={(route) => {
            if (route === 'tutorial') {
              setGameplaySession({
                heatLevel: 0,
                mapId: 'the_jounnte',
                locomotionMode: 'car',
                isTutorial: true,
                runKey: Date.now()
              });
              setCurrentScreen('gameplay');
              return;
            }
            if (route === 'gameplay') {
              setGameplaySession({
                heatLevel: 2,
                mapId: profile.selectedTrackId,
                locomotionMode: selectedLocomotion,
                isTutorial: false,
                runKey: Date.now()
              });
            }
            setCurrentScreen(route);
          }}
          profile={profile}
          selectedCar={selectedCar}
          onSelectMap={handleSelectMap}
          onSelectLocomotion={handleSelectLocomotion}
          onSelectDifficulty={(difficulty) => setProfile((p) => ({ ...p, difficulty }))}
        />
      )}

      {currentScreen === 'story' && (
        <StoryScreen
          chapters={chapters}
          onBack={() => setCurrentScreen('title')}
          onStartChapter={handleStartChapter}
        />
      )}

      {currentScreen === 'career' && (
        <CareerScreen
          profile={profile}
          onBack={() => setCurrentScreen('title')}
          onSelectMap={handleSelectMap}
          onSelectLocomotion={handleSelectLocomotion}
          onUpdateProfile={(updates) => setProfile((p) => ({ ...p, ...updates }))}
          onStartFreeRoam={(chosenMapId) => {
            const targetMap = chosenMapId ?? profile.selectedTrackId;
            recordVisitedMap(targetMap);
            setGameplaySession({
              heatLevel: 1,
              mapId: targetMap,
              locomotionMode: selectedLocomotion,
              isTutorial: false
            });
            setCurrentScreen('gameplay');
          }}
        />
      )}

      {currentScreen === 'garage' && (
        <GarageScreen
          vehicles={vehicles}
          profile={profile}
          onBack={() => setCurrentScreen('title')}
          onSelectCar={handleSelectCar}
          onUnlockCar={handleUnlockCar}
          onUpgradeCar={handleUpgradeCar}
          onUpdateColors={handleUpdateColors}
        />
      )}

      {currentScreen === 'multiplayer' && (
        <MultiplayerScreen
          profile={profile}
          onBack={() => setCurrentScreen('title')}
          onJoinRoom={handleJoinMultiplayerRoom}
        />
      )}

      {currentScreen === 'challenges' && (
        <ChallengesScreen
          challenges={challenges}
          onBack={() => setCurrentScreen('title')}
          onStartChallenge={handleStartChallenge}
        />
      )}

      {currentScreen === 'leaderboard' && (
        <LeaderboardScreen onBack={() => setCurrentScreen('title')} />
      )}

      {currentScreen === 'achievements' && (
        <AchievementsScreen
          achievements={achievements}
          onBack={() => setCurrentScreen('title')}
        />
      )}

      {currentScreen === 'settings' && (
        <SettingsScreen
          profile={profile}
          onBack={() => setCurrentScreen('title')}
          onUpdateProfile={(updates) => setProfile((p) => ({ ...p, ...updates }))}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
        />
      )}

      {currentScreen === 'gameplay' && (
        <GamePlayScreen
          key={gameplaySession.runKey ?? 0}
          vehicle={selectedCar}
          profile={profile}
          mapId={gameplaySession.mapId ?? profile.selectedTrackId}
          locomotionMode={gameplaySession.locomotionMode ?? selectedLocomotion}
          initialHeat={gameplaySession.heatLevel}
          isTutorial={gameplaySession.isTutorial}
          multiplayerCode={gameplaySession.multiplayerCode}
          multiplayerMode={gameplaySession.multiplayerMode}
          multiplayerServerName={gameplaySession.multiplayerServerName}
          onExit={() => setCurrentScreen('title')}
          onRestart={() =>
            setGameplaySession((prev) => ({
              ...prev,
              runKey: (prev.runKey ?? 0) + 1
            }))
          }
          onGameFinish={handleGameFinish}
          onPurchasePhoneItem={handlePurchasePhoneItem}
          onPayToll={handlePayToll}
          onMapChanged={(newMapId) => {
            recordVisitedMap(newMapId);
          }}
          onCompleteTutorial={handleCompleteTutorial}
          onOpenSettings={() => setCurrentScreen('settings')}
          onUnlockAchievement={unlockAchievement}
          onLocationVisited={recordVisitedLocation}
          onAdjustCashRep={handleAdjustCashRep}
          onSelectHudStyle={(hudStyle) => setProfile((p) => ({ ...p, hudStyle }))}
        />
      )}

      {achievementToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none bg-zinc-900/95 border border-amber-500/70 rounded-xl px-4 py-3 shadow-2xl flex items-center gap-3 min-w-[280px] max-w-sm">
          <div className="w-9 h-9 rounded-lg bg-zinc-950 border border-amber-500/50 flex items-center justify-center text-amber-400 shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
              Conquista Desbloqueada
            </span>
            <p className="text-sm font-bold text-zinc-100 truncate">{achievementToast.title}</p>
            <span className="text-[11px] font-mono text-zinc-300 tabular-nums">
              Bônus: +${achievementToast.rewardCash.toLocaleString()}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
