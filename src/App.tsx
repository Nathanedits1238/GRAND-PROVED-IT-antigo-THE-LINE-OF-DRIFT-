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
  CAREER_CHAPTERS,
  CHALLENGES,
  ACHIEVEMENTS,
  GAME_MAPS,
  DEFAULT_CHARACTER,
  DEFAULT_MANUAL_HUD,
  DEFAULT_CAREER_TRAITS,
  DEFAULT_CAREER_BEHAVIOR
} from './data/gameData';
import {
  PlayerProfile,
  Vehicle,
  StoryChapterModel,
  CareerChapterModel,
  ChallengeModel,
  AchievementModel,
  MapId,
  LocomotionMode,
  PhoneShopItem,
  GraphicsQuality,
  HudStyleId,
  CharacterProfileConfig,
  ServerModeId,
  DifficultyLevel,
  ManualHudConfig,
  CareerTraits,
  CareerBehaviorStats,
  CutsceneMode,
  GameLanguage
} from './types/game';
import { detectDeviceGraphicsCapability } from './utils/deviceCapabilities';
import { normalizeLanguage, setGlobalLanguage, t, localizeMapInfo } from './i18n/translations';
import {
  claimDailyCheckIn,
  computeRepLevel,
  DailyCheckInClaimResult,
  normalizeDailyCheckIn
} from './utils/dailyCheckIn';

const VALID_MAP_IDS: MapId[] = ['the_jounnte', 'the_chamed', 'the_laymed'];
const VALID_GRAPHICS: GraphicsQuality[] = ['low', 'medium', 'high', 'ultra'];
const VALID_HUD_STYLES: HudStyleId[] = ['tactical', 'racing_pro', 'minimal', 'retro_led', 'manual'];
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

function normalizeLocomotion(_value: unknown): LocomotionMode {
  return 'on_foot';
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

function normalizeManualHud(value: unknown): ManualHudConfig {
  if (value && typeof value === 'object') {
    return {
      ...DEFAULT_MANUAL_HUD,
      ...(value as Partial<ManualHudConfig>)
    };
  }
  return DEFAULT_MANUAL_HUD;
}

function normalizeCareerTraits(value: unknown): CareerTraits {
  if (value && typeof value === 'object') {
    const raw = value as Partial<CareerTraits>;
    const clamp = (n: unknown, fallback: number) =>
      typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : fallback;
    return {
      calm: clamp(raw.calm, DEFAULT_CAREER_TRAITS.calm),
      madness: clamp(raw.madness, DEFAULT_CAREER_TRAITS.madness),
      technique: clamp(raw.technique, DEFAULT_CAREER_TRAITS.technique),
      adrenaline: clamp(raw.adrenaline, DEFAULT_CAREER_TRAITS.adrenaline),
      endurance: clamp(raw.endurance, DEFAULT_CAREER_TRAITS.endurance),
      stealth: clamp(raw.stealth, DEFAULT_CAREER_TRAITS.stealth)
    };
  }
  return { ...DEFAULT_CAREER_TRAITS };
}

function normalizeCareerBehavior(value: unknown): CareerBehaviorStats {
  if (value && typeof value === 'object') {
    const raw = value as Partial<CareerBehaviorStats>;
    const num = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : 0);
    return {
      calmDriveSeconds: num(raw.calmDriveSeconds),
      highSpeedSeconds: num(raw.highSpeedSeconds),
      driftSeconds: num(raw.driftSeconds),
      onFootSeconds: num(raw.onFootSeconds),
      stealthSeconds: num(raw.stealthSeconds),
      pedestriansHit: num(raw.pedestriansHit),
      vehiclesRammed: num(raw.vehiclesRammed),
      propsSmashed: num(raw.propsSmashed),
      escapesCompleted: num(raw.escapesCompleted)
    };
  }
  return { ...DEFAULT_CAREER_BEHAVIOR };
}

export const App: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<string>('title');

  const [profile, setProfile] = useState<PlayerProfile>(() => {
    try {
      const saved = localStorage.getItem('lod_profile');
      if (!saved) return INITIAL_PROFILE;
      const parsed = JSON.parse(saved);
      const safeRepPoints =
        typeof parsed?.repPoints === 'number' && Number.isFinite(parsed.repPoints)
          ? Math.max(0, parsed.repPoints)
          : INITIAL_PROFILE.repPoints;
      const safeRepLevel = Math.max(
        1,
        typeof parsed?.repLevel === 'number' && Number.isFinite(parsed.repLevel)
          ? Math.floor(parsed.repLevel)
          : 1,
        computeRepLevel(safeRepPoints)
      );
      return {
        ...INITIAL_PROFILE,
        ...parsed,
        repPoints: safeRepPoints,
        repLevel: safeRepLevel,
        selectedTrackId: normalizeMapId(parsed?.selectedTrackId),
        selectedLocomotion: normalizeLocomotion(parsed?.selectedLocomotion),
        graphicsQuality: normalizeGraphicsQuality(parsed?.graphicsQuality),
        difficulty: normalizeDifficulty(parsed?.difficulty),
        hudStyle: normalizeHudStyle(parsed?.hudStyle),
        manualHud: normalizeManualHud(parsed?.manualHud),
        character: normalizeCharacter(parsed?.character),
        careerTraits: normalizeCareerTraits(parsed?.careerTraits),
        careerBehavior: normalizeCareerBehavior(parsed?.careerBehavior),
        dailyCheckIn: normalizeDailyCheckIn(parsed?.dailyCheckIn),
        language: normalizeLanguage(parsed?.language)
      };
    } catch {
      return INITIAL_PROFILE;
    }
  });

  const activeLanguage: GameLanguage = normalizeLanguage(profile.language);

  const mergeVehiclesWithDefaults = useCallback((rawList: unknown): Vehicle[] => {
    const parsed = Array.isArray(rawList) ? (rawList as Partial<Vehicle>[]) : [];
    return INITIAL_VEHICLES.map((base) => {
      const match = parsed.find((v) => v && v.id === base.id);
      if (!match) return base;
      return {
        ...base,
        ...match,
        category: base.category,
        requiredLevel: base.requiredLevel,
        price: base.price,
        unlocked: Boolean(match.unlocked || base.unlocked)
      };
    });
  }, []);

  const [vehicles, setVehicles] = useState<Vehicle[]>(() => {
    try {
      const saved = localStorage.getItem('lod_vehicles');
      if (!saved) return INITIAL_VEHICLES;
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return INITIAL_VEHICLES;
      return INITIAL_VEHICLES.map((base) => {
        const match = parsed.find((v: Partial<Vehicle>) => v && v.id === base.id);
        if (!match) return base;
        return {
          ...base,
          ...match,
          category: base.category,
          requiredLevel: base.requiredLevel,
          price: base.price,
          unlocked: Boolean(match.unlocked || base.unlocked)
        };
      });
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
        return match
          ? {
              ...base,
              ...match,
              mapId: base.mapId,
              objectiveType: base.objectiveType,
              targetDriftScore: base.targetDriftScore,
              targetSpeedKmh: base.targetSpeedKmh
            }
          : base;
      });
    } catch {
      return STORY_CHAPTERS;
    }
  });

  const [careerChapters, setCareerChapters] = useState<CareerChapterModel[]>(() => {
    try {
      const saved = localStorage.getItem('lod_career_chapters');
      if (!saved) return CAREER_CHAPTERS;
      const parsed = JSON.parse(saved) as CareerChapterModel[];
      return CAREER_CHAPTERS.map((base) => {
        const match = parsed.find((c) => c.id === base.id);
        return match
          ? {
              ...base,
              ...match,
              mapId: base.mapId,
              objectiveType: base.objectiveType,
              targetDriftScore: base.targetDriftScore,
              targetSpeedKmh: base.targetSpeedKmh
            }
          : base;
      });
    } catch {
      return CAREER_CHAPTERS;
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
    worldTime?: string;
    worldWeather?: string;
    isTutorial?: boolean;
    chapterId?: number;
    careerChapterId?: number;
    challengeId?: number;
    isCareer?: boolean;
    cutscenePreviewOnly?: { mode: CutsceneMode; chapterId: number };
    returnScreen?: string;
    multiplayerCode?: string;
    multiplayerMode?: ServerModeId;
    multiplayerServerName?: string;
    runKey?: number;
  }>({ heatLevel: 0, runKey: 1 });

  useEffect(() => {
    setGlobalLanguage(normalizeLanguage(profile.language));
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
    try {
      localStorage.setItem('lod_career_chapters', JSON.stringify(careerChapters));
    } catch {}
  }, [careerChapters]);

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
    setProfile((prev) => {
      const nextRep = prev.repPoints + 150;
      return {
        ...prev,
        cash: prev.cash + target.rewardCash,
        repPoints: nextRep,
        repLevel: Math.max(prev.repLevel, computeRepLevel(nextRep))
      };
    });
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
  const selectedLocomotion: LocomotionMode = 'on_foot';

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
      if (locationId === 'jounnte_mansion' || locationId === 'mansion_escape') {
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
    setProfile((prev) => {
      const nextRep = Math.max(0, prev.repPoints + repDelta);
      return {
        ...prev,
        cash: Math.max(0, prev.cash + cashDelta),
        repPoints: nextRep,
        repLevel: Math.max(prev.repLevel, computeRepLevel(nextRep))
      };
    });
  }, []);

  const handleClaimDailyCheckIn = useCallback((): DailyCheckInClaimResult => {
    const preview = claimDailyCheckIn(profile);
    if (preview.claimed) {
      setProfile((prev) => claimDailyCheckIn(prev).updatedProfile);
    }
    return preview;
  }, [profile]);

  const handleSelectMap = (mapId: MapId) => {
    recordVisitedMap(mapId);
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
      const nextRep = prev.repPoints + 200;
      return {
        ...prev,
        tutorialCompleted: true,
        cash: prev.cash + 5000,
        repPoints: nextRep,
        repLevel: Math.max(prev.repLevel, computeRepLevel(nextRep))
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
        const safeRepPoints =
          typeof parsed.profile.repPoints === 'number' && Number.isFinite(parsed.profile.repPoints)
            ? Math.max(0, parsed.profile.repPoints)
            : INITIAL_PROFILE.repPoints;
        const safeRepLevel = Math.max(
          1,
          typeof parsed.profile.repLevel === 'number' && Number.isFinite(parsed.profile.repLevel)
            ? Math.floor(parsed.profile.repLevel)
            : 1,
          computeRepLevel(safeRepPoints)
        );
        setProfile({
          ...INITIAL_PROFILE,
          ...parsed.profile,
          repPoints: safeRepPoints,
          repLevel: safeRepLevel,
          selectedTrackId: normalizeMapId(parsed.profile.selectedTrackId),
          selectedLocomotion: normalizeLocomotion(parsed.profile.selectedLocomotion),
          graphicsQuality: normalizeGraphicsQuality(parsed.profile.graphicsQuality),
          difficulty: normalizeDifficulty(parsed.profile.difficulty),
          hudStyle: normalizeHudStyle(parsed.profile.hudStyle),
          manualHud: normalizeManualHud(parsed.profile.manualHud),
          character: normalizeCharacter(parsed.profile.character),
          careerTraits: normalizeCareerTraits(parsed.profile.careerTraits),
          careerBehavior: normalizeCareerBehavior(parsed.profile.careerBehavior),
          dailyCheckIn: normalizeDailyCheckIn(parsed.profile.dailyCheckIn),
          language: normalizeLanguage(parsed.profile.language)
        });
      }
      if (Array.isArray(parsed?.vehicles)) {
        setVehicles(mergeVehiclesWithDefaults(parsed.vehicles));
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
    if (
      !targetCar ||
      targetCar.unlocked ||
      profile.cash < targetCar.price ||
      profile.repLevel < targetCar.requiredLevel
    ) {
      return;
    }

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
      heatLevel: chapter.targetHeatLevel ?? 0,
      mapId: targetMap,
      locomotionMode: selectedLocomotion,
      isTutorial: false,
      chapterId: chapter.id,
      returnScreen: 'story',
      runKey: Date.now()
    });
    setCurrentScreen('gameplay');
  };

  const handleWatchStoryCutscene = (chapter: StoryChapterModel) => {
    const targetMap = chapter.mapId ?? profile.selectedTrackId;
    recordVisitedMap(targetMap);
    setGameplaySession({
      heatLevel: 0,
      mapId: targetMap,
      locomotionMode: selectedLocomotion,
      isTutorial: false,
      chapterId: chapter.id,
      cutscenePreviewOnly: { mode: 'story', chapterId: chapter.id },
      returnScreen: 'story',
      runKey: Date.now()
    });
    setCurrentScreen('gameplay');
  };

  const handleStartCareerChapter = (chapter: CareerChapterModel) => {
    const targetMap = chapter.mapId ?? profile.selectedTrackId;
    recordVisitedMap(targetMap);
    setGameplaySession({
      heatLevel: chapter.targetHeatLevel ?? 0,
      mapId: targetMap,
      locomotionMode: selectedLocomotion,
      isTutorial: false,
      isCareer: true,
      careerChapterId: chapter.id,
      returnScreen: 'career',
      runKey: Date.now()
    });
    setCurrentScreen('gameplay');
  };

  const handleWatchCareerCutscene = (chapter: CareerChapterModel) => {
    const targetMap = chapter.mapId ?? profile.selectedTrackId;
    recordVisitedMap(targetMap);
    setGameplaySession({
      heatLevel: 0,
      mapId: targetMap,
      locomotionMode: selectedLocomotion,
      isTutorial: false,
      isCareer: true,
      careerChapterId: chapter.id,
      cutscenePreviewOnly: { mode: 'career', chapterId: chapter.id },
      returnScreen: 'career',
      runKey: Date.now()
    });
    setCurrentScreen('gameplay');
  };

  const handleChapterCompleted = useCallback(
    (mode: CutsceneMode, chapterId: number) => {
      if (mode === 'story') {
        const target = chapters.find((c) => c.id === chapterId);
        if (target && !target.completed) {
          handleAdjustCashRep(target.rewardCash, target.rewardRep);
        }
        setChapters((prev) =>
          prev.map((ch) => {
            if (ch.id === chapterId) return { ...ch, completed: true };
            if (ch.id === chapterId + 1) return { ...ch, unlocked: true };
            return ch;
          })
        );

        // If this is the final story chapter (id 3), automatically determine and assign ending based on player choices/stats
        if (chapterId === 3 || chapterId >= chapters.length) {
          const madness = profile.careerTraits?.madness || 0;
          const cops = profile.copsDestroyed || 0;
          const cash = profile.cash;
          let assigned = 'true';
          if (madness > 50) {
            assigned = 'false';
          } else if (cops >= 2) {
            assigned = 'true';
          } else if (cash > 25000) {
            assigned = 'good';
          } else {
            assigned = 'bad';
          }
          setProfile((prev) => ({ ...prev, storyEnding: assigned }));
        }
      } else {
        const target = careerChapters.find((c) => c.id === chapterId);
        if (target && !target.completed) {
          setProfile((prev) => {
            const nextRep = prev.repPoints + target.rewardRep;
            return {
              ...prev,
              cash: prev.cash + target.rewardCash,
              repPoints: nextRep,
              repLevel: Math.max(prev.repLevel, computeRepLevel(nextRep)),
              careerWins: prev.careerWins + 1
            };
          });
        }
        setCareerChapters((prev) =>
          prev.map((ch) => {
            if (ch.id === chapterId) return { ...ch, completed: true };
            if (ch.id === chapterId + 1) return { ...ch, unlocked: true };
            return ch;
          })
        );
      }
    },
    [chapters, careerChapters, handleAdjustCashRep]
  );

  const handleStartChallenge = (challenge: ChallengeModel) => {
    setGameplaySession({
      heatLevel: challenge.targetType === 'escape' ? 3 : 0,
      mapId: profile.selectedTrackId,
      locomotionMode: selectedLocomotion,
      isTutorial: false,
      challengeId: challenge.id,
      returnScreen: 'challenges',
      runKey: Date.now()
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
      heatLevel: mode === 'coop_escape' ? 3 : 0,
      mapId: targetMap,
      locomotionMode: selectedLocomotion,
      isTutorial: false,
      multiplayerCode: roomCode,
      multiplayerMode: mode ?? 'free_roam',
      multiplayerServerName: serverName,
      returnScreen: 'multiplayer',
      runKey: Date.now()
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
      setProfile((prev) => {
        const nextRep = prev.repPoints + 450;
        return {
          ...prev,
          cash: prev.cash + 15000,
          repPoints: nextRep,
          repLevel: Math.max(prev.repLevel, computeRepLevel(nextRep)),
          careerWins: prev.careerWins + 1,
          totalEscapes: prev.totalEscapes + 1
        };
      });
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

    setProfile((prev) => {
      const nextRep = prev.repPoints + earnedRep;
      return {
        ...prev,
        cash: prev.cash + earnedCash,
        repPoints: nextRep,
        repLevel: Math.max(prev.repLevel, computeRepLevel(nextRep)),
        copsDestroyed: prev.copsDestroyed + result.copsDestroyed
      };
    });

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
      {currentScreen !== 'gameplay' && (
        <div key={currentScreen} className="w-full h-full screen-enter">
          {currentScreen === 'title' && (
            <TitleScreen
              onNavigate={(route) => {
                if (route === 'tutorial') {
                  setGameplaySession({
                    heatLevel: 0,
                    mapId: 'the_chamed',
                    locomotionMode: selectedLocomotion,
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
              onSelectDifficulty={(difficulty) => setProfile((p) => ({ ...p, difficulty }))}
              onSelectLanguage={(language) => setProfile((p) => ({ ...p, language }))}
              onClaimDailyCheckIn={handleClaimDailyCheckIn}
            />
          )}

          {currentScreen === 'story' && (
            <StoryScreen
              chapters={chapters}
              profile={profile}
              onBack={() => setCurrentScreen('title')}
              onStartChapter={handleStartChapter}
              onWatchCutscene={handleWatchStoryCutscene}
            />
          )}

          {currentScreen === 'career' && (
            <CareerScreen
              profile={profile}
              careerChapters={careerChapters}
              onBack={() => setCurrentScreen('title')}
              onSelectMap={handleSelectMap}
              onUpdateProfile={(updates) => setProfile((p) => ({ ...p, ...updates }))}
              onStartFreeRoam={(chosenMapId, time, weather) => {
                const targetMap = chosenMapId ?? profile.selectedTrackId;
                recordVisitedMap(targetMap);
                setGameplaySession({
                  heatLevel: 1,
                  mapId: targetMap,
                  locomotionMode: selectedLocomotion,
                  worldTime: time,
                  worldWeather: weather,
                  isTutorial: false,
                  isCareer: true,
                  returnScreen: 'career',
                  runKey: Date.now()
                });
                setCurrentScreen('gameplay');
              }}
              onStartCareerChapter={handleStartCareerChapter}
              onWatchCareerCutscene={handleWatchCareerCutscene}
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
              language={activeLanguage}
              onBack={() => setCurrentScreen('title')}
              onStartChallenge={handleStartChallenge}
            />
          )}

          {currentScreen === 'leaderboard' && (
            <LeaderboardScreen language={activeLanguage} onBack={() => setCurrentScreen('title')} />
          )}

          {currentScreen === 'achievements' && (
            <AchievementsScreen
              achievements={achievements}
              language={activeLanguage}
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
        </div>
      )}

      {currentScreen === 'gameplay' && (
        <GamePlayScreen
          key={gameplaySession.runKey ?? 0}
          vehicle={selectedCar}
          profile={profile}
          mapId={gameplaySession.mapId ?? profile.selectedTrackId}
          locomotionMode={gameplaySession.locomotionMode ?? selectedLocomotion}
          initialHeat={gameplaySession.heatLevel}
          worldTime={gameplaySession.worldTime as any}
          worldWeather={gameplaySession.worldWeather as any}
          isTutorial={gameplaySession.isTutorial}
          multiplayerCode={gameplaySession.multiplayerCode}
          multiplayerMode={gameplaySession.multiplayerMode}
          multiplayerServerName={gameplaySession.multiplayerServerName}
          allowDerailment={!gameplaySession.chapterId && !gameplaySession.challengeId && !gameplaySession.isCareer}
          activeStoryChapter={
            gameplaySession.chapterId
              ? chapters.find((c) => c.id === gameplaySession.chapterId) ?? null
              : null
          }
          activeCareerChapter={
            gameplaySession.careerChapterId
              ? careerChapters.find((c) => c.id === gameplaySession.careerChapterId) ?? null
              : null
          }
          cutscenePreviewOnly={gameplaySession.cutscenePreviewOnly ?? null}
          onChapterCompleted={handleChapterCompleted}
          onExit={() => setCurrentScreen(gameplaySession.returnScreen ?? 'title')}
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
          onUpdateManualHud={(manualHud) => setProfile((p) => ({ ...p, hudStyle: 'manual', manualHud }))}
          onSelectGraphicsQuality={(graphicsQuality) => setProfile((p) => ({ ...p, graphicsQuality }))}
          onSelectLanguage={(language) => setProfile((p) => ({ ...p, language }))}
          onUpdateCareerProgression={(careerTraits, careerBehavior) =>
            setProfile((p) => {
              if (
                JSON.stringify(p.careerTraits) === JSON.stringify(careerTraits) &&
                JSON.stringify(p.careerBehavior) === JSON.stringify(careerBehavior)
              ) {
                return p;
              }
              return { ...p, careerTraits, careerBehavior };
            })
          }
        />
      )}

      {achievementToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 pointer-events-none bg-zinc-950/95 border border-zinc-700 rounded-lg px-4 py-3 shadow-2xl flex items-center gap-3 min-w-[280px] max-w-sm">
          <div className="w-9 h-9 rounded-md bg-zinc-900 border border-zinc-700 flex items-center justify-center text-[#b3893b] shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#b3893b] block">
              {t(activeLanguage, 'toast.achievementUnlocked')}
            </span>
            <p className="text-sm font-bold text-zinc-100 truncate">{achievementToast.title}</p>
            <span className="text-[11px] font-mono text-zinc-400 tabular-nums">
              {t(activeLanguage, 'toast.bonus')}: +${achievementToast.rewardCash.toLocaleString()}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
