import React, { useCallback, useEffect, useRef, useState } from 'react';
import { DriftEngine, GameTelemetry, getMapSpawnPoint } from '../game/threeEngine';
import { GameHUD, TutorialProgressState } from './GameHUD';
import { AccessibleLocationModal } from './AccessibleLocationModal';
import { CutsceneOverlay } from './CutsceneOverlay';
import {
  Vehicle,
  PlayerProfile,
  MapId,
  LocomotionMode,
  PhoneShopItem,
  AccessibleLocationDef,
  LocationActionDef,
  HudStyleId,
  ServerModeId,
  RemotePeerState,
  RaceOfferState,
  ServerChatMessage,
  CoopAlertState,
  GraphicsQuality,
  ManualHudConfig,
  HudButtonScales,
  CareerTraits,
  CareerBehaviorStats,
  StoryChapterModel,
  CareerChapterModel,
  CutsceneMode,
  CutsceneScript,
  GameLanguage,
  CharacterProfileConfig,
  EasterEggId
} from '../types/game';
import {
  THEME_MUSIC_URL,
  TUTORIAL_AUDIO,
  ACCESSIBLE_LOCATIONS,
  GPS_WAYPOINTS,
  DEFAULT_CAREER_TRAITS,
  DEFAULT_CAREER_BEHAVIOR,
  DEFAULT_CHARACTER,
  STORY_CAST_BY_ID,
  createDefaultInventorySlots
} from '../data/gameData';
import { buildChapterCutscene } from '../data/cutscenes';
import { audioEngine } from '../audio/audioEngine';
import { Film, CheckCircle2, Flag } from 'lucide-react';
import {
  normalizeLanguage,
  t,
  localizeStoryChapter,
  localizeCareerChapter
} from '../i18n/translations';
import { ensureDailyMissions, getLocalizedMissionCopy } from '../utils/dailyMissions';

interface GamePlayScreenProps {
  vehicle: Vehicle;
  profile: PlayerProfile;
  mapId?: MapId;
  locomotionMode?: LocomotionMode;
  initialHeat?: number;
  worldTime?: 'day' | 'afternoon' | 'night' | 'dawn' | 'dynamic';
  worldWeather?: 'sunny' | 'rain' | 'fog' | 'dynamic';
  isTutorial?: boolean;
  isTrainingFree?: boolean;
  disablePolice?: boolean;
  isCareer?: boolean;
  multiplayerCode?: string;
  multiplayerMode?: ServerModeId;
  multiplayerServerName?: string;
  allowDerailment?: boolean;
  onExit: () => void;
  onRestart?: () => void;
  onGameFinish?: (result: {
    driftScore: number;
    copsDestroyed: number;
    escaped: boolean;
    keepPlaying?: boolean;
    reason?: 'busted' | 'hp_zero';
  }) => void;
  onPurchasePhoneItem: (item: PhoneShopItem) => boolean;
  onPayToll: (amount: number) => boolean;
  onMapChanged?: (mapId: MapId) => void;
  onCompleteTutorial?: () => void;
  onOpenSettings?: () => void;
  onUnlockAchievement?: (achievementId: string) => void;
  onLocationVisited?: (locationId: string) => void;
  onAdjustCashRep?: (cashDelta: number, repDelta: number) => void;
  onSelectHudStyle?: (hudStyle: HudStyleId) => void;
  onUpdateManualHud?: (manualHud: ManualHudConfig) => void;
  onUpdateHudButtonScales?: (scales: HudButtonScales) => void;
  onSelectGraphicsQuality?: (quality: GraphicsQuality) => void;
  onSelectLanguage?: (language: GameLanguage) => void;
  onUpdateCareerProgression?: (traits: CareerTraits, behavior: CareerBehaviorStats) => void;
  activeStoryChapter?: StoryChapterModel | null;
  activeCareerChapter?: CareerChapterModel | null;
  cutscenePreviewOnly?: { mode: CutsceneMode; chapterId: number } | null;
  onChapterCompleted?: (mode: CutsceneMode, chapterId: number) => void;
  onUpdateDailyMissionProgress?: (progressById: Record<string, number>) => void;
  onDiscoverEasterEgg?: (eggId: EasterEggId) => boolean;
}

export const GamePlayScreen: React.FC<GamePlayScreenProps> = ({
  vehicle,
  profile,
  mapId,
  initialHeat = 2,
  worldTime,
  worldWeather,
  isTutorial = false,
  isTrainingFree = false,
  disablePolice = false,
  isCareer = false,
  multiplayerCode,
  multiplayerMode = 'free_roam',
  multiplayerServerName,
  allowDerailment = true,
  onExit,
  onRestart,
  onGameFinish,
  onPurchasePhoneItem,
  onPayToll,
  onMapChanged,
  onCompleteTutorial,
  onOpenSettings,
  onUnlockAchievement,
  onLocationVisited,
  onAdjustCashRep,
  onSelectHudStyle,
  onUpdateManualHud,
  onUpdateHudButtonScales,
  onSelectGraphicsQuality,
  onSelectLanguage,
  onUpdateCareerProgression,
  activeStoryChapter = null,
  activeCareerChapter = null,
  cutscenePreviewOnly = null,
  onChapterCompleted,
  onUpdateDailyMissionProgress
}) => {
  const lang = normalizeLanguage(profile.language);
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<DriftEngine | null>(null);
  const activeMapId: MapId = mapId ?? profile.selectedTrackId ?? 'the_jounnte';
  const activeLocomotion: LocomotionMode = 'on_foot';
  const initialSpawn = getMapSpawnPoint(activeMapId);
  const initialMapIdRef = useRef<MapId>(activeMapId);
  const initialLocomotionRef = useRef<LocomotionMode>(activeLocomotion);
  const initialGraphicsQualityRef = useRef<GraphicsQuality>(profile.graphicsQuality);
  const initialCareerTraitsRef = useRef<CareerTraits>(profile.careerTraits ?? DEFAULT_CAREER_TRAITS);
  const initialCareerBehaviorRef = useRef<CareerBehaviorStats>(profile.careerBehavior ?? DEFAULT_CAREER_BEHAVIOR);
  const initialVehicleRef = useRef<Vehicle>(vehicle);
  const initialControlsModeRef = useRef(profile.controlsMode);
  const initialGyroSensRef = useRef(profile.gyroSensitivity ?? 1.0);
  const initialSteeringDeadzoneRef = useRef(profile.steeringDeadzone ?? 0.1);
  const initialDifficultyRef = useRef(profile.difficulty ?? 'amador');
  const storyModeChapterId =
    cutscenePreviewOnly?.mode === 'story'
      ? cutscenePreviewOnly.chapterId
      : activeStoryChapter?.id ?? null;
  const isCareerSession =
    Boolean(isCareer || activeCareerChapter || cutscenePreviewOnly?.mode === 'career');
  const resolvedCharacter: CharacterProfileConfig =
    storyModeChapterId !== null
      ? STORY_CAST_BY_ID[
          storyModeChapterId === 2 || storyModeChapterId === 4 ? 'luca' : 'miguel'
        ].appearance
      : isCareerSession
      ? profile.character ?? DEFAULT_CHARACTER
      : STORY_CAST_BY_ID[profile.freeRoamCharacterId ?? 'miguel'].appearance;
  const resolvedNoPolice = Boolean(isTutorial || isTrainingFree || disablePolice);
  const initialCharacterRef = useRef<CharacterProfileConfig>(resolvedCharacter);
  initialCharacterRef.current = resolvedCharacter;
  const initialWorldTimeRef = useRef(worldTime);
  const initialWorldWeatherRef = useRef(worldWeather);
  const tutorialIntroPlayedRef = useRef<boolean>(false);
  const tutorialOutroPlayedRef = useRef<boolean>(false);
  const triggeredAchievementsRef = useRef<Set<string>>(new Set());
  const onLocationVisitedRef = useRef(onLocationVisited);
  onLocationVisitedRef.current = onLocationVisited;
  const onUnlockAchievementRef = useRef(onUnlockAchievement);
  onUnlockAchievementRef.current = onUnlockAchievement;
  const onAdjustCashRepRef = useRef(onAdjustCashRep);
  onAdjustCashRepRef.current = onAdjustCashRep;
  const onGameFinishRef = useRef(onGameFinish);
  onGameFinishRef.current = onGameFinish;
  const onUpdateCareerProgressionRef = useRef(onUpdateCareerProgression);
  onUpdateCareerProgressionRef.current = onUpdateCareerProgression;
  const onChapterCompletedRef = useRef(onChapterCompleted);
  onChapterCompletedRef.current = onChapterCompleted;
  const onExitRef = useRef(onExit);
  onExitRef.current = onExit;
  const onUpdateDailyMissionProgressRef = useRef(onUpdateDailyMissionProgress);
  onUpdateDailyMissionProgressRef.current = onUpdateDailyMissionProgress;
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const activeStoryChapterRef = useRef(activeStoryChapter);
  activeStoryChapterRef.current = activeStoryChapter;
  const activeCareerChapterRef = useRef(activeCareerChapter);
  activeCareerChapterRef.current = activeCareerChapter;
  const cutscenePreviewOnlyRef = useRef(cutscenePreviewOnly);
  cutscenePreviewOnlyRef.current = cutscenePreviewOnly;
  const chapterCompletedSentRef = useRef<boolean>(false);

  // Daily Mission session accumulators
  const initialDailyState = ensureDailyMissions(profile.dailyMissions, profile.repLevel);
  const missionStartProgressRef = useRef<Record<string, number>>(
    Object.fromEntries(initialDailyState.missions.map((m) => [m.id, m.progress]))
  );
  const lastSyncedMissionProgressRef = useRef<Record<string, number>>(
    Object.fromEntries(initialDailyState.missions.map((m) => [m.id, m.progress]))
  );
  const notifiedMissionIdsRef = useRef<Set<string>>(
    new Set(initialDailyState.missions.filter((m) => m.completed).map((m) => m.id))
  );
  const prevDriftScoreRef = useRef<number>(0);
  const prevEscapesRef = useRef<number>(0);
  const prevCopsRef = useRef<number>(0);
  const prevDemolishRef = useRef<number>(0);
  const lastNitroTickRef = useRef<number | null>(null);
  const lastMissionSyncTimeRef = useRef<number>(0);
  const sessionDriftByMapRef = useRef<Record<string, number>>({});
  const sessionEscapesByMapRef = useRef<Record<string, number>>({});
  const sessionCopsByMapRef = useRef<Record<string, number>>({});
  const sessionDemolishByMapRef = useRef<Record<string, number>>({});
  const sessionNitroByMapRef = useRef<Record<string, number>>({});
  const sessionMaxSpeedByMapRef = useRef<Record<string, number>>({});
  const sessionInteriorsByMapRef = useRef<Record<string, Set<string>>>({});
  const maxSpeedReachedRef = useRef<number>(0);
  const visitedMansionInRunRef = useRef<boolean>(false);
  const [chapterDoneUi, setChapterDoneUi] = useState<boolean>(false);
  const [maxSpeedUi, setMaxSpeedUi] = useState<number>(0);
  const [locationCooldowns, setLocationCooldowns] = useState<Record<string, number>>({});

  // Real-time WebSocket Multiplayer state
  const wsRef = useRef<WebSocket | null>(null);
  const selfPeerIdRef = useRef<string | null>(null);
  const [selfPeerId, setSelfPeerId] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [remotePeers, setRemotePeers] = useState<RemotePeerState[]>([]);
  const [activeRaces, setActiveRaces] = useState<RaceOfferState[]>([]);
  const [chatMessages, setChatMessages] = useState<ServerChatMessage[]>([]);
  const [coopAlert, setCoopAlert] = useState<CoopAlertState | null>(null);
  const [onlineBanner, setOnlineBanner] = useState<string | null>(null);
  const activeRacesRef = useRef<RaceOfferState[]>([]);
  activeRacesRef.current = activeRaces;
  const raceClaimSentRef = useRef<string | null>(null);

  const [tutorialState, setTutorialState] = useState<TutorialProgressState>({
    moved: false,
    drifted: false,
    switchedMode: false,
    usedChat: false,
    usedShop: false,
    usedGps: false,
    completed: false
  });

  const [telemetry, setTelemetry] = useState<GameTelemetry>({
    speed: 0,
    rpm: 1000,
    gear: 1,
    driftScore: 0,
    driftCombo: 1.0,
    isDrifting: false,
    nitroAmount: 100,
    isNitroActive: false,
    heatLevel: resolvedNoPolice ? 0 : initialHeat,
    isPolicePursuing: false,
    escapeProgress: 0,
    copCount: resolvedNoPolice ? 0 : initialHeat,
    copsDestroyed: 0,
    escapesCompleted: 0,
    isBusted: false,
    gameOverReason: null,
    hasEscaped: false,
    playerHealth: 100,
    environment: 'intersection',
    zoneName: 'Bairro Comercial',
    mapId: activeMapId,
    locomotionMode: activeLocomotion,
    isHiddenFromCops: false,
    playerX: initialSpawn.x,
    playerY: 0,
    playerZ: initialSpawn.z,
    playerHeading: initialSpawn.heading,
    cops: [],
    activeGps: null,
    borderPrompt: null,
    leanInstability: 0,
    isFallen: false,
    vulnerableSeconds: 0,
    lastFallDamage: 0,
    remotePeers: [],
    destroyedBuildingCount: 0,
    raceTargetDistance: null,
    canExitVehicle: false,
    nearbyVehiclePrompt: null,
    nearbyBench: null,
    isSitting: false,
    isPhotoMode: false,
    replayTimeline: null,
    photoCamera: null,
    isPaused: false,
    cameraMode: 'chase',
    visionBlur: 0,
    careerTraits: profile.careerTraits ?? DEFAULT_CAREER_TRAITS,
    recentTraitMilestone: null,
    trainSpeed: 0,
    isTrainDerailed: false,
    trainMode: null,
    trainStationName: null,
    trainSwitchPrompt: null,
    isTrainNearBuffer: false,
    nearbyPedestrian: null,
    pedestrianBubble: null,
    phoneBattery: 100,
    fuelLevel: 100,
    inventory: {
      slots: createDefaultInventorySlots(),
      activeSlot: 1,
      bagUnlocked: false,
      ammoCount: 24,
      hasSilencer: false,
      hasScope: false,
      hasExtendedMag: false,
      flashlightOn: true
    },
    nearbyPickup: null,
    isDrivingPoliceCruiser: false,
    policeDisguiseActive: false,
    policeDisguiseRemainingSec: 0,
    policeDisguiseMaxSec: 32,
    policeSuspicion: 0,
    policeDisguiseBlown: false,
    policeSuspicionReason: null
  });

  const latestTelemetryRef = useRef<GameTelemetry>(telemetry);
  latestTelemetryRef.current = telemetry;

  useEffect(() => {
    if (!onlineBanner) return;
    const t = window.setTimeout(() => setOnlineBanner(null), 4800);
    return () => window.clearTimeout(t);
  }, [onlineBanner]);

  useEffect(() => {
    if (!coopAlert) return;
    const t = window.setTimeout(() => setCoopAlert(null), 6500);
    return () => window.clearTimeout(t);
  }, [coopAlert]);

  // Start background music & Alan's tutorial voice sequence
  useEffect(() => {
    audioEngine.setVolume(profile.soundVolume ?? 0.85);
    audioEngine.setMusicVolume(profile.musicVolume ?? 0.5);
    if ((profile.musicVolume ?? 0.5) > 0) {
      audioEngine.playMusicTrack(THEME_MUSIC_URL);
    }

    let cancelled = false;
    const playTutorialIntro = async () => {
      if (!isTutorial || tutorialIntroPlayedRef.current) return;
      tutorialIntroPlayedRef.current = true;
      await audioEngine.playVoiceLine(TUTORIAL_AUDIO.intro);
      if (!cancelled) {
        await audioEngine.playVoiceLine(TUTORIAL_AUDIO.followSteps);
      }
    };

    playTutorialIntro();

    const unlockAudioOnInteract = () => {
      audioEngine.init();
      if ((profile.musicVolume ?? 0.5) > 0 && audioEngine.isMusicEnabled()) {
        audioEngine.playMusicTrack(THEME_MUSIC_URL);
      }
      if (isTutorial && !tutorialIntroPlayedRef.current) {
        playTutorialIntro();
      }
    };

    window.addEventListener('pointerdown', unlockAudioOnInteract, { once: true });
    window.addEventListener('keydown', unlockAudioOnInteract, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener('pointerdown', unlockAudioOnInteract);
      window.removeEventListener('keydown', unlockAudioOnInteract);
    };
  }, [isTutorial, profile.musicVolume, profile.soundVolume]);

  useEffect(() => {
    if (!containerRef.current) return;

    const engine = new DriftEngine(containerRef.current, initialVehicleRef.current, {
      mapId: initialMapIdRef.current,
      locomotionMode: initialLocomotionRef.current,
      initialHeat: resolvedNoPolice ? 0 : initialHeat,
      disablePolice: resolvedNoPolice,
      gyroEnabled: initialControlsModeRef.current === 'gyro',
      gyroSensitivity: initialGyroSensRef.current,
      steeringDeadzone: initialSteeringDeadzoneRef.current,
      graphicsQuality: initialGraphicsQualityRef.current,
      difficulty: initialDifficultyRef.current,
      character: initialCharacterRef.current,
      allowDerailment,
      careerTraits: initialCareerTraitsRef.current,
      careerBehavior: initialCareerBehaviorRef.current,
      worldTime: initialWorldTimeRef.current,
      worldWeather: initialWorldWeatherRef.current,
      onCareerTraitsUpdate: (traits, behavior) => {
        onUpdateCareerProgressionRef.current?.(traits, behavior);
      },
      onTelemetry: (data) => {
        setTelemetry(data);
      },
      onEscape: () => {
        if (multiplayerCode && wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'coop_escaped' }));
          onUnlockAchievementRef.current?.('online_champion');
        }
        setOnlineBanner('Cerco despistado! +$15.000 · +450 REP — Continue acumulando no modo infinito!');
        onGameFinishRef.current?.({
          driftScore: engineRef.current ? (engineRef.current as unknown as { driftScore: number }).driftScore : 5000,
          copsDestroyed: engineRef.current ? (engineRef.current as unknown as { copsDestroyedCount: number }).copsDestroyedCount : 0,
          escaped: true,
          keepPlaying: true
        });
      },
      onBusted: (reason) => {
        onGameFinishRef.current?.({
          driftScore: engineRef.current ? (engineRef.current as unknown as { driftScore: number }).driftScore : 0,
          copsDestroyed: engineRef.current ? (engineRef.current as unknown as { copsDestroyedCount: number }).copsDestroyedCount : 0,
          escaped: false,
          keepPlaying: false,
          reason
        });
      },
      onEnterLocation: (locationId) => {
        onLocationVisitedRef.current?.(locationId);
      },
      onBuildingDestroyed: () => {
        onUnlockAchievementRef.current?.('demo_wrecker');
        setOnlineBanner('Parede derrubada! Dirija para dentro do prédio e aperte (E) para saquear!');
      },
      onWoodenRampJump: () => {
        onUnlockAchievementRef.current?.('ramp_flyer');
      },
      onCopDestroyed: () => {
        if (multiplayerCode && wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'coop_cop_destroyed' }));
        }
      },
      onRaceTargetReached: () => {
        const myId = selfPeerIdRef.current;
        if (!myId || wsRef.current?.readyState !== WebSocket.OPEN) return;
        const myRunningRace = activeRacesRef.current.find(
          (r) => r.status === 'running' && (r.challengerId === myId || r.opponentId === myId)
        );
        if (myRunningRace && raceClaimSentRef.current !== myRunningRace.raceId) {
          raceClaimSentRef.current = myRunningRace.raceId;
          wsRef.current.send(
            JSON.stringify({ type: 'race_finish_claim', raceId: myRunningRace.raceId })
          );
        }
      },
      onCutsceneComplete: (script: CutsceneScript) => {
        if (cutscenePreviewOnlyRef.current) {
          onExitRef.current();
          return;
        }
        if (script.phase === 'outro') {
          setOnlineBanner(`${script.chapterLabel} concluído! Recompensa adicionada ao perfil!`);
        }
      }
    });

    engineRef.current = engine;

    const preview = cutscenePreviewOnlyRef.current;
    const storyCh = activeStoryChapterRef.current;
    const careerCh = activeCareerChapterRef.current;
    const initialCutscene = preview
      ? buildChapterCutscene(preview.mode, preview.chapterId, 'intro', profileRef.current)
      : storyCh
      ? buildChapterCutscene('story', storyCh.id, 'intro', profileRef.current)
      : careerCh
      ? buildChapterCutscene('career', careerCh.id, 'intro', profileRef.current)
      : null;

    if (initialCutscene) {
      engine.startCutscene(initialCutscene);
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [
    vehicle.id,
    initialHeat,
    isTutorial,
    isTrainingFree,
    disablePolice,
    isCareerSession,
    storyModeChapterId,
    profile.freeRoamCharacterId,
    multiplayerCode,
    allowDerailment
  ]);

  useEffect(() => {
    engineRef.current?.setGyroEnabled(profile.controlsMode === 'gyro');
  }, [profile.controlsMode]);

  useEffect(() => {
    engineRef.current?.setGyroSensitivity(profile.gyroSensitivity ?? 1.0);
  }, [profile.gyroSensitivity]);

  useEffect(() => {
    engineRef.current?.setSteeringDeadzone(profile.steeringDeadzone ?? 0.1);
  }, [profile.steeringDeadzone]);

  useEffect(() => {
    engineRef.current?.setLanguage?.(normalizeLanguage(profile.language));
  }, [profile.language]);

  // Real-Time WebSocket Connection to Public / Private Internet Server
  useEffect(() => {
    if (!multiplayerCode) return;

    let disposed = false;
    let reconnectTimer: number | null = null;
    let telemetryTimer: number | null = null;

    const connect = () => {
      if (disposed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsConnected(true);
        const t = latestTelemetryRef.current;
        ws.send(
          JSON.stringify({
            type: 'join_room',
            roomCode: multiplayerCode,
            name: profile.name,
            carId: vehicle.id,
            color: vehicle.color,
            locomotionMode: t.locomotionMode,
            mapId: t.mapId,
            x: t.playerX,
            y: t.playerY,
            z: t.playerZ,
            rotY: t.playerHeading,
            heatLevel: t.heatLevel
          })
        );

        telemetryTimer = window.setInterval(() => {
          if (ws.readyState !== WebSocket.OPEN) return;
          const curr = latestTelemetryRef.current;
          ws.send(
            JSON.stringify({
              type: 'telemetry',
              x: curr.playerX,
              y: curr.playerY,
              z: curr.playerZ,
              rotY: curr.playerHeading,
              speed: curr.speed,
              driftScore: curr.driftScore,
              locomotionMode: curr.locomotionMode,
              mapId: curr.mapId,
              isPursuing: curr.isPolicePursuing,
              heatLevel: curr.heatLevel
            })
          );
        }, 85);
      };

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.type === 'room_state') {
            selfPeerIdRef.current = msg.selfId;
            setSelfPeerId(msg.selfId);
            setRemotePeers(Array.isArray(msg.players) ? msg.players : []);
            setActiveRaces(Array.isArray(msg.races) ? msg.races : []);
            setChatMessages(Array.isArray(msg.chats) ? msg.chats : []);
          } else if (msg.type === 'player_joined' && msg.player) {
            setRemotePeers((prev) => {
              const filtered = prev.filter((p) => p.id !== msg.player.id);
              return [...filtered, msg.player];
            });
            if (msg.chat) {
              setChatMessages((prev) => [...prev.slice(-39), msg.chat]);
            }
          } else if (msg.type === 'player_update' && msg.player) {
            setRemotePeers((prev) => {
              const idx = prev.findIndex((p) => p.id === msg.player.id);
              if (idx === -1) return [...prev, msg.player];
              const next = [...prev];
              next[idx] = msg.player;
              return next;
            });
          } else if (msg.type === 'player_left') {
            setRemotePeers((prev) => prev.filter((p) => p.id !== msg.id));
          } else if (msg.type === 'chat_message' && msg.message) {
            setChatMessages((prev) => [...prev.slice(-39), msg.message]);
          } else if (msg.type === 'race_update' && msg.race) {
            const race = msg.race as RaceOfferState;
            setActiveRaces((prev) => {
              const filtered = prev.filter((r) => r.raceId !== race.raceId);
              return [...filtered, race];
            });
            if (msg.chat) {
              setChatMessages((prev) => [...prev.slice(-39), msg.chat]);
            }
            if (race.status === 'running') {
              audioEngine.playPhoneBeep();
              setOnlineBanner(`CORRIDA VALENDO $${race.betAmount.toLocaleString()} até ${race.checkpointName}!`);
            }
          } else if (msg.type === 'race_removed') {
            setActiveRaces((prev) => prev.filter((r) => r.raceId !== msg.raceId));
          } else if (msg.type === 'race_finished' && msg.race) {
            const race = msg.race as RaceOfferState;
            setActiveRaces((prev) => prev.filter((r) => r.raceId !== race.raceId));
            if (msg.chat) {
              setChatMessages((prev) => [...prev.slice(-39), msg.chat]);
            }
            const myId = selfPeerIdRef.current;
            if (race.winnerId === myId) {
              onAdjustCashRepRef.current?.(race.betAmount, 300);
              onUnlockAchievementRef.current?.('online_champion');
              audioEngine.playPhoneBeep();
              setOnlineBanner(`VITÓRIA NA APOSTA! +$${race.betAmount.toLocaleString()} & +300 REP!`);
            } else if (race.challengerId === myId || race.opponentId === myId) {
              onAdjustCashRepRef.current?.(-race.betAmount, 50);
              setOnlineBanner(`${race.winnerName ?? 'Rival'} cruzou a chegada primeiro (-$${race.betAmount.toLocaleString()}).`);
            }
          } else if (msg.type === 'coop_sos' && msg.alert) {
            setCoopAlert(msg.alert as CoopAlertState);
            if (msg.chat) {
              setChatMessages((prev) => [...prev.slice(-39), msg.chat]);
            }
            audioEngine.playPhoneBeep();
          } else if (msg.type === 'coop_bonus') {
            engineRef.current?.applyCoopEscapeBoost(Number(msg.escapeBoost) || 25);
            onAdjustCashRepRef.current?.(Number(msg.cashBonus) || 1500, 80);
            if (msg.chat) {
              setChatMessages((prev) => [...prev.slice(-39), msg.chat]);
            }
            setOnlineBanner(`Co-op: ${msg.byName} derrubou viatura! +$${msg.cashBonus} & +${msg.escapeBoost}% fuga!`);
          } else if (msg.type === 'coop_escape_assist') {
            onAdjustCashRepRef.current?.(Number(msg.cashBonus) || 2500, Number(msg.repBonus) || 150);
            onUnlockAchievementRef.current?.('online_champion');
            if (msg.chat) {
              setChatMessages((prev) => [...prev.slice(-39), msg.chat]);
            }
            setOnlineBanner(`Fuga Co-op de ${msg.byName}! +$${msg.cashBonus} bônus da equipe!`);
          }
        } catch {
          // Ignore malformed WS message
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (telemetryTimer !== null) {
          window.clearInterval(telemetryTimer);
          telemetryTimer = null;
        }
        if (!disposed) {
          reconnectTimer = window.setTimeout(connect, 2500);
        }
      };
    };

    connect();

    return () => {
      disposed = true;
      if (telemetryTimer !== null) window.clearInterval(telemetryTimer);
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setWsConnected(false);
      setRemotePeers([]);
      setActiveRaces([]);
    };
  }, [multiplayerCode, profile.name, vehicle.id, vehicle.color]);

  // Sync remote peers and active race finish beacon into the 3D engine
  useEffect(() => {
    engineRef.current?.setRemotePeers(remotePeers);
  }, [remotePeers]);

  useEffect(() => {
    const runningRace = activeRaces.find(
      (r) =>
        r.status === 'running' &&
        (r.challengerId === selfPeerId || r.opponentId === selfPeerId)
    );
    if (runningRace) {
      engineRef.current?.setRaceTarget({
        name: runningRace.checkpointName,
        x: runningRace.targetX,
        z: runningRace.targetZ
      });
    } else {
      raceClaimSentRef.current = null;
      engineRef.current?.setRaceTarget(null);
    }
  }, [activeRaces, selfPeerId]);

  // WebSocket Multiplayer Actions exposed to GameHUD
  const handleCreateRaceBet = useCallback(
    (betAmount: number) => {
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
      if (profile.cash < betAmount) {
        setOnlineBanner('Saldo insuficiente para cobrir essa aposta!');
        return;
      }
      const mapWps = GPS_WAYPOINTS.filter((w) => w.mapId === telemetry.mapId);
      const candidates = mapWps.filter(
        (w) => Math.hypot(w.x - telemetry.playerX, w.z - telemetry.playerZ) > 120
      );
      const chosen =
        (candidates.length > 0 ? candidates : mapWps)[
          Math.floor(Math.random() * Math.max(1, candidates.length || mapWps.length))
        ] ?? GPS_WAYPOINTS[0];

      wsRef.current.send(
        JSON.stringify({
          type: 'race_offer',
          betAmount,
          checkpointName: chosen.name,
          mapId: chosen.mapId,
          targetX: chosen.x,
          targetZ: chosen.z
        })
      );
      audioEngine.playPhoneBeep();
    },
    [profile.cash, telemetry.mapId, telemetry.playerX, telemetry.playerZ]
  );

  const handleAcceptRaceBet = useCallback(
    (raceId: string, betAmount: number) => {
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
      if (profile.cash < betAmount) {
        setOnlineBanner('Saldo insuficiente para aceitar esta aposta!');
        return;
      }
      wsRef.current.send(JSON.stringify({ type: 'race_accept', raceId }));
      audioEngine.playPhoneBeep();
    },
    [profile.cash]
  );

  const handleCancelRaceBet = useCallback((raceId: string) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: 'race_cancel', raceId }));
  }, []);

  const handleSendRoomChat = useCallback((text: string) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: 'chat_message', text }));
  }, []);

  const handleSendCoopSos = useCallback(() => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(
      JSON.stringify({
        type: 'coop_sos',
        message: telemetry.isPolicePursuing
          ? `SOS Heat ${telemetry.heatLevel} em ${telemetry.zoneName}! Preciso de ajuda!`
          : `Comboio reunido em ${telemetry.zoneName}!`
      })
    );
    audioEngine.playPhoneBeep();
  }, [telemetry.heatLevel, telemetry.isPolicePursuing, telemetry.zoneName]);

  const hasActiveGps = Boolean(telemetry.activeGps);
  const storyChapterId = activeStoryChapter?.id ?? null;
  const careerChapterId = activeCareerChapter?.id ?? null;
  const hasCutscenePreview = Boolean(cutscenePreviewOnly);
  const isCutsceneActive = Boolean(telemetry.cutscene?.active);

  // Track live driving milestones during Tutorial Mode
  useEffect(() => {
    if (!isTutorial) return;
    setTutorialState((prev) => {
      const moved = prev.moved || Math.abs(telemetry.speed) > 12;
      const drifted = prev.drifted || telemetry.isDrifting || telemetry.isNitroActive;
      const switchedMode = prev.switchedMode || telemetry.locomotionMode !== initialLocomotionRef.current;
      const usedGps = prev.usedGps || hasActiveGps;
      const allDone = moved && drifted && switchedMode && prev.usedChat && prev.usedShop && usedGps;

      if (
        moved === prev.moved &&
        drifted === prev.drifted &&
        switchedMode === prev.switchedMode &&
        usedGps === prev.usedGps &&
        allDone === prev.completed
      ) {
        return prev;
      }

      return {
        ...prev,
        moved,
        drifted,
        switchedMode,
        usedGps,
        completed: allDone
      };
    });
  }, [
    isTutorial,
    telemetry.speed,
    telemetry.isDrifting,
    telemetry.isNitroActive,
    telemetry.locomotionMode,
    hasActiveGps
  ]);

  // Track live gameplay milestones for achievements
  useEffect(() => {
    const unlockFn = onUnlockAchievementRef.current;
    if (!unlockFn) return;
    const triggerOnce = (id: string) => {
      if (triggeredAchievementsRef.current.has(id)) return;
      triggeredAchievementsRef.current.add(id);
      unlockFn(id);
    };

    const absSpeed = Math.abs(telemetry.speed);
    if (telemetry.isPolicePursuing || (telemetry.heatLevel > 0 && absSpeed > 200)) {
      triggerOnce('speed_200');
    }
    if (absSpeed >= 260) {
      triggerOnce('speed_260');
    }
    if (telemetry.driftScore >= 25000) {
      triggerOnce('drift_king');
    }
    if (telemetry.copsDestroyed >= 1) {
      triggerOnce('cop_smasher');
    }
    if (telemetry.copsDestroyed >= 5) {
      triggerOnce('squad_wrecker');
    }
    if (hasActiveGps) {
      triggerOnce('gps_navigator');
    }
    if (telemetry.locomotionMode === 'on_foot' && absSpeed > 2) {
      triggerOnce('street_walker');
    }
    if (
      (telemetry.locomotionMode === 'motorcycle' || telemetry.locomotionMode === 'bicycle') &&
      absSpeed > 15
    ) {
      triggerOnce('urban_rider');
    }
    if (telemetry.locomotionMode === 'skateboard' && absSpeed > 8) {
      triggerOnce('skate_session');
    }
  }, [
    telemetry.speed,
    telemetry.isPolicePursuing,
    telemetry.heatLevel,
    telemetry.driftScore,
    telemetry.copsDestroyed,
    hasActiveGps,
    telemetry.locomotionMode
  ]);

  // Track Story & Career Chapter Objectives and trigger Victory Outro Cutscene
  useEffect(() => {
    if (hasCutscenePreview || isCutsceneActive || chapterCompletedSentRef.current) return;
    const storyCh = activeStoryChapterRef.current;
    const careerCh = activeCareerChapterRef.current;
    const chapter = storyCh ?? careerCh;
    if (!chapter) return;

    const mode: CutsceneMode = storyCh ? 'story' : 'career';
    const absSpd = Math.round(Math.abs(telemetry.speed));
    if (absSpd > maxSpeedReachedRef.current) {
      maxSpeedReachedRef.current = absSpd;
      setMaxSpeedUi(absSpd);
    }

    const nearMansion =
      telemetry.insideLocationId === 'mansion_escape' ||
      (telemetry.mapId === 'the_chamed' &&
        Math.hypot(telemetry.playerX - 282, telemetry.playerZ - 390) < 38);
    if (nearMansion) {
      visitedMansionInRunRef.current = true;
    }

    let completedNow = false;
    const objType = chapter.objectiveType;
    if (objType === 'drift') {
      completedNow = telemetry.driftScore >= (chapter.targetDriftScore ?? 15000);
    } else if (objType === 'escape') {
      completedNow = telemetry.escapesCompleted >= 1;
    } else if (objType === 'mansion') {
      completedNow = visitedMansionInRunRef.current;
    } else if (objType === 'mansion_and_drift') {
      completedNow =
        visitedMansionInRunRef.current &&
        telemetry.driftScore >= (chapter.targetDriftScore ?? 20000);
    } else if (objType === 'speed_and_escape') {
      completedNow =
        maxSpeedReachedRef.current >= (chapter.targetSpeedKmh ?? 210) &&
        telemetry.escapesCompleted >= 1;
    } else if (objType === 'cinematic') {
      completedNow = true;
    }

    if (completedNow) {
      chapterCompletedSentRef.current = true;
      setChapterDoneUi(true);
      onChapterCompletedRef.current?.(mode, chapter.id);
      const outro = buildChapterCutscene(mode, chapter.id, 'outro', profileRef.current);
      if (outro && engineRef.current) {
        engineRef.current.startCutscene(outro);
      }
    }
  }, [
    hasCutscenePreview,
    storyChapterId,
    careerChapterId,
    isCutsceneActive,
    telemetry.driftScore,
    telemetry.escapesCompleted,
    telemetry.speed,
    telemetry.insideLocationId,
    telemetry.mapId,
    telemetry.playerX,
    telemetry.playerZ
  ]);

  // Track live Daily Mission progress across all objective types
  useEffect(() => {
    if (hasCutscenePreview || isCutsceneActive) {
      lastNitroTickRef.current = null;
      return;
    }

    const activeMap = telemetry.mapId;
    const now = performance.now();

    // Accumulate deltas safely so border crossings credit the right territory
    if (telemetry.driftScore >= prevDriftScoreRef.current) {
      const d = telemetry.driftScore - prevDriftScoreRef.current;
      if (d > 0) {
        sessionDriftByMapRef.current[activeMap] = (sessionDriftByMapRef.current[activeMap] ?? 0) + d;
        sessionDriftByMapRef.current.any = (sessionDriftByMapRef.current.any ?? 0) + d;
      }
    }
    prevDriftScoreRef.current = telemetry.driftScore;

    if (telemetry.escapesCompleted > prevEscapesRef.current) {
      const d = telemetry.escapesCompleted - prevEscapesRef.current;
      sessionEscapesByMapRef.current[activeMap] = (sessionEscapesByMapRef.current[activeMap] ?? 0) + d;
      sessionEscapesByMapRef.current.any = (sessionEscapesByMapRef.current.any ?? 0) + d;
    }
    prevEscapesRef.current = telemetry.escapesCompleted;

    if (telemetry.copsDestroyed > prevCopsRef.current) {
      const d = telemetry.copsDestroyed - prevCopsRef.current;
      sessionCopsByMapRef.current[activeMap] = (sessionCopsByMapRef.current[activeMap] ?? 0) + d;
      sessionCopsByMapRef.current.any = (sessionCopsByMapRef.current.any ?? 0) + d;
    }
    prevCopsRef.current = telemetry.copsDestroyed;

    if (telemetry.destroyedBuildingCount > prevDemolishRef.current) {
      const d = telemetry.destroyedBuildingCount - prevDemolishRef.current;
      sessionDemolishByMapRef.current[activeMap] = (sessionDemolishByMapRef.current[activeMap] ?? 0) + d;
      sessionDemolishByMapRef.current.any = (sessionDemolishByMapRef.current.any ?? 0) + d;
    }
    prevDemolishRef.current = telemetry.destroyedBuildingCount;

    const absSpeed = Math.round(Math.abs(telemetry.speed));
    if (absSpeed > (sessionMaxSpeedByMapRef.current[activeMap] ?? 0)) {
      sessionMaxSpeedByMapRef.current[activeMap] = absSpeed;
    }
    if (absSpeed > (sessionMaxSpeedByMapRef.current.any ?? 0)) {
      sessionMaxSpeedByMapRef.current.any = absSpeed;
    }

    if (telemetry.insideLocationId) {
      if (!sessionInteriorsByMapRef.current[activeMap]) {
        sessionInteriorsByMapRef.current[activeMap] = new Set();
      }
      if (!sessionInteriorsByMapRef.current.any) {
        sessionInteriorsByMapRef.current.any = new Set();
      }
      sessionInteriorsByMapRef.current[activeMap].add(telemetry.insideLocationId);
      sessionInteriorsByMapRef.current.any.add(telemetry.insideLocationId);
    }

    if (telemetry.isNitroActive && !telemetry.isPaused && !telemetry.isBusted) {
      if (lastNitroTickRef.current !== null) {
        const dtSec = Math.min(0.5, Math.max(0, (now - lastNitroTickRef.current) / 1000));
        sessionNitroByMapRef.current[activeMap] = (sessionNitroByMapRef.current[activeMap] ?? 0) + dtSec;
        sessionNitroByMapRef.current.any = (sessionNitroByMapRef.current.any ?? 0) + dtSec;
      }
      lastNitroTickRef.current = now;
    } else {
      lastNitroTickRef.current = null;
    }

    if (now - lastMissionSyncTimeRef.current < 550) return;
    lastMissionSyncTimeRef.current = now;

    const dailyState = ensureDailyMissions(profileRef.current.dailyMissions, profileRef.current.repLevel);
    const updates: Record<string, number> = {};
    let hasUpdates = false;

    for (const mission of dailyState.missions) {
      if (mission.completed) continue;
      if (missionStartProgressRef.current[mission.id] === undefined) {
        missionStartProgressRef.current[mission.id] = mission.progress;
      }
      const base = missionStartProgressRef.current[mission.id];
      const mapKey = mission.mapId;
      let nextProgress = base;

      if (mission.objectiveType === 'drift') {
        nextProgress = base + Math.floor(sessionDriftByMapRef.current[mapKey] ?? 0);
      } else if (mission.objectiveType === 'speed') {
        nextProgress = Math.max(base, sessionMaxSpeedByMapRef.current[mapKey] ?? 0);
      } else if (mission.objectiveType === 'escape') {
        nextProgress = base + (sessionEscapesByMapRef.current[mapKey] ?? 0);
      } else if (mission.objectiveType === 'cops') {
        nextProgress = base + (sessionCopsByMapRef.current[mapKey] ?? 0);
      } else if (mission.objectiveType === 'demolish') {
        nextProgress = base + (sessionDemolishByMapRef.current[mapKey] ?? 0);
      } else if (mission.objectiveType === 'nitro_drift') {
        nextProgress = base + Math.floor(sessionNitroByMapRef.current[mapKey] ?? 0);
      } else if (mission.objectiveType === 'interiors') {
        nextProgress = base + (sessionInteriorsByMapRef.current[mapKey]?.size ?? 0);
      }

      const clamped = Math.min(mission.targetValue, Math.max(mission.progress, nextProgress));
      const lastSynced = lastSyncedMissionProgressRef.current[mission.id] ?? mission.progress;
      if (clamped > lastSynced) {
        lastSyncedMissionProgressRef.current[mission.id] = clamped;
        updates[mission.id] = clamped;
        hasUpdates = true;

        if (clamped >= mission.targetValue && !notifiedMissionIdsRef.current.has(mission.id)) {
          notifiedMissionIdsRef.current.add(mission.id);
          audioEngine.playPickupSound();
          const missionTitle = getLocalizedMissionCopy(mission, lang).title;
          setOnlineBanner(t(lang, 'missions.hudCompleted', { title: missionTitle }));
        }
      }
    }

    if (hasUpdates) {
      onUpdateDailyMissionProgressRef.current?.(updates);
    }
  }, [
    hasCutscenePreview,
    isCutsceneActive,
    lang,
    telemetry.mapId,
    telemetry.driftScore,
    telemetry.escapesCompleted,
    telemetry.copsDestroyed,
    telemetry.destroyedBuildingCount,
    telemetry.speed,
    telemetry.insideLocationId,
    telemetry.isNitroActive,
    telemetry.isPaused,
    telemetry.isBusted
  ]);

  const handleFinishTutorial = useCallback(async () => {
    if (tutorialOutroPlayedRef.current) {
      onCompleteTutorial?.();
      return;
    }
    tutorialOutroPlayedRef.current = true;
    setTutorialState((prev) => ({ ...prev, completed: true }));
    onCompleteTutorial?.();
    await audioEngine.playVoiceLine(TUTORIAL_AUDIO.finished);
    await audioEngine.playVoiceLine(TUTORIAL_AUDIO.cloudSaveTip);
  }, [onCompleteTutorial]);

  useEffect(() => {
    if (isTutorial && tutorialState.completed && !tutorialOutroPlayedRef.current) {
      handleFinishTutorial();
    }
  }, [isTutorial, tutorialState.completed, handleFinishTutorial]);

  const handleTutorialEvent = useCallback((event: 'chat' | 'shop' | 'gps') => {
    if (!isTutorial) return;
    setTutorialState((prev) => {
      const next = {
        ...prev,
        usedChat: prev.usedChat || event === 'chat',
        usedShop: prev.usedShop || event === 'shop',
        usedGps: prev.usedGps || event === 'gps'
      };
      next.completed =
        next.moved && next.drifted && next.switchedMode && next.usedChat && next.usedShop && next.usedGps;
      return next;
    });
  }, [isTutorial]);

  const handleExecuteLocationAction = useCallback(
    (_location: AccessibleLocationDef, action: LocationActionDef): { ok: boolean; message: string } => {
      const now = Date.now();
      const cdUntil = locationCooldowns[action.id] ?? 0;
      if (cdUntil > now) {
        const waitSec = Math.ceil((cdUntil - now) / 1000);
        return { ok: false, message: t(lang, 'loc.cooldown', { sec: waitSec }) };
      }

      if (action.cost > 0 && profile.cash < action.cost) {
        return { ok: false, message: t(lang, 'loc.insufficientCash') };
      }

      if (action.effect === 'clear_police' && !telemetry.isPolicePursuing) {
        return { ok: false, message: t(lang, 'hud.heatClear') };
      }

      const cashDelta = (action.rewardCash ?? 0) - action.cost;
      const repDelta = action.rewardRep ?? 0;
      if (cashDelta !== 0 || repDelta !== 0) {
        onAdjustCashRep?.(cashDelta, repDelta);
      }

      if (action.effect === 'nitro') {
        engineRef.current?.refillNitroAndBoost();
      } else if (action.effect === 'repair') {
        engineRef.current?.repairVehicle();
        engineRef.current?.refuelVehicle(100);
        engineRef.current?.rechargePhoneBattery(100);
        audioEngine.playTacticalReloadSound();
      } else if (action.effect === 'heal_and_nitro' || action.effect === 'combo_pack') {
        engineRef.current?.repairVehicle();
        engineRef.current?.refillNitroAndBoost();
        engineRef.current?.refuelVehicle(100);
        engineRef.current?.rechargePhoneBattery(100);
      } else if (action.effect === 'clear_police') {
        engineRef.current?.clearPolicePursuit();
      } else if (action.effect === 'payout') {
        audioEngine.playPhoneBeep();
      }

      if (action.cooldownSec && action.cooldownSec > 0) {
        setLocationCooldowns((prev) => ({ ...prev, [action.id]: now + action.cooldownSec! * 1000 }));
      }

      if (action.rewardCash) {
        return {
          ok: true,
          message: `${t(lang, 'loc.actionSuccess')} +$${action.rewardCash.toLocaleString()} · +${action.rewardRep ?? 0} ${t(lang, 'common.rep')}`
        };
      }
      return { ok: true, message: t(lang, 'loc.actionSuccess') };
    },
    [lang, locationCooldowns, onAdjustCashRep, profile.cash, telemetry.isPolicePursuing]
  );

  const handleRestartOrRespawn = useCallback(() => {
    if (latestTelemetryRef.current.gameOverReason === 'hp_zero' && engineRef.current) {
      const res = engineRef.current.respawnAtHospital();
      setOnlineBanner(
        t(lang, 'hud.hospitalDischarged', {
          name: res?.hospitalName ?? t(lang, 'loc.type.hospital')
        })
      );
      return;
    }
    onRestart?.();
  }, [lang, onRestart]);

  const activeLocation = telemetry.insideLocationId
    ? ACCESSIBLE_LOCATIONS.find((l) => l.id === telemetry.insideLocationId) ?? null
    : null;

  const photoFilterCss =
    telemetry.isPhotoMode && telemetry.photoCamera?.filter
      ? {
          cyberpunk: 'contrast(1.28) saturate(1.45) hue-rotate(-12deg)',
          vintage: 'sepia(0.38) contrast(1.12) brightness(1.05)',
          noir: 'grayscale(1) contrast(1.4) brightness(0.95)',
          vibrant: 'saturate(1.75) contrast(1.15)',
          dramatic: 'contrast(1.4) brightness(0.9) saturate(1.25)',
          none: 'none'
        }[telemetry.photoCamera.filter] ?? 'none'
      : 'none';

  const madnessBlurPx =
    !telemetry.isPhotoMode && !telemetry.isPaused && telemetry.visionBlur > 0.03
      ? telemetry.visionBlur * 5.2
      : 0;
  const isDead = telemetry.isBusted && telemetry.gameOverReason === 'hp_zero';
  const activeCanvasFilter =
    photoFilterCss !== 'none'
      ? photoFilterCss
      : isDead
      ? 'saturate(0.18) contrast(1.18) brightness(0.74)'
      : madnessBlurPx > 0
      ? `blur(${madnessBlurPx.toFixed(2)}px) contrast(${(1.07 + telemetry.visionBlur * 0.14).toFixed(2)}) saturate(${Math.max(0.24, 0.56 - telemetry.visionBlur * 0.25).toFixed(2)}) brightness(0.95)`
      : 'saturate(0.56) contrast(1.07) brightness(0.95)';

  return (
    <div className="relative w-full h-full bg-zinc-950 overflow-hidden">
      <div
        ref={containerRef}
        style={{ filter: activeCanvasFilter }}
        className="w-full h-full cursor-grab active:cursor-grabbing transition-[filter] duration-700"
      />
      {madnessBlurPx > 0.2 && !isDead && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none z-0 transition-opacity duration-200"
          style={{
            opacity: Math.min(0.65, telemetry.visionBlur * 0.68),
            background:
              'radial-gradient(circle at center, transparent 42%, rgba(127, 29, 29, 0.34) 85%, rgba(9, 9, 11, 0.72) 100%)'
          }}
        />
      )}
      {!telemetry.cutscene?.active && (
        <GameHUD
          telemetry={telemetry}
          profile={profile}
          engineRef={engineRef}
          onExit={onExit}
          onRestart={handleRestartOrRespawn}
          controlsMode={profile.controlsMode}
          isTutorial={isTutorial}
          isTrainingFree={isTrainingFree}
          tutorialState={tutorialState}
          onPurchasePhoneItem={onPurchasePhoneItem}
          onPayToll={onPayToll}
          onMapChanged={onMapChanged}
          onTutorialEvent={handleTutorialEvent}
          onFinishTutorial={handleFinishTutorial}
          onOpenSettings={onOpenSettings}
          onEnterLocation={(locId) => onLocationVisited?.(locId)}
          onSelectHudStyle={onSelectHudStyle}
          onUpdateManualHud={onUpdateManualHud}
          onUpdateHudButtonScales={onUpdateHudButtonScales}
          onSelectGraphicsQuality={onSelectGraphicsQuality}
          onSelectLanguage={onSelectLanguage}
          multiplayerCode={multiplayerCode}
          multiplayerMode={multiplayerMode}
          multiplayerServerName={multiplayerServerName}
          wsConnected={wsConnected}
          selfPeerId={selfPeerId}
          activeRaces={activeRaces}
          chatMessages={chatMessages}
          coopAlert={coopAlert}
          onlineBanner={onlineBanner}
          onCreateRaceBet={handleCreateRaceBet}
          onAcceptRaceBet={handleAcceptRaceBet}
          onCancelRaceBet={handleCancelRaceBet}
          onSendRoomChat={handleSendRoomChat}
          onSendCoopSos={handleSendCoopSos}
        />
      )}

      {/* Compact Chapter Objective & Scene Replay Card for Story / Career Chapters */}
      {!telemetry.cutscene?.active && !telemetry.isPhotoMode && !cutscenePreviewOnly && (activeStoryChapter || activeCareerChapter) && (
        <div className="fixed bottom-24 left-3 sm:left-4 z-20 max-w-xs bg-zinc-950/92 border border-zinc-800 rounded-xl px-3.5 py-2.5 shadow-xl pointer-events-auto">
          {(() => {
            const ch = activeStoryChapter ?? activeCareerChapter!;
            const mode: CutsceneMode = activeStoryChapter ? 'story' : 'career';
            const locCh = activeStoryChapter
              ? localizeStoryChapter(ch.id, ch, lang)
              : localizeCareerChapter(ch.id, ch, lang);
            const isDone = chapterDoneUi || ch.completed;
            let progressLabel = locCh.objectiveText;
            if (ch.objectiveType === 'drift' && ch.targetDriftScore) {
              progressLabel = `${t(lang, 'hud.drift')}: ${Math.min(telemetry.driftScore, ch.targetDriftScore).toLocaleString()} / ${ch.targetDriftScore.toLocaleString()}`;
            } else if (ch.objectiveType === 'mansion_and_drift' && ch.targetDriftScore) {
              progressLabel = `${visitedMansionInRunRef.current ? 'OK' : '...'} · ${t(lang, 'hud.drift')} ${Math.min(telemetry.driftScore, ch.targetDriftScore).toLocaleString()}/${ch.targetDriftScore.toLocaleString()}`;
            } else if (ch.objectiveType === 'speed_and_escape' && ch.targetSpeedKmh) {
              progressLabel = `${Math.min(maxSpeedUi, ch.targetSpeedKmh)}/${ch.targetSpeedKmh} ${t(lang, 'hud.speedUnit')} · ${telemetry.escapesCompleted}/1`;
            } else if (ch.objectiveType === 'escape') {
              progressLabel = `${telemetry.escapesCompleted}/1`;
            }

            return (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#b3893b] flex items-center gap-1 truncate">
                    {isDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-stone-200 shrink-0" />
                    ) : (
                      <Flag className="w-3.5 h-3.5 text-[#b3893b] shrink-0" />
                    )}
                    <span className="truncate">{locCh.title}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const script = buildChapterCutscene(mode, ch.id, 'intro', profile);
                      if (script) engineRef.current?.startCutscene(script);
                    }}
                    className="flex items-center gap-1 px-2 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[10px] font-bold text-zinc-200 transition shrink-0 whitespace-nowrap"
                  >
                    <Film className="w-3 h-3" />
                    <span>{t(lang, 'story.watchCutscene')}</span>
                  </button>
                </div>
                <p className="text-[11px] text-zinc-200 leading-snug">{locCh.objectiveText}</p>
                <span className="text-[10px] font-mono text-zinc-400 tabular-nums">{progressLabel}</span>
              </div>
            );
          })()}
        </div>
      )}

      {telemetry.cutscene?.active && (
        <CutsceneOverlay
          cutscene={telemetry.cutscene}
          language={lang}
          onAdvance={() => engineRef.current?.advanceCutsceneBeat()}
          onSkip={() => engineRef.current?.skipCutscene()}
        />
      )}

      {!telemetry.cutscene?.active && !telemetry.isPhotoMode && activeLocation && (
        <AccessibleLocationModal
          location={activeLocation}
          profile={profile}
          telemetry={telemetry}
          cooldowns={locationCooldowns}
          onExecuteAction={handleExecuteLocationAction}
          onClose={() => engineRef.current?.exitLocation()}
        />
      )}
    </div>
  );
};
