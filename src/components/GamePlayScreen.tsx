import React, { useCallback, useEffect, useRef, useState } from 'react';
import { DriftEngine, GameTelemetry, getMapSpawnPoint } from '../game/threeEngine';
import { GameHUD, TutorialProgressState } from './GameHUD';
import { AccessibleLocationModal } from './AccessibleLocationModal';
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
  CoopAlertState
} from '../types/game';
import { THEME_MUSIC_URL, TUTORIAL_AUDIO, ACCESSIBLE_LOCATIONS, GPS_WAYPOINTS } from '../data/gameData';
import { audioEngine } from '../audio/audioEngine';

interface GamePlayScreenProps {
  vehicle: Vehicle;
  profile: PlayerProfile;
  mapId?: MapId;
  locomotionMode?: LocomotionMode;
  initialHeat?: number;
  isTutorial?: boolean;
  multiplayerCode?: string;
  multiplayerMode?: ServerModeId;
  multiplayerServerName?: string;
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
}

export const GamePlayScreen: React.FC<GamePlayScreenProps> = ({
  vehicle,
  profile,
  mapId,
  locomotionMode,
  initialHeat = 2,
  isTutorial = false,
  multiplayerCode,
  multiplayerMode = 'free_roam',
  multiplayerServerName,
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
  onSelectHudStyle
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<DriftEngine | null>(null);
  const activeMapId: MapId = mapId ?? profile.selectedTrackId ?? 'the_jounnte';
  const activeLocomotion: LocomotionMode = locomotionMode ?? profile.selectedLocomotion ?? 'car';
  const initialSpawn = getMapSpawnPoint(activeMapId);
  const initialMapIdRef = useRef<MapId>(activeMapId);
  const initialLocomotionRef = useRef<LocomotionMode>(activeLocomotion);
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
    heatLevel: isTutorial ? 0 : initialHeat,
    isPolicePursuing: false,
    escapeProgress: 0,
    copCount: isTutorial ? 0 : initialHeat,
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
    canExitVehicle: activeLocomotion !== 'on_foot',
    nearbyVehiclePrompt: null,
    isPhotoMode: false,
    replayTimeline: null,
    photoCamera: null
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

    const engine = new DriftEngine(containerRef.current, vehicle, {
      mapId: initialMapIdRef.current,
      locomotionMode: initialLocomotionRef.current,
      initialHeat: isTutorial ? 0 : initialHeat,
      gyroEnabled: profile.controlsMode === 'gyro',
      graphicsQuality: profile.graphicsQuality,
      difficulty: profile.difficulty ?? 'amador',
      character: profile.character,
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
      }
    });

    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [vehicle, profile.controlsMode, profile.graphicsQuality, profile.difficulty, profile.character, initialHeat, isTutorial, multiplayerCode]);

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

  // Track live driving milestones during Tutorial Mode
  useEffect(() => {
    if (!isTutorial) return;
    setTutorialState((prev) => {
      const moved = prev.moved || Math.abs(telemetry.speed) > 12;
      const drifted = prev.drifted || telemetry.isDrifting || telemetry.isNitroActive;
      const switchedMode = prev.switchedMode || telemetry.locomotionMode !== initialLocomotionRef.current;
      const usedGps = prev.usedGps || Boolean(telemetry.activeGps);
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
    telemetry.activeGps
  ]);

  // Track live gameplay milestones for achievements
  useEffect(() => {
    if (!onUnlockAchievement) return;
    const triggerOnce = (id: string) => {
      if (triggeredAchievementsRef.current.has(id)) return;
      triggeredAchievementsRef.current.add(id);
      onUnlockAchievement(id);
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
    if (telemetry.activeGps) {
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
    onUnlockAchievement,
    telemetry.speed,
    telemetry.isPolicePursuing,
    telemetry.heatLevel,
    telemetry.driftScore,
    telemetry.copsDestroyed,
    telemetry.activeGps,
    telemetry.locomotionMode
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
        return { ok: false, message: `Aguarde ${waitSec}s para repetir esta ação.` };
      }

      if (action.cost > 0 && profile.cash < action.cost) {
        return { ok: false, message: 'Saldo insuficiente para este serviço.' };
      }

      if (action.effect === 'clear_police' && !telemetry.isPolicePursuing) {
        return { ok: false, message: 'Não há perseguição policial ativa no momento.' };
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
        audioEngine.playTacticalReloadSound();
      } else if (action.effect === 'heal_and_nitro' || action.effect === 'combo_pack') {
        engineRef.current?.repairVehicle();
        engineRef.current?.refillNitroAndBoost();
      } else if (action.effect === 'clear_police') {
        engineRef.current?.clearPolicePursuit();
      } else if (action.effect === 'payout') {
        audioEngine.playPhoneBeep();
      }

      if (action.cooldownSec && action.cooldownSec > 0) {
        setLocationCooldowns((prev) => ({ ...prev, [action.id]: now + action.cooldownSec! * 1000 }));
      }

      if (action.effect === 'clear_police') {
        return { ok: true, message: 'Portões fechados: perseguição policial encerrada e viaturas afastadas.' };
      }
      if (action.rewardCash) {
        return {
          ok: true,
          message: `Recebido +$${action.rewardCash.toLocaleString()} e +${action.rewardRep ?? 0} REP!`
        };
      }
      if (action.effect === 'nitro') {
        return { ok: true, message: 'Nitro e fôlego recarregados em 100%.' };
      }
      if (action.effect === 'repair') {
        return { ok: true, message: 'Integridade do veículo restaurada em 100%.' };
      }
      return { ok: true, message: 'Veículo 100% reparado e Nitro carregado no máximo!' };
    },
    [locationCooldowns, onAdjustCashRep, profile.cash, telemetry.isPolicePursuing]
  );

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

  return (
    <div className="relative w-full h-full bg-zinc-950 overflow-hidden">
      <div
        ref={containerRef}
        style={{ filter: photoFilterCss }}
        className="w-full h-full cursor-grab active:cursor-grabbing transition-[filter] duration-150"
      />
      <GameHUD
        telemetry={telemetry}
        profile={profile}
        engineRef={engineRef}
        onExit={onExit}
        onRestart={onRestart}
        controlsMode={profile.controlsMode}
        isTutorial={isTutorial}
        tutorialState={tutorialState}
        onPurchasePhoneItem={onPurchasePhoneItem}
        onPayToll={onPayToll}
        onMapChanged={onMapChanged}
        onTutorialEvent={handleTutorialEvent}
        onFinishTutorial={handleFinishTutorial}
        onOpenSettings={onOpenSettings}
        onEnterLocation={(locId) => onLocationVisited?.(locId)}
        onSelectHudStyle={onSelectHudStyle}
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

      {activeLocation && (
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
