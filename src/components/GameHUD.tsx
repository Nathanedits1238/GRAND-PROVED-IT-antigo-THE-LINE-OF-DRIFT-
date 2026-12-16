import React, { useEffect, useMemo, useState } from 'react';
import {
  GameTelemetry,
  DriftEngine,
  getMapBlocks,
  getAtlasZones,
  getAtlasBorderGates,
  CITY_WORLD_LIMIT
} from '../game/threeEngine';
import { audioEngine, CityEnvironment } from '../audio/audioEngine';
import { THEME_MUSIC_URL, TUTORIAL_AUDIO, ACCESSIBLE_LOCATIONS, HUD_STYLES, DEFAULT_MANUAL_HUD, HUD_BUTTON_SCALE_MIN, HUD_BUTTON_SCALE_MAX } from '../data/gameData';
import {
  HudStyleId,
  HudButtonId,
  HudButtonScales,
  MapId,
  PhoneShopItem,
  PlayerProfile,
  ServerModeId,
  RaceOfferState,
  ServerChatMessage,
  CoopAlertState,
  CameraMode,
  GraphicsQuality,
  ManualHudConfig,
  GameLanguage
} from '../types/game';
import {
  normalizeLanguage,
  t,
  localizeHudStyle,
  localizeMapInfo,
  localizePedBody,
  localizePedDisposition,
  getInventoryLabel
} from '../i18n/translations';
import { InGamePhone, PhoneAppView } from './InGamePhone';
import { PhotoModeModal } from './PhotoModeModal';
import { PauseMenuModal } from './PauseMenuModal';
import { InventoryBar } from './InventoryBar';
import { PhysicalMapModal } from './PhysicalMapModal';
import {
  PedestrianDialogueModal,
  BODY_TYPE_LABELS,
  DISPOSITION_META
} from './PedestrianDialogueModal';
import {
  Camera,
  LogOut,
  Key,
  Pause,
  Flame,
  Shield,
  ShieldAlert,
  Award,
  Zap,
  RotateCcw,
  X,
  Volume2,
  VolumeX,
  CloudRain,
  Wind,
  TrafficCone,
  EyeOff,
  Gamepad2,
  Mouse,
  Car,
  Footprints,
  Smartphone,
  Music,
  Navigation,
  CheckCircle2,
  Circle,
  GraduationCap,
  Settings,
  MapPin,
  Coins,
  DoorOpen,
  Heart,
  AlertTriangle,
  Monitor,
  Globe,
  Swords,
  Users,
  Send,
  Radio,
  ArrowUp,
  GitFork,
  MessageSquarePlus,
  RefreshCw,
  UserRound,
  Backpack,
  Package,
  TrainFront,
  Compass
} from 'lucide-react';

export interface TutorialProgressState {
  moved: boolean;
  drifted: boolean;
  switchedMode: boolean;
  usedChat: boolean;
  usedShop: boolean;
  usedGps: boolean;
  completed: boolean;
}

interface GameHUDProps {
  telemetry: GameTelemetry;
  profile: PlayerProfile;
  engineRef: React.MutableRefObject<DriftEngine | null>;
  onExit: () => void;
  onRestart?: () => void;
  controlsMode?: PlayerProfile['controlsMode'];
  isTutorial?: boolean;
  isTrainingFree?: boolean;
  tutorialState?: TutorialProgressState;
  onPurchasePhoneItem: (item: PhoneShopItem) => boolean;
  onPayToll: (amount: number) => boolean;
  onMapChanged?: (mapId: MapId) => void;
  onTutorialEvent?: (event: 'chat' | 'shop' | 'gps') => void;
  onFinishTutorial?: () => void;
  onOpenSettings?: () => void;
  onEnterLocation?: (locationId: string) => void;
  onSelectHudStyle?: (hudStyle: HudStyleId) => void;
  onUpdateManualHud?: (manualHud: ManualHudConfig) => void;
  onUpdateHudButtonScales?: (scales: HudButtonScales) => void;
  onSelectGraphicsQuality?: (quality: GraphicsQuality) => void;
  onSelectLanguage?: (language: GameLanguage) => void;
  multiplayerCode?: string;
  multiplayerMode?: ServerModeId;
  multiplayerServerName?: string;
  wsConnected?: boolean;
  selfPeerId?: string | null;
  activeRaces?: RaceOfferState[];
  chatMessages?: ServerChatMessage[];
  coopAlert?: CoopAlertState | null;
  onlineBanner?: string | null;
  onCreateRaceBet?: (betAmount: number) => void;
  onAcceptRaceBet?: (raceId: string, betAmount: number) => void;
  onCancelRaceBet?: (raceId: string) => void;
  onSendRoomChat?: (text: string) => void;
  onSendCoopSos?: () => void;
}

const MAP_LABELS: Record<MapId, string> = {
  the_jounnte: 'Mapa 1: The Jounnte',
  the_chamed: 'Mapa 2: The Chamed',
  the_laymed: 'Mapa 3: The Laymed'
};

const ENV_META: Record<CityEnvironment, { label: string; soundLabel: string; colorClass: string }> = {
  rain: {
    label: 'Docas Chuvosos',
    soundLabel: 'Chuva & Asfalto Molhado',
    colorClass: 'text-zinc-300 border-zinc-700'
  },
  intersection: {
    label: 'Cruzamento Urbano',
    soundLabel: 'Trânsito & Cidade',
    colorClass: 'text-amber-300 border-zinc-700'
  },
  highway: {
    label: 'Via Expressa',
    soundLabel: 'Vento de Rodovia',
    colorClass: 'text-zinc-200 border-zinc-700'
  }
};

export const GameHUD: React.FC<GameHUDProps> = ({
  telemetry,
  profile,
  engineRef,
  onExit,
  onRestart,
  controlsMode,
  isTutorial = false,
  isTrainingFree = false,
  tutorialState,
  onPurchasePhoneItem,
  onPayToll,
  onMapChanged,
  onTutorialEvent,
  onFinishTutorial,
  onOpenSettings,
  onEnterLocation,
  onSelectHudStyle,
  onUpdateManualHud,
  onUpdateHudButtonScales,
  onSelectGraphicsQuality,
  onSelectLanguage,
  multiplayerCode,
  multiplayerMode,
  multiplayerServerName,
  wsConnected = false,
  selfPeerId = null,
  activeRaces = [],
  chatMessages = [],
  coopAlert = null,
  onlineBanner = null,
  onCreateRaceBet,
  onAcceptRaceBet,
  onCancelRaceBet,
  onSendRoomChat,
  onSendCoopSos
}) => {
  const lang = normalizeLanguage(profile.language);
  const [ambienceOn, setAmbienceOn] = useState<boolean>(audioEngine.isAmbienceEnabled());
  const [musicOn, setMusicOn] = useState<boolean>(audioEngine.isMusicEnabled());
  const [phoneOpen, setPhoneOpen] = useState<boolean>(false);
  const [phoneApp, setPhoneApp] = useState<PhoneAppView>('home');
  const [dialogueModalOpen, setDialogueModalOpen] = useState<boolean>(false);
  const [inventoryOpen, setInventoryOpen] = useState<boolean>(false);
  const [physicalMapOpen, setPhysicalMapOpen] = useState<boolean>(false);
  const [inventoryFeedback, setInventoryFeedback] = useState<string | null>(null);
  const [mpDockOpen, setMpDockOpen] = useState<boolean>(true);
  const [betAmountChoice, setBetAmountChoice] = useState<number>(1500);
  const [chatInput, setChatInput] = useState<string>('');
  const isPlayerDeadOrBusted = telemetry.isBusted || telemetry.playerHealth <= 0;
  const initialLayout: 'buttons' | 'joystick' | 'gamepad' =
    controlsMode === 'joystick' ? 'joystick' : controlsMode === 'gamepad' ? 'gamepad' : 'buttons';
  const [activeControlLayout, setActiveControlLayout] = useState<'buttons' | 'joystick' | 'gamepad'>(initialLayout);
  const [joystickActive, setJoystickActive] = useState<boolean>(false);
  const [joystickPointerId, setJoystickPointerId] = useState<number | null>(null);
  const [joystickKnob, setJoystickKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const showInventoryFeedback = (msg: string) => {
    setInventoryFeedback(msg);
    window.setTimeout(() => {
      setInventoryFeedback((curr) => (curr === msg ? null : curr));
    }, 2400);
  };

  const resetJoystick = () => {
    setJoystickActive(false);
    setJoystickPointerId(null);
    setJoystickKnob({ x: 0, y: 0 });
    if (engineRef.current && !isPlayerDeadOrBusted) {
      engineRef.current.inputSteer = 0;
      engineRef.current.inputThrottle = 0;
      engineRef.current.inputBrake = 0;
    }
  };

  useEffect(() => {
    if (isPlayerDeadOrBusted || telemetry.isPhotoMode) {
      resetJoystick();
      setPhoneOpen(false);
      setInventoryOpen(false);
      setPhysicalMapOpen(false);
      setDialogueModalOpen(false);
    }
  }, [isPlayerDeadOrBusted, telemetry.isPhotoMode]);

  const updateJoystick = (clientX: number, clientY: number, centerX: number, centerY: number, maxRadius = 38) => {
    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    const knobX = Math.cos(angle) * clampedDist;
    const knobY = Math.sin(angle) * clampedDist;
    setJoystickKnob({ x: knobX, y: knobY });

    if (!engineRef.current || isPlayerDeadOrBusted) return;
    const normX = knobX / maxRadius;
    const normY = knobY / maxRadius;

    // Steering: in threeEngine, negative is right, positive is left
    const deadzone = Math.max(0, Math.min(0.35, profile.steeringDeadzone ?? 0.1));
    const absNormX = Math.abs(normX);
    if (absNormX > deadzone) {
      const remappedX = Math.min(1, (absNormX - deadzone) / Math.max(0.05, 1 - deadzone));
      engineRef.current.inputSteer = -Math.sign(normX) * remappedX;
    } else {
      engineRef.current.inputSteer = 0;
    }

    // Proportional Throttle & Brake
    if (normY < -0.18) {
      engineRef.current.inputThrottle = Math.min(1, Math.abs(normY));
      engineRef.current.inputBrake = 0;
    } else if (normY > 0.18) {
      engineRef.current.inputBrake = Math.min(1, normY);
      engineRef.current.inputThrottle = 0;
    } else {
      engineRef.current.inputThrottle = 0;
      engineRef.current.inputBrake = 0;
    }
  };

  const handleJoystickPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPlayerDeadOrBusted) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    setJoystickPointerId(e.pointerId);
    setJoystickActive(true);
    updateJoystick(e.clientX, e.clientY, centerX, centerY, rect.width * 0.31);
  };

  const handleJoystickPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joystickActive || e.pointerId !== joystickPointerId || isPlayerDeadOrBusted) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    updateJoystick(e.clientX, e.clientY, centerX, centerY, rect.width * 0.31);
  };

  const handleJoystickPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId === joystickPointerId) {
      resetJoystick();
    }
  };

  const rawHudStyle: HudStyleId = profile.hudStyle ?? 'tactical';
  const isManualHud = rawHudStyle === 'manual';
  const manualHud: ManualHudConfig = profile.manualHud ?? DEFAULT_MANUAL_HUD;
  const hudStyle: HudStyleId = isManualHud ? manualHud.baseStyle : rawHudStyle;
  const hudVis = {
    policeHeat: !isManualHud || manualHud.showPoliceHeat,
    zoneAudio: !isManualHud || manualHud.showZoneAudio,
    driftScore: !isManualHud || manualHud.showDriftScore,
    minimap: !isManualHud || manualHud.showMinimap,
    speedometer: !isManualHud || manualHud.showSpeedometer,
    healthBar: !isManualHud || manualHud.showHealthBar,
    nitroBar: !isManualHud || manualHud.showNitroBar,
    vehicleActions: !isManualHud || manualHud.showVehicleActions,
    controlsHint: !isManualHud || manualHud.showControlsHint
  };
  const manualCardStyle: React.CSSProperties | undefined = isManualHud
    ? {
        opacity: manualHud.opacity,
        transform: `scale(${manualHud.scale})`,
        transformOrigin: 'center',
        borderColor: manualHud.accentColor
      }
    : undefined;
  const manualAccentStyle: React.CSSProperties | undefined = isManualHud
    ? { color: manualHud.accentColor }
    : undefined;
  const hudButtonScales: HudButtonScales = profile.hudButtonScales ?? {};
  const getHudBtnScale = (id: HudButtonId): number => {
    const raw = hudButtonScales[id];
    if (typeof raw !== 'number' || !Number.isFinite(raw)) return 1;
    return Math.max(HUD_BUTTON_SCALE_MIN, Math.min(HUD_BUTTON_SCALE_MAX, raw));
  };
  const getHudBtnStyle = (id: HudButtonId): React.CSSProperties | undefined => {
    const s = getHudBtnScale(id);
    return Math.abs(s - 1) > 0.005 ? ({ zoom: s } as React.CSSProperties) : undefined;
  };
  const joyScale = getHudBtnScale('joystick');
  const joyBasePx = Math.round(120 * joyScale);
  const joyKnobPx = Math.round(48 * joyScale);
  const activeHudMeta = HUD_STYLES.find((h) => h.id === rawHudStyle) ?? HUD_STYLES[0];
  const mapBlocks = getMapBlocks(telemetry.mapId);
  const atlasZones = getAtlasZones();
  const atlasGates = getAtlasBorderGates();

  const runningRace = activeRaces.find(
    (r) => r.status === 'running' && (r.challengerId === selfPeerId || r.opponentId === selfPeerId)
  );

  const cycleHudStyle = () => {
    if (!onSelectHudStyle) return;
    const idx = HUD_STYLES.findIndex((h) => h.id === rawHudStyle);
    const next = HUD_STYLES[(idx + 1) % HUD_STYLES.length];
    audioEngine.playPhoneBeep();
    onSelectHudStyle(next.id);
  };

  const openDialogueModal = () => {
    audioEngine.playPhoneBeep();
    setDialogueModalOpen(true);
    engineRef.current?.pauseGame();
  };

  const closeDialogueModal = () => {
    audioEngine.playPhoneBeep();
    setDialogueModalOpen(false);
    engineRef.current?.resumeGame();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isPlayerDeadOrBusted) return;
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        if (e.key === 'Escape' && dialogueModalOpen) {
          audioEngine.playPhoneBeep();
          setDialogueModalOpen(false);
          engineRef.current?.resumeGame();
        }
        return;
      }
      if (e.key === 'Escape') {
        if (dialogueModalOpen) {
          audioEngine.playPhoneBeep();
          setDialogueModalOpen(false);
          engineRef.current?.resumeGame();
        } else if (physicalMapOpen) {
          audioEngine.playPhoneBeep();
          setPhysicalMapOpen(false);
        } else if (inventoryOpen) {
          audioEngine.playPhoneBeep();
          setInventoryOpen(false);
        } else if (phoneOpen) {
          audioEngine.playPhoneBeep();
          setPhoneOpen(false);
        } else if (!telemetry.isPhotoMode && !telemetry.insideLocationId && !isPlayerDeadOrBusted) {
          audioEngine.playPhoneBeep();
          engineRef.current?.togglePause();
        }
        return;
      }
      if ((e.key === 'h' || e.key === 'H') && !telemetry.isPhotoMode && !telemetry.insideLocationId && !isPlayerDeadOrBusted) {
        if (dialogueModalOpen) {
          audioEngine.playPhoneBeep();
          setDialogueModalOpen(false);
          engineRef.current?.resumeGame();
        } else if (!telemetry.isPaused) {
          audioEngine.playPhoneBeep();
          setDialogueModalOpen(true);
          engineRef.current?.pauseGame();
        }
        return;
      }
      if (telemetry.isPaused || telemetry.isPhotoMode) return;
      if (e.key === 'i' || e.key === 'I') {
        audioEngine.playPhoneBeep();
        setPhoneOpen(false);
        setInventoryOpen((prev) => !prev);
        return;
      }
      if (e.key === 'n' || e.key === 'N') {
        audioEngine.playPhoneBeep();
        setInventoryOpen(false);
        setPhysicalMapOpen((prev) => !prev);
        return;
      }
      if (e.key === 'm' || e.key === 'M' || e.key === 't' || e.key === 'T') {
        audioEngine.playPhoneBeep();
        setInventoryOpen(false);
        setPhoneApp('home');
        setPhoneOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phoneOpen, inventoryOpen, physicalMapOpen, dialogueModalOpen, telemetry.isPaused, telemetry.isPhotoMode, telemetry.insideLocationId, isPlayerDeadOrBusted, engineRef]);

  const toggleAmbience = () => {
    const next = !ambienceOn;
    setAmbienceOn(next);
    audioEngine.setAmbienceEnabled(next);
  };

  const toggleMusic = () => {
    const next = !musicOn;
    setMusicOn(next);
    audioEngine.setMusicEnabled(next, THEME_MUSIC_URL);
  };

  const openPhoneOn = (app: PhoneAppView) => {
    audioEngine.playPhoneBeep();
    setPhoneApp(app);
    setPhoneOpen(true);
  };

  const envInfo = ENV_META[telemetry.environment];

  const mapSpan = CITY_WORLD_LIMIT * 2;
  const toMapCoord = (val: number) => ((val + CITY_WORLD_LIMIT) / mapSpan) * 100;
  const toRadarX = (wx: number) => 100 - toMapCoord(wx);
  const toRadarY = (wz: number) => 100 - toMapCoord(wz);
  const headingDeg = (-telemetry.playerHeading * 180) / Math.PI;

  const staticRadarLayers = useMemo(() => {
    const toCoord = (val: number) => ((val + CITY_WORLD_LIMIT) / mapSpan) * 100;
    const rx = (wx: number) => 100 - toCoord(wx);
    const ry = (wz: number) => 100 - toCoord(wz);
    return (
      <>
        {atlasZones.map((zone, idx) => {
          const x1 = rx(zone.maxX);
          const x2 = rx(zone.minX);
          const y1 = ry(zone.maxZ);
          const y2 = ry(zone.minZ);
          const fill =
            zone.label === 'Praia'
              ? '#435b6b'
              : zone.biome === 'forest'
              ? '#2f4235'
              : zone.biome === 'desert'
              ? '#7a6b55'
              : zone.biome === 'bridge'
              ? '#4b525c'
              : '#373d47';
          return (
            <rect
              key={`az_${idx}`}
              x={x1}
              y={y1}
              width={Math.max(1, x2 - x1)}
              height={Math.max(1, y2 - y1)}
              fill={fill}
              opacity={zone.label === 'Praia' ? 0.52 : 0.78}
              rx={zone.biome === 'bridge' ? 0.3 : 1}
            />
          );
        })}

        {mapBlocks.map((b, i) => {
          const x1 = rx(b.maxX);
          const x2 = rx(b.minX);
          const y1 = ry(b.maxZ);
          const y2 = ry(b.minZ);
          return (
            <rect
              key={i}
              x={x1}
              y={y1}
              width={Math.max(0.8, x2 - x1)}
              height={Math.max(0.8, y2 - y1)}
              fill={
                b.biome === 'desert'
                  ? '#926c47'
                  : b.biome === 'forest'
                  ? '#1f4e2d'
                  : b.isAlleyQuarter
                  ? '#334155'
                  : '#1e293b'
              }
              stroke="#0f172a"
              strokeWidth="0.25"
            />
          );
        })}

        {atlasGates.map((gate) => (
          <circle
            key={gate.id}
            cx={rx(gate.x)}
            cy={ry(gate.z)}
            r="1.9"
            fill="#facc15"
            stroke="#0f172a"
            strokeWidth="0.5"
          />
        ))}

        {ACCESSIBLE_LOCATIONS.map((loc) => {
          const px = rx(loc.entryX);
          const py = ry(loc.entryZ);
          return (
            <rect
              key={loc.id}
              x={px - 1.5}
              y={py - 1.5}
              width="3.0"
              height="3.0"
              rx="0.5"
              fill={loc.accentHex}
              stroke="#09090b"
              strokeWidth="0.55"
            />
          );
        })}
      </>
    );
  }, [atlasGates, atlasZones, mapBlocks, mapSpan]);

  const tutorialSteps = tutorialState
    ? [
        { key: 'moved', label: 'Acelere pela pista (W / Acelerar)', done: tutorialState.moved },
        { key: 'drifted', label: 'Faça Drift ou ative Nitro (Espaço / Shift)', done: tutorialState.drifted },
        { key: 'switchedMode', label: 'Entre em um veículo próximo com [F]', done: tutorialState.switchedMode },
        { key: 'usedChat', label: 'Envie msg no GPI Zap', done: tutorialState.usedChat, app: 'chat' as PhoneAppView },
        { key: 'usedShop', label: 'Compre um item no DriftMarket', done: tutorialState.usedShop, app: 'shop' as PhoneAppView },
        { key: 'usedGps', label: 'Trace uma rota no GPI Maps (GPS)', done: tutorialState.usedGps, app: 'gps' as PhoneAppView }
      ]
    : [];
  const completedStepsCount = tutorialSteps.filter((s) => s.done).length;

  return (
    <>
      {!telemetry.isPhotoMode && (
      <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-3 sm:p-4 select-none z-10">
      {/* Top Bar Adapted to Selected HUD Style */}
      {hudStyle === 'racing_pro' && (
        <div className="w-full flex flex-col gap-2">
          {/* Motorsport Full-Width Top Strip with 12-Segment RPM Bar */}
          <div className="w-full bg-zinc-950/95 border border-zinc-800 rounded-xl px-3.5 py-2 shadow-xl flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
            <div className="flex items-center gap-3">
              <div className="flex flex-col leading-tight">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#d4a954]">
                  {profile.name} · {MAP_LABELS[telemetry.mapId]}
                </span>
                <span className="text-xs font-semibold text-zinc-200">
                  {telemetry.zoneName} · {telemetry.isPolicePursuing ? `HEAT ${telemetry.heatLevel}` : 'Patrulha Passiva'}
                </span>
              </div>
            </div>

            {/* 12-Stage RPM Shift Strip */}
            <div className="flex-1 min-w-[160px] max-w-md flex flex-col gap-1">
              <div className="flex justify-between text-[10px] font-mono text-zinc-400 tabular-nums">
                <span>RPM {Math.round(telemetry.rpm)}</span>
                {hudVis.driftScore && (
                  <span className="text-[#d4a954] font-bold" style={manualAccentStyle}>
                    DRIFT {telemetry.driftScore.toLocaleString()} {telemetry.isDrifting ? `(${telemetry.driftCombo}x)` : ''}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-12 gap-1 h-2">
                {Array.from({ length: 12 }).map((_, idx) => {
                  const rpmPct = Math.min(1, Math.max(0, (telemetry.rpm - 900) / 7200));
                  const lit = idx / 12 < rpmPct;
                  const segColor = idx >= 9 ? 'bg-red-800' : idx >= 6 ? 'bg-[#b3893b]' : 'bg-zinc-400';
                  return (
                    <div
                      key={idx}
                      className={`rounded-xs ${lit ? segColor : 'bg-zinc-800'}`}
                    />
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {onSelectHudStyle && (
                <button
                  type="button"
                  onClick={cycleHudStyle}
                  style={getHudBtnStyle('hudStyle')}
                  className="flex items-center gap-1 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-stone-200 text-[11px] font-bold px-2.5 py-1.5 rounded-lg transition whitespace-nowrap"
                  title="Alternar Estilo de HUD"
                >
                  <Monitor className="w-3.5 h-3.5 text-[#d4a954]" />
                  <span>{localizeHudStyle(rawHudStyle, lang)}</span>
                </button>
              )}
              <button
                type="button"
                onClick={toggleAmbience}
                style={getHudBtnStyle('audio')}
                className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-200"
              >
                {ambienceOn ? <Volume2 className="w-3.5 h-3.5 text-[#d4a954]" /> : <VolumeX className="w-3.5 h-3.5 text-zinc-500" />}
              </button>
              <button
                type="button"
                onClick={toggleMusic}
                style={getHudBtnStyle('audio')}
                className={`p-1.5 rounded-lg border ${musicOn ? 'bg-zinc-900 text-[#d4a954] border-[#b3893b]/50' : 'bg-zinc-900 text-zinc-500 border-zinc-700'}`}
              >
                <Music className="w-3.5 h-3.5" />
              </button>
              {!isPlayerDeadOrBusted && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playPhoneBeep();
                      setPhoneOpen(false);
                      setInventoryOpen((prev) => !prev);
                    }}
                    style={getHudBtnStyle('inventory')}
                    className={`flex items-center gap-1 font-bold text-xs px-3 py-1.5 rounded-lg border transition whitespace-nowrap ${
                      inventoryOpen
                        ? 'bg-[#b3893b] text-zinc-950 border-[#d4a954]'
                        : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-100 border-zinc-700'
                    }`}
                    title={inventoryOpen ? getInventoryLabel('exitInventory', lang) : getInventoryLabel('inventory', lang)}
                  >
                    <Backpack className="w-3.5 h-3.5" />
                    <span>{getInventoryLabel('inventory', lang)} (I)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playPhoneBeep();
                      setInventoryOpen(false);
                      setPhoneApp('home');
                      setPhoneOpen((prev) => !prev);
                    }}
                    style={getHudBtnStyle('phone')}
                    className="flex items-center gap-1 bg-stone-200 hover:bg-stone-100 text-zinc-950 font-bold text-xs px-3 py-1.5 rounded-lg transition whitespace-nowrap"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>(M)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playPhoneBeep();
                      setPhoneOpen(false);
                      setInventoryOpen(false);
                      engineRef.current?.pauseGame();
                    }}
                    style={getHudBtnStyle('pause')}
                    className="flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-100 font-bold text-xs px-3 py-1.5 rounded-lg border border-zinc-700 hover:border-amber-500/70 transition whitespace-nowrap"
                  >
                    <Pause className="w-3.5 h-3.5 text-amber-400" />
                    <span>{t(lang, 'hud.paused')}</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <div className={`flex items-start justify-between w-full gap-2 ${hudStyle === 'racing_pro' ? 'mt-2' : ''}`}>
        {/* Top Left: Heat or Tutorial Status, Soundscape & Active GPS */}
        <div className="flex flex-col gap-2">
          {hudStyle === 'minimal' ? (
            (hudVis.policeHeat || hudVis.zoneAudio) && (
              <div
                style={manualCardStyle}
                className="flex items-center gap-2.5 bg-zinc-950/75 border border-zinc-800/80 px-3 py-1.5 rounded-lg pointer-events-auto"
              >
                {hudVis.policeHeat && (
                  <ShieldAlert className={`w-4 h-4 ${telemetry.isPolicePursuing ? 'text-amber-400' : 'text-zinc-400'}`} />
                )}
                <span className="text-xs font-mono font-bold text-zinc-100 tabular-nums">
                  {hudVis.policeHeat && isTutorial
                    ? t(lang, 'title.tutorial').toUpperCase()
                    : hudVis.policeHeat && isTrainingFree
                    ? t(lang, 'training.freeNoPolice').toUpperCase()
                    : hudVis.policeHeat && telemetry.isPolicePursuing
                    ? `HEAT ${telemetry.heatLevel}`
                    : hudVis.zoneAudio
                    ? telemetry.zoneName
                    : t(lang, 'hud.heatClear')}
                </span>
                {hudVis.driftScore && telemetry.isDrifting && (
                  <span className="text-xs font-mono font-bold text-amber-400 tabular-nums" style={manualAccentStyle}>
                    · DRIFT {telemetry.driftCombo}x
                  </span>
                )}
              </div>
            )
          ) : hudStyle === 'retro_led' ? (
            (hudVis.policeHeat || hudVis.zoneAudio) && (
              <div
                style={manualCardStyle}
                className="flex flex-col gap-1.5 bg-[#0b0b0e] border border-red-800/70 px-3.5 py-2 rounded-lg shadow-xl pointer-events-auto"
              >
                {hudVis.policeHeat && (
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[10px] font-mono font-bold text-red-400 tracking-widest uppercase">
                      GPI-84 · {profile.nickname}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-amber-400 tabular-nums" style={manualAccentStyle}>
                      {telemetry.isPolicePursuing ? `HEAT-${telemetry.heatLevel}` : 'PASSIVO'}
                    </span>
                  </div>
                )}
                {hudVis.zoneAudio && (
                  <div className="flex items-center gap-2 text-xs font-mono text-zinc-200">
                    <span className="text-red-300 font-bold">{telemetry.zoneName}</span>
                    <button onClick={toggleAmbience} style={getHudBtnStyle('audio')} className="text-amber-400 hover:text-amber-300" title="Som Ambiente">
                      {ambienceOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-zinc-600" />}
                    </button>
                    <button onClick={toggleMusic} style={getHudBtnStyle('audio')} className={musicOn ? 'text-red-400' : 'text-zinc-600'} title="Trilha Sonora">
                      <Music className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )
          ) : hudStyle === 'tactical' ? (
            <>
              {hudVis.policeHeat && (isTutorial || isTrainingFree ? (
                <div
                  style={manualCardStyle}
                  className="flex items-center gap-2 bg-zinc-900/95 border border-amber-500/50 px-3 py-1.5 rounded-lg shadow-lg pointer-events-auto"
                >
                  <GraduationCap className="w-5 h-5 text-amber-400" style={manualAccentStyle} />
                  <div className="flex flex-col">
                    <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider" style={manualAccentStyle}>
                      {isTutorial
                        ? `${t(lang, 'training.guidedTitle')} · Alan`
                        : t(lang, 'training.advancedTitle')}
                    </span>
                    <span className="text-xs font-bold text-zinc-100">
                      {isTutorial ? t(lang, 'title.tutorial').toUpperCase() : t(lang, 'training.freeNoPolice').toUpperCase()}
                    </span>
                  </div>
                </div>
              ) : (
                <div
                  style={manualCardStyle}
                  className={`flex items-center gap-2 bg-zinc-900/95 border px-3 py-1.5 rounded-lg shadow-lg pointer-events-auto transition-colors ${
                    telemetry.isPolicePursuing ? 'border-amber-500/70' : 'border-zinc-700'
                  }`}
                >
                  <ShieldAlert
                    className={`w-5 h-5 shrink-0 ${
                      telemetry.isPolicePursuing ? 'text-amber-400' : 'text-zinc-400'
                    }`}
                  />
                  <div className="flex flex-col leading-tight">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        telemetry.isPolicePursuing ? 'text-amber-400' : 'text-zinc-400'
                      }`}
                    >
                      {telemetry.isPolicePursuing ? t(lang, 'hud.heat') : t(lang, 'hud.heatClear')}
                    </span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        telemetry.isPolicePursuing ? 'text-sm text-zinc-100' : 'text-xs text-zinc-300'
                      }`}
                    >
                      {telemetry.isPolicePursuing
                        ? `${t(lang, 'hud.heat')} ${telemetry.heatLevel}`
                        : t(lang, 'hud.heatClear')}
                    </span>
                  </div>
                  <div className="ml-2 flex gap-1">
                    {[1, 2, 3, 4, 5].map((lvl) => (
                      <div
                        key={lvl}
                        className={`w-2.5 h-4 rounded-xs transition-colors ${
                          lvl <= telemetry.heatLevel
                            ? telemetry.isPolicePursuing
                              ? 'bg-[#b3893b]'
                              : 'bg-zinc-600'
                            : 'bg-zinc-800'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              ))}

              {/* Dynamic Zone & Audio Soundscape + Music Controls */}
              {hudVis.zoneAudio && (
                <div
                  style={manualCardStyle}
                  className={`flex items-center justify-between gap-2 bg-zinc-900/95 border px-3 py-1.5 rounded-lg shadow-lg pointer-events-auto ${envInfo.colorClass}`}
                >
                  <div className="flex items-center gap-2">
                    {telemetry.environment === 'rain' && <CloudRain className="w-4 h-4 text-zinc-300 shrink-0" />}
                    {telemetry.environment === 'intersection' && <TrafficCone className="w-4 h-4 text-amber-400 shrink-0" />}
                    {telemetry.environment === 'highway' && <Wind className="w-4 h-4 text-zinc-300 shrink-0" />}
                    <div className="flex flex-col leading-tight">
                      <span className="text-[11px] font-bold text-zinc-100">
                        {localizeMapInfo(telemetry.mapId, lang).name} · {telemetry.zoneName}
                      </span>
                      <span className="text-[10px] text-zinc-400">{ambienceOn ? envInfo.soundLabel : t(lang, 'common.off')}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={toggleAmbience}
                      style={getHudBtnStyle('audio')}
                      className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition"
                      title="Alternar som ambiente da cidade"
                    >
                      {ambienceOn ? <Volume2 className="w-3.5 h-3.5 text-amber-400" /> : <VolumeX className="w-3.5 h-3.5 text-zinc-500" />}
                    </button>
                    <button
                      onClick={toggleMusic}
                      style={getHudBtnStyle('audio')}
                      className={`p-1.5 rounded transition border ${
                        musicOn ? 'bg-zinc-950 text-amber-400 border-amber-500/50' : 'bg-zinc-800 text-zinc-500 border-transparent'
                      }`}
                      title="Alternar trilha sonora Overdrive"
                    >
                      <Music className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : null}

          {/* Active GPS Route Indicator */}
          {telemetry.activeGps && (
            <div className="flex items-center justify-between gap-2 bg-zinc-900/95 border border-zinc-600 px-3 py-1.5 rounded-lg shadow-lg pointer-events-auto">
              <button
                type="button"
                onClick={() => openPhoneOn('gps')}
                className="flex items-center gap-2 text-left"
              >
                <Navigation className="w-4 h-4 text-stone-200 shrink-0" />
                <div className="flex flex-col leading-tight">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase">GPS Ativo</span>
                  <span className="text-xs font-mono font-bold text-zinc-100 tabular-nums">
                    {telemetry.activeGps.name} · {telemetry.activeGps.distance}m
                  </span>
                </div>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.setGpsDestination(null)}
                className="p-1 rounded bg-zinc-800 text-zinc-300 hover:text-red-400"
                title="Cancelar rota GPS"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Tutorial Checklist Card */}
          {isTutorial && tutorialState && (
            <div className="bg-zinc-950/95 border border-zinc-700 rounded-xl p-3 shadow-2xl pointer-events-auto w-72 sm:w-80 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-2">
                <div>
                  <span className="text-[10px] font-bold text-[#d4a954] uppercase block">
                    Guia Interativo ({completedStepsCount}/{tutorialSteps.length})
                  </span>
                  <h3 className="text-xs font-bold text-zinc-100">{t(lang, 'training.guidedTitle')} · Alan & GPI</h3>
                </div>
                <button
                  type="button"
                  onClick={() => audioEngine.playVoiceLine(TUTORIAL_AUDIO.followSteps)}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 text-[10px] font-bold shrink-0"
                  title="Ouvir instrução do Alan"
                >
                  <Volume2 className="w-3 h-3" /> Alan
                </button>
              </div>

              <div className="flex flex-col gap-1.5">
                {tutorialSteps.map((step) => (
                  <div
                    key={step.key}
                    className={`flex items-center justify-between gap-2 text-[11px] px-2 py-1 rounded-lg ${
                      step.done ? 'bg-zinc-900 text-stone-300 border border-zinc-700/70' : 'bg-zinc-900/50 text-zinc-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {step.done ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#d4a954] shrink-0" />
                      ) : (
                        <Circle className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      )}
                      <span className={`truncate ${step.done ? 'line-through opacity-75' : 'font-semibold'}`}>
                        {step.label}
                      </span>
                    </div>
                    {step.app && !step.done && (
                      <button
                        type="button"
                        onClick={() => openPhoneOn(step.app!)}
                        className="text-[10px] font-bold px-2 py-0.5 rounded bg-stone-200 text-zinc-950 hover:bg-stone-100 shrink-0"
                      >
                        Abrir
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-1.5 pt-1 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playVoiceLine(TUTORIAL_AUDIO.cloudSaveTip);
                    if (onOpenSettings) {
                      onOpenSettings();
                    }
                  }}
                  className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-[10px] font-bold transition"
                  title="Dica de Alan sobre salvar progresso nas Configurações"
                >
                  <Settings className="w-3 h-3 text-[#d4a954]" />
                  <span>Salvar / Config</span>
                </button>
                {onFinishTutorial && (
                  <button
                    type="button"
                    onClick={onFinishTutorial}
                    className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold transition ${
                      tutorialState.completed
                        ? 'bg-[#b3893b] hover:bg-[#c29747] text-zinc-950'
                        : 'bg-zinc-900 hover:bg-zinc-800 text-stone-200 border border-zinc-700'
                    }`}
                  >
                    {tutorialState.completed ? 'Concluir (+$5k)' : 'Finalizar Treino'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Police Cruiser Disguise & Suspicion Indicator */}
          {telemetry.isDrivingPoliceCruiser && (
            <div
              style={manualCardStyle}
              className={`px-3 py-2 rounded-lg shadow-lg flex flex-col gap-1.5 w-64 border pointer-events-auto transition-colors ${
                telemetry.policeDisguiseBlown
                  ? 'bg-red-950/95 border-red-600/80'
                  : telemetry.policeSuspicion >= 70
                  ? 'bg-zinc-950/95 border-amber-500/80'
                  : 'bg-zinc-950/95 border-sky-500/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                <span
                  className={`flex items-center gap-1.5 ${
                    telemetry.policeDisguiseBlown
                      ? 'text-red-300'
                      : telemetry.policeSuspicion >= 70
                      ? 'text-amber-300'
                      : 'text-sky-300'
                  }`}
                >
                  {telemetry.policeDisguiseBlown ? (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Shield className="w-3.5 h-3.5 shrink-0" />
                  )}
                  {telemetry.policeDisguiseBlown
                    ? 'DISFARCE DESMASCARADO'
                    : 'DISFARCE POLICIAL ATIVO'}
                </span>
                {!telemetry.policeDisguiseBlown && (
                  <span className="font-mono tabular-nums text-zinc-100 bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-700">
                    {Math.max(0, Math.ceil(telemetry.policeDisguiseRemainingSec))}s
                  </span>
                )}
              </div>

              {!telemetry.policeDisguiseBlown ? (
                <>
                  <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-zinc-300">
                    <span>Suspeita da Patrulha</span>
                    <span
                      className={
                        telemetry.policeSuspicion >= 75
                          ? 'text-red-400 font-bold'
                          : telemetry.policeSuspicion >= 40
                          ? 'text-amber-300 font-bold'
                          : 'text-sky-300'
                      }
                    >
                      {telemetry.policeSuspicion}%
                    </span>
                  </div>
                  <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-150 rounded-full ${
                        telemetry.policeSuspicion >= 75
                          ? 'bg-red-500'
                          : telemetry.policeSuspicion >= 40
                          ? 'bg-amber-400'
                          : 'bg-sky-400'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, telemetry.policeSuspicion))}%` }}
                    />
                  </div>
                  <div className="text-[10px] leading-tight text-zinc-300 truncate">
                    {telemetry.policeSuspicionReason
                      ? `⚠ ${telemetry.policeSuspicionReason}`
                      : 'Dirija normalmente (≤105 km/h) para não levantar suspeitas'}
                  </div>
                </>
              ) : (
                <div className="text-[10px] leading-tight text-red-200">
                  {telemetry.policeSuspicionReason || 'Viatura identificada como roubada no rádio'}
                </div>
              )}
            </div>
          )}

          {/* Escape Meter & Line-of-Sight indicator */}
          {(telemetry.escapeProgress > 0 || telemetry.isHiddenFromCops) && telemetry.heatLevel > 0 && (
            <div className="bg-zinc-900/95 border border-zinc-600 px-3 py-1.5 rounded-lg shadow-lg flex flex-col gap-1 w-60">
              <div className="flex justify-between items-center text-[11px] font-bold text-zinc-200">
                <span className="flex items-center gap-1">
                  {telemetry.isHiddenFromCops && <EyeOff className="w-3.5 h-3.5" />}
                  {telemetry.isDrivingPoliceCruiser && telemetry.policeDisguiseActive && !telemetry.policeDisguiseBlown
                    ? 'INFILTRADO — EVADINDO CERCO'
                    : telemetry.isHiddenFromCops
                    ? 'FORA DE VISÃO — DESPISTANDO'
                    : 'DESPISTANDO VIATURAS'}
                </span>
                <span>{telemetry.escapeProgress}%</span>
              </div>
              <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-stone-300 h-full transition-all duration-150 rounded-full"
                  style={{ width: `${telemetry.escapeProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Cops Destroyed & Escapes Accumulated Counters */}
          {(telemetry.copsDestroyed > 0 || telemetry.escapesCompleted > 0) && (
            <div className="bg-zinc-900/95 border border-zinc-700 px-3 py-1 rounded text-xs font-bold text-zinc-300 flex items-center gap-3 w-fit font-mono tabular-nums">
              {telemetry.copsDestroyed > 0 && (
                <span className="text-red-400/90">
                  Viaturas: <strong className="text-zinc-100">{telemetry.copsDestroyed}</strong>
                </span>
              )}
              {telemetry.escapesCompleted > 0 && (
                <span className="text-stone-300">
                  Fugas: <strong className="text-zinc-100">{telemetry.escapesCompleted}</strong>
                </span>
              )}
            </div>
          )}

          {/* Online Multiplayer Server Dock (Races, Bets, Co-op Escape, Chat) */}
          {multiplayerCode && (
            <div className="bg-zinc-950/95 border border-zinc-800 rounded-xl shadow-2xl pointer-events-auto w-72 sm:w-80 overflow-hidden">
              <div className="px-3 py-2 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Globe className={`w-3.5 h-3.5 shrink-0 ${wsConnected ? 'text-stone-200' : 'text-[#d4a954]'}`} />
                  <div className="min-w-0 leading-tight">
                    <div className="text-[11px] font-bold text-zinc-100 truncate">
                      {multiplayerServerName || `Servidor #${multiplayerCode}`}
                    </div>
                    <div className="text-[10px] text-zinc-400 font-mono tabular-nums">
                      #{multiplayerCode} · {telemetry.remotePeers.length + 1} online · {wsConnected ? 'Conectado' : 'Reconectando'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMpDockOpen((v) => !v)}
                  className="text-[10px] font-bold px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 shrink-0"
                >
                  {mpDockOpen ? 'Ocultar' : 'Abrir'}
                </button>
              </div>

              {mpDockOpen && (
                <div className="p-2.5 flex flex-col gap-2">
                  {/* Running Bet Race Banner */}
                  {runningRace && (
                    <div className="bg-zinc-900 border border-[#b3893b] rounded-lg px-2.5 py-2 text-xs">
                      <div className="flex items-center justify-between font-bold text-[#d4a954]">
                        <span>CORRIDA APOSTADA ATIVA</span>
                        <span className="font-mono tabular-nums">${runningRace.betAmount.toLocaleString()}</span>
                      </div>
                      <div className="text-[11px] text-zinc-200 mt-0.5 flex items-center justify-between">
                        <span className="truncate">Meta: {runningRace.checkpointName}</span>
                        {telemetry.raceTargetDistance !== null && telemetry.raceTargetDistance !== undefined && (
                          <span className="font-mono font-bold text-stone-200 tabular-nums shrink-0 ml-2">
                            {telemetry.raceTargetDistance}m
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Race Bet & Co-op Quick Actions */}
                  {!runningRace && (
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <select
                          value={betAmountChoice}
                          onChange={(e) => setBetAmountChoice(Number(e.target.value))}
                          className="h-8 px-2 rounded-lg bg-zinc-900 border border-zinc-700 text-[11px] font-mono font-bold text-stone-200 outline-none"
                        >
                          <option value={500}>$500</option>
                          <option value={1500}>$1.500</option>
                          <option value={3000}>$3.000</option>
                          <option value={5000}>$5.000</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => onCreateRaceBet?.(betAmountChoice)}
                          className="flex-1 h-8 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 font-bold text-[11px] flex items-center justify-center gap-1 whitespace-nowrap transition"
                        >
                          <Swords className="w-3.5 h-3.5" />
                          <span>Apostar Corrida</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSendCoopSos?.()}
                          className="h-8 px-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-stone-200 font-bold text-[11px] flex items-center gap-1 whitespace-nowrap transition"
                          title="Enviar SOS / Fuga Co-op para equipe"
                        >
                          <Radio className="w-3.5 h-3.5" />
                          <span>SOS</span>
                        </button>
                      </div>

                      {multiplayerMode === 'coop_escape' && (
                        <div className="text-[10px] text-zinc-300 bg-zinc-900 border border-zinc-700 rounded px-2 py-1">
                          Co-op ativo: derrubar viaturas acelera +25% a fuga de todo o grupo.
                        </div>
                      )}
                    </div>
                  )}

                  {/* Open Race Offers from Other Players */}
                  {activeRaces.filter((r) => r.status === 'open').length > 0 && (
                    <div className="flex flex-col gap-1">
                      {activeRaces
                        .filter((r) => r.status === 'open')
                        .slice(0, 2)
                        .map((race) => {
                          const isMine = race.challengerId === selfPeerId;
                          return (
                            <div
                              key={race.raceId}
                              className="bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px]"
                            >
                              <div className="min-w-0 leading-tight">
                                <div className="font-bold text-zinc-100 truncate">
                                  {race.challengerName} · ${race.betAmount.toLocaleString()}
                                </div>
                                <div className="text-[10px] text-zinc-400 truncate">Até: {race.checkpointName}</div>
                              </div>
                              {isMine ? (
                                <button
                                  type="button"
                                  onClick={() => onCancelRaceBet?.(race.raceId)}
                                  className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[10px] font-bold shrink-0"
                                >
                                  Cancelar
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onAcceptRaceBet?.(race.raceId, race.betAmount)}
                                  className="px-2.5 py-1 rounded bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 text-[10px] font-bold shrink-0"
                                >
                                  Aceitar
                                </button>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  )}

                  {/* Mini Room Chat */}
                  <div className="bg-zinc-900/80 border border-zinc-800 rounded-lg p-2 flex flex-col gap-1">
                    <div className="max-h-20 overflow-y-auto flex flex-col gap-0.5 text-[10px] leading-snug">
                      {chatMessages.length === 0 ? (
                        <span className="text-zinc-500 flex items-center gap-1">
                          <Users className="w-3 h-3" /> Chat do servidor pronto.
                        </span>
                      ) : (
                        chatMessages.slice(-4).map((m) => (
                          <div key={m.id} className="truncate">
                            <span
                              className={`font-bold ${
                                  m.kind === 'race'
                                    ? 'text-[#d4a954]'
                                    : m.kind === 'coop'
                                    ? 'text-stone-300'
                                    : m.kind === 'system'
                                    ? 'text-zinc-400'
                                    : 'text-zinc-200'
                              }`}
                            >
                              {m.senderName}:{' '}
                            </span>
                            <span className="text-zinc-200">{m.text}</span>
                          </div>
                        ))
                      )}
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!chatInput.trim()) return;
                        onSendRoomChat?.(chatInput.trim());
                        setChatInput('');
                      }}
                      className="flex items-center gap-1 mt-1"
                    >
                      <input
                        type="text"
                        maxLength={100}
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Falar no servidor..."
                        className="flex-1 h-7 px-2 rounded bg-zinc-950 border border-zinc-800 focus:border-amber-500 text-[11px] text-zinc-100 outline-none"
                      />
                      <button
                        type="submit"
                        className="h-7 px-2 rounded bg-zinc-800 hover:bg-zinc-700 text-amber-400 flex items-center justify-center"
                        title="Enviar"
                      >
                        <Send className="w-3 h-3" />
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Center: Drift Combo and Score */}
        {hudVis.driftScore && (hudStyle === 'tactical' || hudStyle === 'retro_led' || isManualHud) && (
          <div className="flex flex-col items-center" style={manualCardStyle}>
            {telemetry.isDrifting && (
              <div
                className={`flex items-center gap-1.5 px-4 py-1 rounded-full mb-1 border ${
                    hudStyle === 'retro_led'
                      ? 'bg-red-950/90 border-red-700 text-red-300'
                      : 'bg-zinc-900 border-[#b3893b] text-[#d4a954]'
                }`}
              >
                <Flame className="w-4 h-4" />
                <span className="text-xs font-black tracking-wider">DRIFT {telemetry.driftCombo}x</span>
              </div>
            )}
            <div
              style={isManualHud ? { borderColor: manualHud.accentColor } : undefined}
              className={`px-5 py-1.5 rounded-xl shadow-xl flex flex-col items-center min-w-[130px] border ${
                hudStyle === 'retro_led'
                  ? 'bg-[#0b0b0e] border-red-800/80'
                  : 'bg-zinc-900/95 border-zinc-700'
              }`}
            >
              <span
                className={`text-[10px] uppercase font-bold tracking-widest flex items-center gap-1 ${
                  hudStyle === 'retro_led' ? 'text-red-400 font-mono' : 'text-zinc-400'
                }`}
              >
                <Award className={`w-3 h-3 ${hudStyle === 'retro_led' ? 'text-red-400' : 'text-amber-400'}`} /> Drift Score
              </span>
              <span
                style={manualAccentStyle}
                className={`text-2xl font-mono font-bold tracking-tight tabular-nums ${
                  hudStyle === 'retro_led' ? 'text-red-400' : 'text-amber-400'
                }`}
              >
                {telemetry.driftScore.toLocaleString()}
              </span>
            </div>
          </div>
        )}

        {/* Top Right: HUD Cycler, Phone Toggle, Exit Button + City Multi-Route Radar Mini-Map */}
        <div className="flex flex-col items-end gap-2">
          {hudStyle !== 'racing_pro' && (
            <div className="flex items-center gap-2 pointer-events-auto">
              {onSelectHudStyle && (
                <button
                  type="button"
                  onClick={cycleHudStyle}
                  style={getHudBtnStyle('hudStyle')}
                  className="hidden sm:flex items-center gap-1.5 bg-zinc-900/95 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 hover:border-amber-500/70 font-bold text-xs px-3 py-2 rounded-lg shadow-lg transition whitespace-nowrap"
                  title="Trocar modelo de HUD"
                >
                  <Monitor className="w-3.5 h-3.5 text-amber-400" />
                  <span>{localizeHudStyle(rawHudStyle, lang)}</span>
                </button>
              )}

              {!isPlayerDeadOrBusted && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playPhoneBeep();
                      setPhoneOpen(false);
                      setInventoryOpen((prev) => !prev);
                    }}
                    style={getHudBtnStyle('inventory')}
                    className={`flex items-center gap-1.5 font-bold text-xs px-3.5 py-2 rounded-lg shadow-lg border transition active:scale-95 whitespace-nowrap ${
                      inventoryOpen
                        ? 'bg-[#b3893b] text-zinc-950 border-[#d4a954]'
                        : 'bg-zinc-900/95 hover:bg-zinc-800 text-zinc-100 border-zinc-700 hover:border-zinc-500'
                    }`}
                    title={inventoryOpen ? getInventoryLabel('exitInventory', lang) : getInventoryLabel('inventory', lang)}
                  >
                    <Backpack className={`w-4 h-4 ${inventoryOpen ? 'text-zinc-950' : 'text-[#d4a954]'}`} />
                    <span>
                      {inventoryOpen
                        ? `${getInventoryLabel('exitInventory', lang)} (I)`
                        : `${getInventoryLabel('inventory', lang)} (I)`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playPhoneBeep();
                      setInventoryOpen(false);
                      setPhoneApp('home');
                      setPhoneOpen((prev) => !prev);
                    }}
                    style={getHudBtnStyle('phone')}
                    className={`flex items-center gap-1.5 font-bold text-xs px-3.5 py-2 rounded-lg shadow-lg border transition active:scale-95 tabular-nums ${
                      (telemetry.phoneBattery ?? 100) <= 0
                        ? 'bg-red-950/90 text-red-200 border-red-700'
                        : phoneOpen
                        ? 'bg-zinc-100 text-zinc-950 border-zinc-200'
                        : 'bg-stone-200 hover:bg-stone-100 text-zinc-950 border-stone-300'
                    }`}
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>
                      {t(lang, 'hud.phone')} (M) · {Math.round(telemetry.phoneBattery ?? 100)}%
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playPhoneBeep();
                      setPhoneOpen(false);
                      setInventoryOpen(false);
                      engineRef.current?.pauseGame();
                    }}
                    style={getHudBtnStyle('pause')}
                    className="flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-100 font-bold text-xs px-3.5 py-2 rounded-lg shadow-lg border border-zinc-700 hover:border-zinc-500 transition active:scale-95 whitespace-nowrap"
                  >
                    <Pause className="w-4 h-4 text-stone-300" />
                    <span>{t(lang, 'hud.paused')} (Esc)</span>
                  </button>
                </>
              )}
            </div>
          )}

          {/* Live Interconnected Atlas Radar */}
          {hudVis.minimap && (
          <div
            style={manualCardStyle}
            className={`p-1.5 rounded-xl shadow-xl hidden sm:flex flex-col items-center border ${
              hudStyle === 'retro_led'
                ? 'bg-[#0b0b0e] border-red-900/80'
                : hudStyle === 'minimal'
                ? 'bg-zinc-950/80 border-zinc-800/80'
                : 'bg-zinc-900/95 border-zinc-700'
            }`}
          >
            <svg
              viewBox="0 0 100 100"
              className={`${
                hudStyle === 'minimal' ? 'w-24 h-24 sm:w-28 sm:h-28' : 'w-32 h-32 sm:w-36 sm:h-36'
              } bg-zinc-950 rounded-lg overflow-hidden`}
            >
              {/* Static Atlas Continents, Blocks, Gates & Accessible Locations (memoized) */}
              {staticRadarLayers}

              {/* Active GPS Route Line & Pin */}
              {telemetry.activeGps && (
                <>
                  <line
                    x1={toRadarX(telemetry.playerX)}
                    y1={toRadarY(telemetry.playerZ)}
                    x2={toRadarX(telemetry.activeGps.x)}
                    y2={toRadarY(telemetry.activeGps.z)}
                    stroke="#e7e5e4"
                    strokeWidth="1.4"
                    strokeDasharray="2 1.2"
                  />
                  <circle
                    cx={toRadarX(telemetry.activeGps.x)}
                    cy={toRadarY(telemetry.activeGps.z)}
                    r="2.8"
                    fill="#e7e5e4"
                    stroke="#09090b"
                    strokeWidth="0.7"
                  />
                </>
              )}

              {/* Police Cruisers (Passive vs Pursuing) */}
              {telemetry.cops.map((cop, idx) => (
                <circle
                  key={idx}
                  cx={toRadarX(cop.x)}
                  cy={toRadarY(cop.z)}
                  r="2.2"
                  fill={telemetry.isPolicePursuing ? '#ef4444' : '#71717a'}
                  stroke={telemetry.isPolicePursuing ? '#d4d4d8' : '#a1a1aa'}
                  strokeWidth="0.7"
                />
              ))}

              {/* Active Bet Race Target Beacon */}
              {runningRace && (
                <>
                  <line
                    x1={toRadarX(telemetry.playerX)}
                    y1={toRadarY(telemetry.playerZ)}
                    x2={toRadarX(runningRace.targetX)}
                    y2={toRadarY(runningRace.targetZ)}
                    stroke="#b3893b"
                    strokeWidth="1.5"
                    strokeDasharray="2 1"
                  />
                  <circle
                    cx={toRadarX(runningRace.targetX)}
                    cy={toRadarY(runningRace.targetZ)}
                    r="3.1"
                    fill="#b3893b"
                    stroke="#09090b"
                    strokeWidth="0.7"
                  />
                </>
              )}

              {/* Online Multiplayer Peers */}
              {telemetry.remotePeers.map((peer) => {
                const peerDeg = (-peer.rotY * 180) / Math.PI;
                return (
                  <g
                    key={peer.id}
                    transform={`translate(${toRadarX(peer.x)}, ${toRadarY(peer.z)}) rotate(${peerDeg})`}
                  >
                    <polygon points="0,-3.2 2.4,2.4 0,1.2 -2.4,2.4" fill="#d4d4d8" stroke="#09090b" strokeWidth="0.55" />
                  </g>
                );
              })}

              {/* Player Arrow */}
              <g transform={`translate(${toRadarX(telemetry.playerX)}, ${toRadarY(telemetry.playerZ)}) rotate(${headingDeg})`}>
                <polygon points="0,-3.8 2.8,3 0,1.5 -2.8,3" fill="#d4a954" stroke="#09090b" strokeWidth="0.6" />
              </g>
            </svg>
            <span className="text-[9px] text-zinc-400 font-bold tracking-wider mt-1 uppercase">
              Atlas • 3 Territórios
            </span>
          </div>
          )}
        </div>
      </div>

      {/* Black Radial Gradient Vignette on Death ("Você morreu") */}
      {telemetry.isBusted && telemetry.gameOverReason === 'hp_zero' && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-30 transition-opacity duration-700"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(0, 0, 0, 0.1) 24%, rgba(0, 0, 0, 0.72) 66%, rgba(0, 0, 0, 0.96) 100%)'
          }}
        />
      )}

      {/* Busted / Zero HP End Screen */}
      {telemetry.isBusted && (
        <div
          className={`relative z-40 self-center px-7 py-6 rounded-2xl text-center shadow-2xl pointer-events-auto max-w-md w-[92%] border ${
            telemetry.gameOverReason === 'hp_zero'
              ? 'bg-zinc-950/90 border-red-900/70'
              : 'bg-zinc-950/95 border-red-800/80'
          }`}
        >
          <h2
            className={`tracking-wide font-display ${
              telemetry.gameOverReason === 'hp_zero'
                ? 'text-4xl sm:text-5xl font-bold text-red-600'
                : 'text-2xl sm:text-3xl font-black text-red-400 uppercase'
            }`}
          >
            {telemetry.gameOverReason === 'hp_zero' ? t(lang, 'hud.youDied') : t(lang, 'hud.busted')}
          </h2>
          <p className="text-zinc-300 text-xs sm:text-sm mt-2">
            {telemetry.gameOverReason === 'hp_zero' ? t(lang, 'hud.youDiedDesc') : t(lang, 'hud.bustedDesc')}
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2 bg-zinc-900/90 border border-zinc-800 rounded-xl p-3 font-mono tabular-nums">
            <div>
              <span className="text-[10px] text-zinc-500 block uppercase">{t(lang, 'hud.drift')}</span>
              <span className="text-sm font-bold text-amber-400/90">
                {telemetry.driftScore.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-zinc-500 block uppercase">{t(lang, 'title.copsDestroyed')}</span>
              <span className="text-sm font-bold text-zinc-100">{telemetry.copsDestroyed}</span>
            </div>
            <div>
              <span className="text-[10px] text-zinc-500 block uppercase">{t(lang, 'title.escapes')}</span>
              <span className="text-sm font-bold text-stone-300">{telemetry.escapesCompleted}</span>
            </div>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row gap-2.5 justify-center">
            {onRestart && (
              <button
                type="button"
                onClick={onRestart}
                className="flex-1 bg-stone-200 hover:bg-stone-100 text-zinc-950 font-bold px-5 py-2.5 rounded-lg text-sm transition whitespace-nowrap"
              >
                {telemetry.gameOverReason === 'hp_zero'
                  ? t(lang, 'hud.respawnHospital')
                  : t(lang, 'hud.restartRun')}
              </button>
            )}
            <button
              type="button"
              onClick={onExit}
              className="flex-1 bg-red-900 hover:bg-red-800 border border-red-700/60 text-zinc-100 font-bold px-5 py-2.5 rounded-lg text-sm transition whitespace-nowrap"
            >
              {t(lang, 'hud.returnMenu')}
            </button>
          </div>
        </div>
      )}

      {/* Border Crossing Toll Notification Overlay */}
      {telemetry.borderPrompt && !telemetry.isBusted && (
        <div className="self-center bg-zinc-950 border border-[#b3893b] px-6 py-5 rounded-xl text-center shadow-2xl pointer-events-auto max-w-md w-[92%]">
          <div className="inline-flex items-center gap-1.5 bg-zinc-900 border border-zinc-700 text-[#d4a954] px-3 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider mb-2">
            <MapPin className="w-3.5 h-3.5" />
            <span>Placa de Fronteira • Pedágio</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-bold text-zinc-100 leading-tight">
            Quer ir para {telemetry.borderPrompt.toMapName}?
          </h2>

          <p className="text-zinc-400 text-xs sm:text-sm mt-2">
            Para cruzar a ponte e entrar neste território, pague a taxa de travessia ou dê meia volta para continuar em{' '}
            <span className="font-bold text-zinc-100">{MAP_LABELS[telemetry.borderPrompt.fromMap]}</span>.
          </p>

          <div className="mt-3 flex items-center justify-center gap-4 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs">
            <div className="flex items-center gap-1.5 text-[#d4a954] font-bold">
              <Coins className="w-4 h-4" />
              <span>Pedágio: ${telemetry.borderPrompt.tollCost.toLocaleString()}</span>
            </div>
            <span className="text-zinc-600">|</span>
            <div className={`font-mono font-bold ${profile.cash >= telemetry.borderPrompt.tollCost ? 'text-stone-200' : 'text-red-400'}`}>
              Seu Saldo: ${profile.cash.toLocaleString()}
            </div>
          </div>

          {profile.cash < telemetry.borderPrompt.tollCost && (
            <div className="mt-2.5 bg-red-950/90 border border-red-800 text-red-200 text-xs font-bold px-3 py-2 rounded-lg">
              Dinheiro insuficiente para o pedágio. Dê meia volta e faça drift ou fuja da polícia para juntar saldo.
            </div>
          )}

          <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              disabled={profile.cash < telemetry.borderPrompt.tollCost}
              onClick={() => {
                const prompt = telemetry.borderPrompt;
                if (!prompt) return;
                if (onPayToll(prompt.tollCost)) {
                  audioEngine.playPhoneBeep();
                  engineRef.current?.confirmBorderCrossing(prompt.gateId);
                  onMapChanged?.(prompt.toMap);
                }
              }}
              className={`flex-1 py-2.5 px-4 rounded-lg font-bold text-sm transition flex items-center justify-center gap-1.5 ${
                profile.cash >= telemetry.borderPrompt.tollCost
                  ? 'bg-stone-200 hover:bg-stone-100 text-zinc-950 shadow-lg cursor-pointer'
                  : 'bg-zinc-900 text-zinc-500 border border-zinc-800 cursor-not-allowed'
              }`}
            >
              <span>Sim — Pagar ${telemetry.borderPrompt.tollCost.toLocaleString()}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const prompt = telemetry.borderPrompt;
                if (!prompt) return;
                audioEngine.playPhoneBeep();
                engineRef.current?.declineBorderCrossing(prompt.gateId);
              }}
              className="flex-1 py-2.5 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 font-bold text-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-[#d4a954]" />
              <span>Não — Dar Meia Volta</span>
            </button>
          </div>
        </div>
      )}

      {/* Fictional Interactive Smartphone Overlay */}
      <InGamePhone
        isOpen={phoneOpen}
        initialApp={phoneApp}
        onClose={() => setPhoneOpen(false)}
        telemetry={telemetry}
        profile={profile}
        engineRef={engineRef}
        onPurchaseItem={onPurchasePhoneItem}
        onTutorialEvent={onTutorialEvent}
        onOpenPhysicalMap={() => setPhysicalMapOpen(true)}
      />

      {inventoryFeedback && (
        <div className="self-center pointer-events-none bg-zinc-950/95 border border-zinc-600 px-3.5 py-1.5 rounded-lg shadow-xl text-xs font-bold text-stone-200">
          {inventoryFeedback}
        </div>
      )}

      {/* Live Online & Destruction Notifications */}
      {onlineBanner && (
        <div className="self-center pointer-events-none bg-zinc-950/95 border border-[#b3893b] px-4 py-2 rounded-xl shadow-2xl text-xs font-bold text-[#d4a954] text-center max-w-md">
          {onlineBanner}
        </div>
      )}

      {coopAlert && (
        <div className="self-center pointer-events-auto bg-zinc-950/95 border border-zinc-600 px-4 py-2 rounded-xl shadow-2xl flex items-center gap-3 max-w-md">
          <Radio className="w-4 h-4 text-[#d4a954] shrink-0" />
          <div className="min-w-0 flex-1 text-xs">
            <span className="font-bold text-stone-200 block">{coopAlert.fromName} enviou SOS</span>
            <span className="text-zinc-300 truncate block">{coopAlert.message}</span>
          </div>
          <button
            type="button"
            onClick={() =>
              engineRef.current?.setGpsDestination({
                name: `SOS · ${coopAlert.fromName}`,
                x: coopAlert.x,
                z: coopAlert.z
              })
            }
            className="px-2.5 py-1.5 rounded-lg bg-stone-200 hover:bg-stone-100 text-zinc-950 text-[11px] font-bold whitespace-nowrap shrink-0"
          >
            Ir Ajudar
          </button>
        </div>
      )}

      {/* Nearby Accessible Location Entry Prompt */}
      {telemetry.nearbyLocation &&
        !telemetry.insideLocationId &&
        !telemetry.borderPrompt &&
        !telemetry.isBusted && (
          <div className="self-center pointer-events-auto bg-zinc-950/95 border border-zinc-600 rounded-xl px-4 py-2.5 shadow-2xl flex items-center gap-3 max-w-md">
            <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-700 flex items-center justify-center text-[#d4a954] shrink-0">
              <DoorOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#d4a954]">
                {telemetry.nearbyLocation.type === 'house'
                  ? `${t(lang, 'hud.houseTip')} · ${telemetry.nearbyLocation.distance}m`
                  : `${t(lang, 'hud.enterLocation')} · ${telemetry.nearbyLocation.distance}m`}
              </div>
              <div className="text-xs sm:text-sm font-bold text-zinc-100 truncate">
                {telemetry.nearbyLocation.name}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const targetId = telemetry.nearbyLocation?.id;
                if (!targetId) return;
                engineRef.current?.enterLocation(targetId);
                onEnterLocation?.(targetId);
              }}
              style={getHudBtnStyle('enterLocation')}
              className="px-3.5 py-2 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 text-xs font-bold whitespace-nowrap shrink-0 transition"
            >
              [E]
            </button>
          </div>
        )}

      {/* Live Pedestrian Speech & Respawn Memory Bubble */}
      {telemetry.pedestrianBubble && !telemetry.insideLocationId && !telemetry.isBusted && (
        <div className="self-center pointer-events-auto bg-zinc-950/95 border border-zinc-700 rounded-xl px-4 py-3 shadow-2xl max-w-lg w-[92%] sm:w-auto flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-zinc-900 border border-zinc-700 flex items-center justify-center text-amber-400 shrink-0 mt-0.5">
            <UserRound className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="font-bold text-zinc-50">{telemetry.pedestrianBubble.name}</span>
              <span className="text-zinc-400">
                {localizePedBody(telemetry.pedestrianBubble.bodyType, lang)}
                {telemetry.pedestrianBubble.heightCm
                  ? ` · ${(telemetry.pedestrianBubble.heightCm / 100).toFixed(2)}m`
                  : ''}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${DISPOSITION_META[telemetry.pedestrianBubble.disposition].borderClass} ${DISPOSITION_META[telemetry.pedestrianBubble.disposition].textClass}`}
              >
                {localizePedDisposition(telemetry.pedestrianBubble.disposition, lang)}
              </span>
              {telemetry.pedestrianBubble.isRemembered && (
                <span className="text-[10px] font-semibold text-amber-300">
                  Lembrou após respawn ({telemetry.pedestrianBubble.respawnCount}x)
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-zinc-100 mt-1 leading-snug">
              "{telemetry.pedestrianBubble.text}"
            </p>
            <div className="flex items-center gap-2 mt-2">
              <button
                type="button"
                onClick={openDialogueModal}
                style={getHudBtnStyle('npcDialogue')}
                className="px-2.5 py-1 rounded-md bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 text-[11px] font-bold transition"
              >
                Responder (H)
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.respawnPedestrian(telemetry.pedestrianBubble?.npcId)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-[11px] font-semibold transition"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Respawnar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Center & Controls */}
      <div className="flex flex-col items-center gap-2.5 w-full">
        {/* Fallen / Police Vulnerability Alert Banner */}
        {(telemetry.isFallen || telemetry.vulnerableSeconds > 0) &&
          !telemetry.isBusted &&
          !telemetry.borderPrompt && (
            <div className="bg-red-950/95 border border-red-500/80 px-4 py-2 rounded-xl shadow-2xl flex items-center gap-3 max-w-md">
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
              <div className="flex flex-col leading-tight">
                <span className="text-xs font-bold text-red-300 uppercase tracking-wider">
                  {telemetry.isFallen
                    ? `Você caiu e está rolando! (-${telemetry.lastFallDamage} HP)`
                    : 'Atordoado após a queda'}
                </span>
                <span className="text-[11px] font-semibold text-zinc-200 tabular-nums">
                  {telemetry.heatLevel > 0
                    ? `Vulnerável à polícia por ${telemetry.vulnerableSeconds.toFixed(1)}s`
                    : `Recuperando equilíbrio (${telemetry.vulnerableSeconds.toFixed(1)}s)`}
                </span>
              </div>
            </div>
          )}

        {/* Roofless Vehicle Lean / Balance Risk Indicator */}
        {!telemetry.isFallen &&
          telemetry.leanInstability >= 20 &&
          (telemetry.locomotionMode === 'motorcycle' ||
            telemetry.locomotionMode === 'bicycle' ||
            telemetry.locomotionMode === 'skateboard') && (
            <div className="bg-zinc-900/95 border border-amber-500/70 px-3.5 py-1.5 rounded-lg shadow-xl flex flex-col gap-1 w-56">
              <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider tabular-nums">
                <span className={telemetry.leanInstability >= 70 ? 'text-red-400' : 'text-amber-400'}>
                  Risco de Queda (Inclinação)
                </span>
                <span className="text-zinc-100">{telemetry.leanInstability}%</span>
              </div>
              <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-75 ${
                    telemetry.leanInstability >= 70 ? 'bg-red-500' : 'bg-amber-400'
                  }`}
                  style={{ width: `${telemetry.leanInstability}%` }}
                />
              </div>
            </div>
          )}

        {/* Contextual Vehicle Controls (Enter / Exit / Steal) & Photo Mode */}
        {!isPlayerDeadOrBusted && hudVis.vehicleActions && (
        <div className="flex flex-wrap items-center justify-center gap-2 pointer-events-auto">
          {/* Contextual Vehicle Action */}
          {telemetry.locomotionMode !== 'on_foot' ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={telemetry.isFallen}
                onClick={() => engineRef.current?.exitCurrentVehicle()}
                style={getHudBtnStyle('vehicleAction')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold shadow-xl transition border active:scale-95 ${
                  telemetry.isFallen
                    ? 'bg-zinc-900 text-zinc-600 border-zinc-800 cursor-not-allowed'
                    : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border-zinc-600'
                }`}
                title="Deixar veículo estacionado no local e andar a pé (Tecla F)"
              >
                <LogOut className="w-4 h-4 text-amber-400/80" />
                <span>
                  {telemetry.locomotionMode.startsWith('train')
                    ? 'Sair do Trem (F)'
                    : telemetry.isDrivingPoliceCruiser
                    ? 'Sair da Viatura (F)'
                    : 'Sair do Veículo (F)'}
                </span>
              </button>
              {telemetry.trainMode && (
                <>
                  <div className="bg-zinc-900/95 border border-zinc-700 px-3.5 py-2 rounded-xl shadow-xl flex items-center gap-2 text-xs font-bold text-stone-200">
                    <TrainFront className="w-4 h-4 text-[#d4a954] shrink-0" />
                    <span>{telemetry.trainMode === 'steam' ? 'Trem a Vapor (Trilhos de Metal)' : 'Trem Elétrico (Trilhos Catenária)'} · {telemetry.trainSpeed} km/h</span>
                    {telemetry.isTrainDerailed && (
                      <span className="text-red-500 font-bold">DESCARRILHADO</span>
                    )}
                  </div>

                  {telemetry.trainStationName && (
                    <div className="bg-zinc-900/95 border border-zinc-700 px-3.5 py-2 rounded-xl shadow-xl flex items-center gap-2 text-xs font-bold text-zinc-200">
                      <MapPin className="w-3.5 h-3.5 text-[#d4a954]" />
                      <span>Estação {telemetry.trainStationName}</span>
                    </div>
                  )}

                  {telemetry.trainSwitchPrompt && (
                    <button
                      type="button"
                      onClick={() => engineRef.current?.toggleNearbyRailroadSwitch()}
                      style={getHudBtnStyle('vehicleAction')}
                      className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold shadow-xl transition border bg-zinc-800 hover:bg-zinc-700 text-stone-200 border-[#b3893b]/60 active:scale-95 cursor-pointer"
                      title="Alternar agulha do desvio (Tecla E)"
                    >
                      <GitFork className="w-4 h-4 text-[#d4a954]" />
                      <span>
                        [E] {telemetry.trainSwitchPrompt.label}: {telemetry.trainSwitchPrompt.isSiding ? 'Desvio / Linha Morta' : 'Linha Principal'}
                      </span>
                    </button>
                  )}

                  {telemetry.isTrainNearBuffer && (
                    <div className="bg-red-950/95 border border-red-800 px-3.5 py-2 rounded-xl shadow-xl flex items-center gap-2 text-xs font-bold text-red-300">
                      <AlertTriangle className="w-4 h-4 text-red-400" />
                      <span>FIM DE LINHA · BARREIRA ATINGIDA (Marcha Ré com S)</span>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : telemetry.nearbyVehiclePrompt ? (
            telemetry.nearbyVehiclePrompt.action === 'steal_police' ? (
              <button
                type="button"
                disabled={telemetry.isFallen}
                onClick={() => engineRef.current?.stealNearbyPoliceCar(telemetry.nearbyVehiclePrompt!.id)}
                style={getHudBtnStyle('vehicleAction')}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold shadow-xl transition border bg-slate-900 hover:bg-slate-800 text-sky-100 border-sky-500/70 active:scale-95 whitespace-nowrap shrink-0"
                title="Roubar viatura policial e ativar disfarce furtivo temporário (Tecla F)"
              >
                <Shield className="w-4 h-4 text-sky-400 shrink-0" />
                <span>Roubar Viatura · Disfarce (F) · {telemetry.nearbyVehiclePrompt.distance}m</span>
              </button>
            ) : telemetry.nearbyVehiclePrompt.action === 'steal' ? (
              <button
                type="button"
                disabled={telemetry.isFallen}
                onClick={() => engineRef.current?.stealNearbyCivilianCar()}
                style={getHudBtnStyle('vehicleAction')}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold shadow-xl transition border bg-red-900 hover:bg-red-800 text-zinc-100 border-red-700/70 active:scale-95 whitespace-nowrap shrink-0"
                title="Roubar carro do cidadão civil (+25 Heat Policial) (Tecla F)"
              >
                <Car className="w-4 h-4" />
                <span>Roubar Veículo (F) · {telemetry.nearbyVehiclePrompt.distance}m</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={telemetry.isFallen}
                onClick={() =>
                  engineRef.current?.enterParkedVehicle(telemetry.nearbyVehiclePrompt!.id)
                }
                style={getHudBtnStyle('vehicleAction')}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold shadow-xl transition border bg-stone-200 hover:bg-stone-100 text-zinc-950 border-stone-300 active:scale-95 whitespace-nowrap shrink-0"
                title={`Entrar no ${telemetry.nearbyVehiclePrompt.name} (Tecla F)`}
              >
                <Key className="w-4 h-4" />
                <span>{telemetry.nearbyVehiclePrompt.mode.startsWith('train') ? 'Entrar no Trem (F)' : 'Entrar no Veículo (F)'} · {telemetry.nearbyVehiclePrompt.name}</span>
              </button>
            )
          ) : (
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-zinc-950/85 border border-zinc-800 text-zinc-400 text-xs font-medium shadow-md">
              <Footprints className="w-3.5 h-3.5 text-zinc-300" />
              <span>A pé · Aproxime-se de um veículo ou roube um carro com [F]</span>
            </div>
          )}

          {/* Contextual Bench Sit / Stand Action */}
          {telemetry.locomotionMode === 'on_foot' &&
            !telemetry.isFallen &&
            !telemetry.isBusted &&
            !telemetry.insideLocationId &&
            (telemetry.isSitting || telemetry.nearbyBench) && (
              <button
                type="button"
                onClick={() => engineRef.current?.toggleSitOnBench()}
                style={getHudBtnStyle('benchSit')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold shadow-xl transition border active:scale-95 ${
                  telemetry.isSitting
                    ? 'bg-stone-200 hover:bg-stone-100 text-zinc-950 border-stone-300'
                    : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border-zinc-600'
                }`}
                title={
                  telemetry.isSitting
                    ? 'Levantar do banco e continuar a pé (Tecla G)'
                    : `${telemetry.nearbyBench?.label ?? 'Banco'} (Tecla G)`
                }
              >
                <Footprints className="w-4 h-4" />
                <span>
                  {telemetry.isSitting
                    ? 'Levantar do Banco (G)'
                    : `Sentar no Banco (G) · ${telemetry.nearbyBench?.distance ?? 0}m`}
                </span>
              </button>
            )}

          {/* Manual Pedestrian Dialogue & Memory Creator Button */}
          <button
            type="button"
            onClick={openDialogueModal}
            style={getHudBtnStyle('npcDialogue')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold shadow-xl transition border active:scale-95 ${
              telemetry.nearbyPedestrian
                ? 'bg-amber-700 hover:bg-amber-600 text-zinc-100 border-amber-500/60'
                : 'bg-zinc-900/95 hover:bg-zinc-800 text-zinc-200 border-zinc-700'
            }`}
            title="Criar diálogos manuais para pedestres, salvar falas e testar memória após respawn (Tecla H)"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>
              {telemetry.nearbyPedestrian
                ? `Diálogo: ${telemetry.nearbyPedestrian.name} · ${BODY_TYPE_LABELS[telemetry.nearbyPedestrian.bodyType]}${
                    telemetry.nearbyPedestrian.heightCm
                      ? ` (${(telemetry.nearbyPedestrian.heightCm / 100).toFixed(2).replace('.', ',')}m)`
                      : ''
                  } (H)`
                : 'Criar Diálogo NPC (H)'}
            </span>
          </button>

          {/* Photo Mode & Replay Button */}
          <button
            type="button"
            onClick={() => engineRef.current?.enterPhotoMode()}
            style={getHudBtnStyle('photoMode')}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold shadow-xl transition border bg-zinc-900 hover:bg-zinc-800 text-zinc-100 border-zinc-700 active:scale-95"
            title="Abrir Modo Foto com Replay de até 5 minutos (Tecla P)"
          >
            <Camera className="w-4 h-4 text-zinc-300" />
            <span>Modo Foto & Replay (P)</span>
          </button>
        </div>
        )}

        {/* Contextual Nearby 3D Pickup Prompt - Visible only near world collectibles */}
        {!isPlayerDeadOrBusted && !telemetry.isPaused && !telemetry.isPhotoMode && telemetry.nearbyPickup && (
          <button
            type="button"
            onClick={() => {
              const res = engineRef.current?.collectNearbyPickup();
              if (res?.message) showInventoryFeedback(res.message);
            }}
            style={getHudBtnStyle('pickupItem')}
            className="pointer-events-auto flex items-center gap-2 px-4 py-2 rounded-xl bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 font-bold text-xs shadow-xl border border-[#d4a954] transition active:scale-95"
          >
            <Package className="w-4 h-4" />
            <span>
              {getInventoryLabel('pickupPrompt', lang)}: {telemetry.nearbyPickup.name} (Slot {telemetry.nearbyPickup.slotIndex})
            </span>
          </button>
        )}

        {/* On-Demand 8-Slot (+2 Bag Expansion) Inventory Overlay Drawer */}
        <InventoryBar
          isOpen={inventoryOpen && !isPlayerDeadOrBusted && !telemetry.isPaused && !telemetry.isPhotoMode}
          onClose={() => setInventoryOpen(false)}
          telemetry={telemetry}
          engineRef={engineRef}
          language={lang}
          onOpenPhysicalMap={() => setPhysicalMapOpen(true)}
          onActionFeedback={showInventoryFeedback}
        />

        {/* Speedometer, HP & Energy/Nitro Bars Styled by Selected HUD */}
        {(hudVis.speedometer || hudVis.healthBar || hudVis.nitroBar) && (hudStyle === 'racing_pro' ? (
          <div style={manualCardStyle} className="bg-zinc-950/95 border border-zinc-700 px-5 py-2.5 rounded-xl shadow-2xl flex items-center gap-5">
            {hudVis.healthBar && (
              <div className="flex flex-col gap-1 w-28">
                <div className="flex justify-between text-[10px] font-bold tabular-nums">
                  <span className="text-zinc-300">HP</span>
                  <span className={telemetry.playerHealth <= 30 ? 'text-red-400' : 'text-zinc-100'}>
                    {telemetry.playerHealth}%
                  </span>
                </div>
                <div className="w-full bg-zinc-800 h-2 rounded-xs overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      telemetry.playerHealth <= 30 ? 'bg-red-700' : telemetry.playerHealth <= 60 ? 'bg-amber-600' : 'bg-stone-300'
                    }`}
                    style={{ width: `${telemetry.playerHealth}%` }}
                  />
                </div>
              </div>
            )}

            {hudVis.speedometer && (
              <div className="flex items-center gap-3 border-x border-zinc-800 px-5">
                <div
                  style={isManualHud ? { backgroundColor: manualHud.accentColor } : undefined}
                  className="w-10 h-10 rounded-lg bg-[#b3893b] text-zinc-950 font-display text-2xl font-bold flex items-center justify-center tabular-nums"
                >
                  {telemetry.locomotionMode === 'on_foot'
                    ? 'P'
                    : telemetry.locomotionMode === 'skateboard'
                    ? 'S'
                    : telemetry.locomotionMode === 'bicycle'
                    ? 'B'
                    : telemetry.gear}
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl font-mono font-bold text-zinc-50 tracking-tight tabular-nums">
                    {Math.abs(telemetry.speed)}
                  </span>
                  <span className="text-xs font-bold text-[#d4a954]" style={manualAccentStyle}>KM/H</span>
                </div>
              </div>
            )}

            {hudVis.nitroBar && (
              <div className="flex flex-col gap-1 w-28">
                <div className="flex justify-between text-[10px] font-bold text-[#d4a954] tabular-nums" style={manualAccentStyle}>
                  <span>{telemetry.locomotionMode === 'car' || telemetry.locomotionMode === 'motorcycle' ? 'NOS' : 'FOLEGO'}</span>
                  <span>{telemetry.nitroAmount}%</span>
                </div>
                <div className="w-full bg-zinc-800 h-2 rounded-xs overflow-hidden">
                  <div
                    className={`h-full transition-all duration-100 ${telemetry.isNitroActive ? 'bg-stone-200' : 'bg-[#b3893b]'}`}
                    style={{ width: `${telemetry.nitroAmount}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        ) : hudStyle === 'minimal' ? (
          <div style={manualCardStyle} className="flex items-center gap-4 bg-zinc-950/80 border border-zinc-800 px-4 py-1.5 rounded-xl">
            {hudVis.speedometer && (
              <span className="text-3xl font-mono font-bold text-zinc-50 tabular-nums">
                {Math.abs(telemetry.speed)} <span className="text-xs text-[#d4a954]" style={manualAccentStyle}>KM/H</span>
              </span>
            )}
            {hudVis.healthBar && (
              <span className={`text-xs font-mono font-bold tabular-nums ${telemetry.playerHealth <= 30 ? 'text-red-400' : 'text-stone-200'}`}>
                HP {telemetry.playerHealth}%
              </span>
            )}
            {hudVis.nitroBar && (
              <span className="text-xs font-mono text-amber-300 font-bold tabular-nums" style={manualAccentStyle}>
                NOS {telemetry.nitroAmount}%
              </span>
            )}
          </div>
        ) : hudStyle === 'retro_led' ? (
          <div style={manualCardStyle} className="bg-[#0b0b0e] border-2 border-red-900/80 px-5 py-2.5 rounded-xl shadow-2xl flex items-center gap-4 sm:gap-6">
            {/* Segmented LED HP */}
            {hudVis.healthBar && (
              <div className="flex flex-col gap-1 w-28">
                <div className="flex justify-between text-[10px] font-mono font-bold text-red-400 tabular-nums">
                  <span>CHASSI HP</span>
                  <span>{telemetry.playerHealth}%</span>
                </div>
                <div className="grid grid-cols-10 gap-0.5 h-2.5">
                  {Array.from({ length: 10 }).map((_, idx) => (
                    <div
                      key={idx}
                      className={
                        idx * 10 < telemetry.playerHealth
                          ? telemetry.playerHealth <= 30
                            ? 'bg-red-500'
                            : 'bg-amber-400'
                          : 'bg-zinc-900'
                      }
                    />
                  ))}
                </div>
              </div>
            )}

            {hudVis.speedometer && (
              <div className="flex items-baseline gap-2 border-x border-red-950 px-4">
                <span className="text-4xl sm:text-5xl font-mono font-bold text-red-500 tracking-tighter tabular-nums">
                  {String(Math.abs(telemetry.speed)).padStart(3, '0')}
                </span>
                <div className="flex flex-col leading-none font-mono">
                  <span className="text-[11px] font-bold text-amber-400" style={manualAccentStyle}>KM/H</span>
                  <span className="text-[10px] text-red-400">
                    G-{telemetry.gear}
                  </span>
                </div>
              </div>
            )}

            {/* Segmented LED NOS */}
            {hudVis.nitroBar && (
              <div className="flex flex-col gap-1 w-28">
                <div className="flex justify-between text-[10px] font-mono font-bold text-amber-400 tabular-nums" style={manualAccentStyle}>
                  <span>NITRO LED</span>
                  <span>{telemetry.nitroAmount}%</span>
                </div>
                <div className="grid grid-cols-10 gap-0.5 h-2.5">
                  {Array.from({ length: 10 }).map((_, idx) => (
                    <div
                      key={idx}
                      className={idx * 10 < telemetry.nitroAmount ? 'bg-red-500' : 'bg-zinc-900'}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div style={manualCardStyle} className="flex items-end justify-center gap-3 sm:gap-4">
            {hudVis.healthBar && (
              <div
                style={isManualHud ? { borderColor: manualHud.accentColor } : undefined}
                className="bg-zinc-900/95 border border-zinc-700 px-4 py-2.5 rounded-xl shadow-xl flex flex-col gap-1 w-32 sm:w-36"
              >
                <div className="flex justify-between text-[10px] font-bold tabular-nums">
                  <span className="flex items-center gap-1 text-zinc-300">
                    <Heart className="w-3 h-3 text-red-400/80" />
                    HP
                  </span>
                  <span className={telemetry.playerHealth <= 30 ? 'text-red-400' : 'text-zinc-100'}>
                    {telemetry.playerHealth}%
                  </span>
                </div>
                <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-150 ${
                      telemetry.playerHealth <= 30
                        ? 'bg-red-700'
                        : telemetry.playerHealth <= 60
                        ? 'bg-amber-600'
                        : 'bg-stone-300'
                    }`}
                    style={{ width: `${telemetry.playerHealth}%` }}
                  />
                </div>
              </div>
            )}

            {hudVis.speedometer && (
              <div
                style={isManualHud ? { borderColor: manualHud.accentColor } : undefined}
                className="bg-zinc-900/95 border border-zinc-700 px-5 py-2.5 rounded-xl shadow-2xl flex items-baseline gap-2"
              >
                <span className="text-4xl sm:text-5xl font-mono font-bold text-zinc-50 tracking-tighter tabular-nums">
                  {Math.abs(telemetry.speed)}
                </span>
                <div className="flex flex-col items-start leading-none">
                  <span className="text-xs font-bold text-amber-400" style={manualAccentStyle}>KM/H</span>
                  <span className="text-[10px] text-zinc-400 font-semibold uppercase">
                    {telemetry.locomotionMode === 'on_foot'
                      ? 'À PÉ'
                      : telemetry.locomotionMode === 'skateboard'
                      ? 'SKATE'
                      : telemetry.locomotionMode === 'bicycle'
                      ? 'BIKE'
                      : telemetry.locomotionMode === 'motorcycle'
                      ? `MOTO M${telemetry.gear}`
                      : `MARCHA ${telemetry.gear}`}
                  </span>
                </div>
              </div>
            )}

            {hudVis.nitroBar && (
              <div
                style={isManualHud ? { borderColor: manualHud.accentColor } : undefined}
                className="bg-zinc-900/95 border border-zinc-700 px-4 py-2.5 rounded-xl shadow-xl flex flex-col gap-1 w-36"
              >
                <div className="flex justify-between text-[10px] font-bold text-amber-400 tabular-nums" style={manualAccentStyle}>
                  <span className="flex items-center gap-1">
                    <Zap className="w-3 h-3 text-amber-400" style={manualAccentStyle} />
                    {telemetry.locomotionMode === 'car' || telemetry.locomotionMode === 'motorcycle' ? 'NOS' : 'FOLEGO'}
                  </span>
                  <span>{telemetry.nitroAmount}%</span>
                </div>
                <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-100 ${
                      telemetry.isNitroActive ? 'bg-stone-200' : 'bg-[#b3893b]'
                    }`}
                    style={{ width: `${telemetry.nitroAmount}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        ))}

        {/* Interactive Virtual Controls Overlay (Buttons, Joystick, Gamepad) - HIDDEN ON DEATH */}
        {!isPlayerDeadOrBusted && (
          <div className="w-full flex flex-col items-center gap-2 pointer-events-auto">
            {/* Quick Layout Switcher & Gamepad / Mouse Hardware Badge */}
            <div className="flex flex-wrap items-center justify-between w-full px-2 gap-2 text-xs">
              <div
                style={getHudBtnStyle('layoutSwitcher')}
                className="flex items-center gap-1 bg-zinc-950/90 p-1 rounded-xl border border-zinc-800 shadow-lg"
              >
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playPhoneBeep();
                    setActiveControlLayout('buttons');
                  }}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1.5 ${
                    activeControlLayout === 'buttons'
                      ? 'bg-stone-200 text-zinc-950 shadow-md'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                  title="Layout Clássico de Botões Touch"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Botões</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playPhoneBeep();
                    setActiveControlLayout('joystick');
                  }}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1.5 ${
                    activeControlLayout === 'joystick'
                      ? 'bg-stone-200 text-zinc-950 shadow-md'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                  title="Joystick Analógico Virtual 360°"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Joystick</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playPhoneBeep();
                    setActiveControlLayout('gamepad');
                  }}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1.5 ${
                    activeControlLayout === 'gamepad'
                      ? 'bg-stone-200 text-zinc-950 shadow-md'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                  title="Controles de Console Gamepad (D-Pad, ABXY, Triggers)"
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>Gamepad</span>
                </button>
              </div>

              {/* Hardware Device Connected Badge */}
              <div className="flex items-center gap-2">
                {telemetry.isGamepadConnected ? (
                  <div className="flex items-center gap-1.5 bg-zinc-900/95 border border-zinc-700 text-stone-200 text-[11px] font-semibold px-2.5 py-1 rounded-xl shadow">
                    <Gamepad2 className="w-3.5 h-3.5 text-[#d4a954]" />
                    <span>Gamepad: {telemetry.gamepadName || 'Conectado'}</span>
                  </div>
                ) : (
                  <div className="hidden sm:flex items-center gap-1.5 bg-zinc-950/85 border border-zinc-800 text-zinc-400 text-[11px] font-medium px-2.5 py-1 rounded-xl">
                    <Mouse className="w-3.5 h-3.5 text-zinc-400" />
                    <span>Mouse & Teclado Compatíveis</span>
                  </div>
                )}
              </div>
            </div>

            {/* Layout 1: Classic Touch Buttons */}
            {activeControlLayout === 'buttons' && (
              <div className="w-full flex items-center justify-between px-2">
                {/* Steering Left / Right */}
                <div className="flex items-center gap-2">
                  <button
                    onPointerDown={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputSteer = 1; }}
                    onPointerUp={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputSteer = 0; }}
                    onPointerLeave={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputSteer = 0; }}
                    style={getHudBtnStyle('steerLeft')}
                    className="w-16 h-16 rounded-xl bg-zinc-900/90 active:bg-[#b3893b] active:text-zinc-950 border border-zinc-700 text-zinc-100 font-bold text-xl flex items-center justify-center shadow-lg transition select-none"
                    title="Virar para Esquerda"
                  >
                    ◀
                  </button>
                  <button
                    onPointerDown={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputSteer = -1; }}
                    onPointerUp={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputSteer = 0; }}
                    onPointerLeave={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputSteer = 0; }}
                    style={getHudBtnStyle('steerRight')}
                    className="w-16 h-16 rounded-xl bg-zinc-900/90 active:bg-[#b3893b] active:text-zinc-950 border border-zinc-700 text-zinc-100 font-bold text-xl flex items-center justify-center shadow-lg transition select-none"
                    title="Virar para Direita"
                  >
                    ▶
                  </button>
                </div>

                {/* Actions Right */}
                <div className="flex items-center gap-2">
                  <button
                    onPointerDown={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputHandbrake = true; }}
                    onPointerUp={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputHandbrake = false; }}
                    onPointerLeave={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputHandbrake = false; }}
                    style={getHudBtnStyle('driftJump')}
                    className="px-3.5 h-16 rounded-xl bg-zinc-800/90 active:bg-[#b3893b] text-zinc-100 active:text-zinc-950 font-bold text-xs flex flex-col items-center justify-center border border-zinc-600 shadow-lg transition select-none"
                  >
                    {telemetry.locomotionMode === 'on_foot' ? (
                      <ArrowUp className="w-4 h-4 mb-0.5" />
                    ) : (
                      <RotateCcw className="w-4 h-4 mb-0.5" />
                    )}
                    <span>
                      {telemetry.locomotionMode === 'skateboard'
                        ? 'MANOBRA'
                        : telemetry.locomotionMode === 'on_foot'
                        ? 'PULO'
                        : 'DRIFT'}
                    </span>
                  </button>

                  <button
                    onPointerDown={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputNitro = true; }}
                    onPointerUp={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputNitro = false; }}
                    onPointerLeave={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputNitro = false; }}
                    style={getHudBtnStyle('nitroSprint')}
                    className="px-3.5 h-16 rounded-xl bg-zinc-900/90 active:bg-stone-200 active:text-zinc-950 text-zinc-100 font-bold text-xs flex flex-col items-center justify-center border border-zinc-700 shadow-lg transition select-none"
                  >
                    <Zap className="w-4 h-4 mb-0.5 text-[#d4a954]" />
                    <span>
                      {telemetry.locomotionMode === 'car' || telemetry.locomotionMode === 'motorcycle' ? 'NITRO' : 'SPRINT'}
                    </span>
                  </button>

                  <button
                    onPointerDown={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputBrake = 1; }}
                    onPointerUp={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputBrake = 0; }}
                    onPointerLeave={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputBrake = 0; }}
                    style={getHudBtnStyle('brake')}
                    className="w-16 h-16 rounded-xl bg-red-950/90 active:bg-red-800 text-zinc-100 font-bold text-xs flex flex-col items-center justify-center border border-red-800/70 shadow-lg transition select-none"
                  >
                    <span>{telemetry.locomotionMode === 'on_foot' ? 'RECUAR' : 'FREIO'}</span>
                  </button>

                  <button
                    onPointerDown={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputThrottle = 1; }}
                    onPointerUp={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputThrottle = 0; }}
                    onPointerLeave={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputThrottle = 0; }}
                    style={getHudBtnStyle('accelerate')}
                    className="w-20 h-16 rounded-xl bg-stone-200 hover:bg-stone-100 active:bg-stone-300 text-zinc-950 font-bold text-sm flex flex-col items-center justify-center border border-stone-300 shadow-lg transition select-none"
                  >
                    <span>
                      {telemetry.locomotionMode === 'on_foot'
                        ? 'ANDAR'
                        : telemetry.locomotionMode === 'bicycle'
                        ? 'PEDALAR'
                        : telemetry.locomotionMode === 'skateboard'
                        ? 'REMAR'
                        : 'ACELERAR'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Layout 2: Virtual Analog Joystick */}
            {activeControlLayout === 'joystick' && (
              <div className="w-full flex items-center justify-between px-2 sm:px-4">
                {/* 360° Proportional Virtual Joystick Base */}
                <div className="flex flex-col items-center gap-1">
                  <div
                    onPointerDown={handleJoystickPointerDown}
                    onPointerMove={handleJoystickPointerMove}
                    onPointerUp={handleJoystickPointerUp}
                    onPointerCancel={handleJoystickPointerUp}
                    className="rounded-full bg-zinc-950/90 border-2 border-zinc-700 shadow-2xl relative flex items-center justify-center touch-none select-none active:border-[#b3893b] cursor-grab active:cursor-grabbing backdrop-blur-sm"
                    style={{
                      width: `${joyBasePx}px`,
                      height: `${joyBasePx}px`,
                      background: 'radial-gradient(circle, rgba(39, 39, 42, 0.6) 0%, rgba(9, 9, 11, 0.95) 100%)'
                    }}
                  >
                    {/* Directional Cross Markers */}
                    <span className="absolute top-1 text-[9px] text-zinc-500 font-mono font-bold pointer-events-none">▲</span>
                    <span className="absolute bottom-1 text-[9px] text-zinc-500 font-mono font-bold pointer-events-none">▼</span>
                    <span className="absolute left-1.5 text-[9px] text-zinc-500 font-mono font-bold pointer-events-none">◀</span>
                    <span className="absolute right-1.5 text-[9px] text-zinc-500 font-mono font-bold pointer-events-none">▶</span>

                    {/* Joystick Thumb Knob */}
                    <div
                      className={`rounded-full border-2 shadow-xl flex items-center justify-center pointer-events-none font-bold text-xs ${
                        joystickActive
                          ? 'bg-[#b3893b] border-[#d4a954] text-zinc-950 scale-105'
                          : 'bg-zinc-800 text-zinc-300 border-zinc-600'
                      }`}
                      style={{
                        width: `${joyKnobPx}px`,
                        height: `${joyKnobPx}px`,
                        transform: `translate(${joystickKnob.x}px, ${joystickKnob.y}px)`,
                        transition: joystickActive ? 'none' : 'transform 0.15s ease-out'
                      }}
                    >
                      <div className="w-4 h-4 rounded-full bg-zinc-900/40" />
                    </div>
                  </div>
                  <span className="text-[10px] text-zinc-400 font-semibold tracking-wider uppercase">
                    Joystick Analógico
                  </span>
                </div>

                {/* Action Buttons Right */}
                <div className="flex items-center gap-2">
                  <button
                    onPointerDown={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputHandbrake = true; }}
                    onPointerUp={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputHandbrake = false; }}
                    onPointerLeave={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputHandbrake = false; }}
                    style={getHudBtnStyle('driftJump')}
                    className="w-14 h-14 rounded-xl bg-zinc-800/90 active:bg-[#b3893b] text-zinc-100 active:text-zinc-950 font-bold text-xs flex flex-col items-center justify-center border border-zinc-600 shadow-lg transition select-none"
                  >
                    {telemetry.locomotionMode === 'on_foot' ? (
                      <ArrowUp className="w-4 h-4 mb-0.5" />
                    ) : (
                      <RotateCcw className="w-4 h-4 mb-0.5" />
                    )}
                    <span className="text-[10px]">
                      {telemetry.locomotionMode === 'skateboard'
                        ? 'MANOBRA'
                        : telemetry.locomotionMode === 'on_foot'
                        ? 'PULO'
                        : 'DRIFT'}
                    </span>
                  </button>

                  <button
                    onPointerDown={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputNitro = true; }}
                    onPointerUp={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputNitro = false; }}
                    onPointerLeave={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputNitro = false; }}
                    style={getHudBtnStyle('nitroSprint')}
                    className="w-14 h-14 rounded-xl bg-zinc-900/90 active:bg-stone-200 active:text-zinc-950 text-zinc-100 font-bold text-xs flex flex-col items-center justify-center border border-zinc-700 shadow-lg transition select-none"
                  >
                    <Zap className="w-4 h-4 mb-0.5 text-[#d4a954]" />
                    <span className="text-[10px]">
                      {telemetry.locomotionMode === 'car' || telemetry.locomotionMode === 'motorcycle' ? 'NITRO' : 'SPRINT'}
                    </span>
                  </button>

                  <button
                    onPointerDown={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputBrake = 1; }}
                    onPointerUp={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputBrake = 0; }}
                    onPointerLeave={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputBrake = 0; }}
                    style={getHudBtnStyle('brake')}
                    className="w-14 h-14 rounded-xl bg-red-950/90 active:bg-red-800 text-zinc-100 font-bold text-xs flex flex-col items-center justify-center border border-red-800/70 shadow-lg transition select-none"
                  >
                    <span className="text-[10px]">{telemetry.locomotionMode === 'on_foot' ? 'RECUAR' : 'FREIO'}</span>
                  </button>

                  <button
                    onPointerDown={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputThrottle = 1; }}
                    onPointerUp={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputThrottle = 0; }}
                    onPointerLeave={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputThrottle = 0; }}
                    style={getHudBtnStyle('accelerate')}
                    className="w-18 h-18 rounded-xl bg-stone-200 hover:bg-stone-100 active:bg-stone-300 text-zinc-950 font-bold text-sm flex flex-col items-center justify-center border border-stone-300 shadow-xl transition select-none"
                  >
                    <span className="text-xs">
                      {telemetry.locomotionMode === 'on_foot'
                        ? 'ANDAR'
                        : telemetry.locomotionMode === 'bicycle'
                        ? 'PEDALAR'
                        : telemetry.locomotionMode === 'skateboard'
                        ? 'REMAR'
                        : 'ACELERAR'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Layout 3: Console Gamepad Overlay (D-Pad, Triggers, ABXY Diamond) */}
            {activeControlLayout === 'gamepad' && (
              <div className="w-full flex items-center justify-between px-2 sm:px-4">
                {/* Left Side: Triggers L1/L2 and Cross D-Pad */}
                <div className="flex flex-col items-center gap-1.5">
                  {/* Shoulder Buttons L1 & L2 */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onPointerDown={() => {
                        audioEngine.playPhoneBeep();
                      }}
                      style={getHudBtnStyle('dpad')}
                      className="px-2.5 py-1 rounded-md bg-zinc-900 active:bg-zinc-800 border border-zinc-700 text-[10px] font-bold text-zinc-300 shadow transition"
                    >
                      L1 · Buzina
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputBrake = 1; }}
                      onPointerUp={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputBrake = 0; }}
                      onPointerLeave={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputBrake = 0; }}
                      style={getHudBtnStyle('brake')}
                      className="px-2.5 py-1 rounded-md bg-red-950 active:bg-red-800 border border-red-800/80 text-[10px] font-bold text-red-200 shadow transition"
                    >
                      LT · Freio
                    </button>
                  </div>

                  {/* D-Pad Cross */}
                  <div style={getHudBtnStyle('dpad')} className="relative w-28 h-28 flex items-center justify-center">
                    <button
                      onPointerDown={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputThrottle = 1; }}
                      onPointerUp={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputThrottle = 0; }}
                      onPointerLeave={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputThrottle = 0; }}
                      className="absolute top-0 w-9 h-9 bg-zinc-900 active:bg-[#b3893b] active:text-zinc-950 text-zinc-100 rounded-t-lg border border-zinc-700 flex items-center justify-center font-bold text-sm shadow"
                      title="D-Pad Cima (Acelerar)"
                    >
                      ▲
                    </button>
                    <button
                      onPointerDown={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputSteer = 1; }}
                      onPointerUp={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputSteer = 0; }}
                      onPointerLeave={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputSteer = 0; }}
                      className="absolute left-0 w-9 h-9 bg-zinc-900 active:bg-[#b3893b] active:text-zinc-950 text-zinc-100 rounded-l-lg border border-zinc-700 flex items-center justify-center font-bold text-sm shadow"
                      title="D-Pad Esquerda (Virar)"
                    >
                      ◀
                    </button>
                    <div className="w-8 h-8 bg-zinc-950 border border-zinc-700 rounded-sm flex items-center justify-center">
                      <div className="w-3 h-3 rounded-full bg-zinc-700" />
                    </div>
                    <button
                      onPointerDown={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputSteer = -1; }}
                      onPointerUp={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputSteer = 0; }}
                      onPointerLeave={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputSteer = 0; }}
                      className="absolute right-0 w-9 h-9 bg-zinc-900 active:bg-[#b3893b] active:text-zinc-950 text-zinc-100 rounded-r-lg border border-zinc-700 flex items-center justify-center font-bold text-sm shadow"
                      title="D-Pad Direita (Virar)"
                    >
                      ▶
                    </button>
                    <button
                      onPointerDown={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputBrake = 1; }}
                      onPointerUp={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputBrake = 0; }}
                      onPointerLeave={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputBrake = 0; }}
                      className="absolute bottom-0 w-9 h-9 bg-zinc-900 active:bg-[#b3893b] active:text-zinc-950 text-zinc-100 rounded-b-lg border border-zinc-700 flex items-center justify-center font-bold text-sm shadow"
                      title="D-Pad Baixo (Freio)"
                    >
                      ▼
                    </button>
                  </div>
                </div>

                {/* Center Console Buttons: Select & Start */}
                <div className="flex flex-col items-center gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => engineRef.current?.enterPhotoMode()}
                      style={getHudBtnStyle('photoMode')}
                      className="px-2.5 py-1 rounded-full bg-zinc-900 active:bg-zinc-800 border border-zinc-700 text-[10px] font-bold text-zinc-400 hover:text-zinc-200 transition"
                      title="SELECT / Modo Foto"
                    >
                      SELECT · FOTO
                    </button>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.pauseGame()}
                      style={getHudBtnStyle('pause')}
                      className="px-2.5 py-1 rounded-full bg-zinc-900 active:bg-zinc-800 border border-zinc-700 text-[10px] font-bold text-zinc-400 hover:text-zinc-200 transition"
                      title="START / Pausa"
                    >
                      START · PAUSA
                    </button>
                  </div>
                </div>

                {/* Right Side: Triggers R1/R2 and ABXY Diamond Cluster */}
                <div className="flex flex-col items-center gap-1.5">
                  {/* Shoulder Buttons R1 & R2 */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.interactContextualVehicle(); }}
                      style={getHudBtnStyle('vehicleAction')}
                      className="px-2.5 py-1 rounded-md bg-zinc-900 active:bg-zinc-800 border border-zinc-700 text-[10px] font-bold text-zinc-300 shadow transition"
                      title="Entrar/Sair do Veículo (F)"
                    >
                      R1 · Veículo
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputNitro = true; }}
                      onPointerUp={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputNitro = false; }}
                      onPointerLeave={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputNitro = false; }}
                      style={getHudBtnStyle('nitroSprint')}
                      className="px-2.5 py-1 rounded-md bg-zinc-900 active:bg-[#b3893b] active:text-zinc-950 border border-[#b3893b]/70 text-[10px] font-bold text-[#d4a954] shadow transition"
                      title="RT · Nitro / Sprint"
                    >
                      RT · Nitro
                    </button>
                  </div>

                  {/* Diamond ABXY Cluster */}
                  <div className="relative w-28 h-28 flex items-center justify-center">
                    {/* Y Button (Top): Camera */}
                    <button
                      type="button"
                      onClick={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.cycleCameraMode(); }}
                      style={getHudBtnStyle('dpad')}
                      className="absolute top-0 w-9 h-9 rounded-full bg-zinc-900 border border-zinc-600 text-zinc-200 active:bg-[#b3893b] active:text-zinc-950 font-bold text-xs flex items-center justify-center shadow-lg transition"
                      title="Y · Câmera (C)"
                    >
                      Y
                    </button>

                    {/* X Button (Left): Nitro / Sprint */}
                    <button
                      type="button"
                      onPointerDown={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputNitro = true; }}
                      onPointerUp={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputNitro = false; }}
                      onPointerLeave={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputNitro = false; }}
                      style={getHudBtnStyle('nitroSprint')}
                      className="absolute left-0 w-9 h-9 rounded-full bg-zinc-900 border border-zinc-600 text-zinc-200 active:bg-[#b3893b] active:text-zinc-950 font-bold text-xs flex items-center justify-center shadow-lg transition"
                      title="X · Nitro / Sprint (Shift)"
                    >
                      X
                    </button>

                    {/* B Button (Right): Drift / Jump */}
                    <button
                      type="button"
                      onPointerDown={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputHandbrake = true; }}
                      onPointerUp={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputHandbrake = false; }}
                      onPointerLeave={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputHandbrake = false; }}
                      style={getHudBtnStyle('driftJump')}
                      className="absolute right-0 w-9 h-9 rounded-full bg-zinc-900 border border-red-800/80 text-red-300 active:bg-red-800 active:text-zinc-100 font-bold text-xs flex items-center justify-center shadow-lg transition"
                      title="B · Drift / Pulo / Manobra (Espaço)"
                    >
                      B
                    </button>

                    {/* A Button (Bottom): Throttle / Walk */}
                    <button
                      type="button"
                      onPointerDown={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputThrottle = 1; }}
                      onPointerUp={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputThrottle = 0; }}
                      onPointerLeave={() => { if (engineRef.current && !isPlayerDeadOrBusted) engineRef.current.inputThrottle = 0; }}
                      style={getHudBtnStyle('accelerate')}
                      className="absolute bottom-0 w-10 h-10 rounded-full bg-stone-200 border border-stone-300 text-zinc-950 active:bg-stone-300 font-bold text-sm flex items-center justify-center shadow-xl transition"
                      title="A · Acelerar / Andar (W)"
                    >
                      A
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Keyboard & Mouse Hardware Hint - HIDDEN ON DEATH */}
            {hudVis.controlsHint && (
              <div className="text-[11px] text-zinc-300 font-medium hidden sm:flex flex-wrap items-center justify-center gap-1.5 bg-zinc-950/90 border border-zinc-800 px-3 py-1 rounded-md shadow-md">
                <span>Teclado: <kbd className="bg-zinc-900 border border-zinc-700 text-zinc-200 px-1 py-0.5 rounded">W/A/S/D</kbd> Mover • <kbd className="bg-zinc-900 border border-zinc-700 text-zinc-200 px-1 py-0.5 rounded">Espaço</kbd> Pulo/Drift • <kbd className="bg-zinc-900 border border-zinc-700 text-zinc-200 px-1 py-0.5 rounded">I</kbd> Inventário • <kbd className="bg-zinc-900 border border-zinc-700 text-zinc-200 px-1 py-0.5 rounded">G</kbd> Pegar • <kbd className="bg-zinc-900 border border-zinc-700 text-zinc-200 px-1 py-0.5 rounded">Q</kbd> Slot • <kbd className="bg-zinc-900 border border-zinc-700 text-zinc-200 px-1 py-0.5 rounded">V</kbd> Usar/Atirar • <kbd className="bg-zinc-900 border border-zinc-700 text-zinc-200 px-1 py-0.5 rounded">N</kbd> Mapa Físico • <kbd className="bg-zinc-900 border border-zinc-700 text-zinc-200 px-1 py-0.5 rounded">F</kbd> Veículo</span>
                <span className="text-zinc-600">•</span>
                <span className="text-stone-300 font-semibold flex items-center gap-1">
                  <Mouse className="w-3 h-3 text-[#d4a954]" /> Mouse: Clique Esq. Acelerar / Dir. Freio / Mover Vira
                </span>
                {telemetry.isGamepadConnected && (
                  <>
                    <span className="text-zinc-600">•</span>
                    <span className="text-stone-200 font-semibold flex items-center gap-1">
                      <Gamepad2 className="w-3 h-3 text-[#d4a954]" /> Analógico & Gatilhos RT/LT Ativos
                    </span>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
      )}

      {/* Pause Menu Overlay */}
      {telemetry.isPaused &&
        !dialogueModalOpen &&
        !telemetry.isPhotoMode &&
        !telemetry.insideLocationId &&
        !telemetry.isBusted && (
          <PauseMenuModal
            telemetry={telemetry}
            profile={profile}
            onResume={() => {
              audioEngine.playPhoneBeep();
              engineRef.current?.resumeGame();
            }}
            onExitToMenu={() => {
              audioEngine.playPhoneBeep();
              onExit();
            }}
            onSelectCameraMode={(mode: CameraMode) => {
              audioEngine.playPhoneBeep();
              engineRef.current?.setCameraMode(mode);
            }}
            onSelectHudStyle={(style: HudStyleId) => {
              audioEngine.playPhoneBeep();
              onSelectHudStyle?.(style);
            }}
            onUpdateManualHud={(manualConfig: ManualHudConfig) => {
              onUpdateManualHud?.(manualConfig);
            }}
            onUpdateHudButtonScales={onUpdateHudButtonScales}
            onSelectGraphicsQuality={(quality: GraphicsQuality) => {
              audioEngine.playPhoneBeep();
              engineRef.current?.setGraphicsQuality(quality);
              onSelectGraphicsQuality?.(quality);
            }}
            onSelectLanguage={onSelectLanguage}
          />
        )}

      {/* Photo Mode & 5-Minute Replay Modal Overlay */}
      {telemetry.isPhotoMode && (
        <PhotoModeModal
          engineRef={engineRef}
          telemetry={telemetry}
          language={lang}
          onClose={() => engineRef.current?.exitPhotoMode()}
        />
      )}

      {/* Manual Pedestrian Dialogue & Respawn Memory Modal */}
      {dialogueModalOpen && !telemetry.isPhotoMode && (
        <PedestrianDialogueModal
          isOpen={dialogueModalOpen}
          onClose={closeDialogueModal}
          engineRef={engineRef}
          nearbyPedestrian={telemetry.nearbyPedestrian ?? null}
          language={lang}
        />
      )}

      {/* Offline Printed Physical Atlas Map (Slot 6 - works at 0% phone battery) */}
      <PhysicalMapModal
        isOpen={physicalMapOpen && !isPlayerDeadOrBusted && !telemetry.isPhotoMode}
        onClose={() => setPhysicalMapOpen(false)}
        telemetry={telemetry}
        language={lang}
      />
    </>
  );
};
