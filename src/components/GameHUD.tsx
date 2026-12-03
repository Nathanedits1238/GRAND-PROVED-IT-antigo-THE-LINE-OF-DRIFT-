import React, { useEffect, useState } from 'react';
import {
  GameTelemetry,
  DriftEngine,
  getMapBlocks,
  getAtlasZones,
  getAtlasBorderGates,
  CITY_WORLD_LIMIT
} from '../game/threeEngine';
import { audioEngine, CityEnvironment } from '../audio/audioEngine';
import { LOCOMOTION_MODES, THEME_MUSIC_URL, TUTORIAL_AUDIO, ACCESSIBLE_LOCATIONS, HUD_STYLES } from '../data/gameData';
import {
  HudStyleId,
  LocomotionMode,
  MapId,
  PhoneShopItem,
  PlayerProfile,
  ServerModeId,
  RaceOfferState,
  ServerChatMessage,
  CoopAlertState
} from '../types/game';
import { InGamePhone, PhoneAppView } from './InGamePhone';
import { PhotoModeModal } from './PhotoModeModal';
import {
  Camera,
  LogOut,
  Key,
  Flame,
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
  Car,
  Bike,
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
  Radio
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
  controlsMode: 'touch' | 'gyro' | 'keyboard';
  isTutorial?: boolean;
  tutorialState?: TutorialProgressState;
  onPurchasePhoneItem: (item: PhoneShopItem) => boolean;
  onPayToll: (amount: number) => boolean;
  onMapChanged?: (mapId: MapId) => void;
  onTutorialEvent?: (event: 'chat' | 'shop' | 'gps') => void;
  onFinishTutorial?: () => void;
  onOpenSettings?: () => void;
  onEnterLocation?: (locationId: string) => void;
  onSelectHudStyle?: (hudStyle: HudStyleId) => void;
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
  isTutorial = false,
  tutorialState,
  onPurchasePhoneItem,
  onPayToll,
  onMapChanged,
  onTutorialEvent,
  onFinishTutorial,
  onOpenSettings,
  onEnterLocation,
  onSelectHudStyle,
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
  const [ambienceOn, setAmbienceOn] = useState<boolean>(audioEngine.isAmbienceEnabled());
  const [musicOn, setMusicOn] = useState<boolean>(audioEngine.isMusicEnabled());
  const [phoneOpen, setPhoneOpen] = useState<boolean>(false);
  const [phoneApp, setPhoneApp] = useState<PhoneAppView>('home');
  const [mpDockOpen, setMpDockOpen] = useState<boolean>(true);
  const [betAmountChoice, setBetAmountChoice] = useState<number>(1500);
  const [chatInput, setChatInput] = useState<string>('');
  const hudStyle: HudStyleId = profile.hudStyle ?? 'tactical';
  const activeHudMeta = HUD_STYLES.find((h) => h.id === hudStyle) ?? HUD_STYLES[0];
  const mapBlocks = getMapBlocks(telemetry.mapId);
  const atlasZones = getAtlasZones();
  const atlasGates = getAtlasBorderGates();

  const runningRace = activeRaces.find(
    (r) => r.status === 'running' && (r.challengerId === selfPeerId || r.opponentId === selfPeerId)
  );

  const cycleHudStyle = () => {
    if (!onSelectHudStyle) return;
    const idx = HUD_STYLES.findIndex((h) => h.id === hudStyle);
    const next = HUD_STYLES[(idx + 1) % HUD_STYLES.length];
    audioEngine.playPhoneBeep();
    onSelectHudStyle(next.id);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'm' || e.key === 'M' || e.key === 't' || e.key === 'T') {
        audioEngine.playPhoneBeep();
        setPhoneApp('home');
        setPhoneOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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

  const tutorialSteps = tutorialState
    ? [
        { key: 'moved', label: 'Acelere pela pista (W / Acelerar)', done: tutorialState.moved },
        { key: 'drifted', label: 'Faça Drift ou ative Nitro (Espaço / Shift)', done: tutorialState.drifted },
        { key: 'switchedMode', label: 'Troque de locomoção (1-5: Moto, Bike, Skate, À Pé)', done: tutorialState.switchedMode },
        { key: 'usedChat', label: 'Envie msg no GPI Zap', done: tutorialState.usedChat, app: 'chat' as PhoneAppView },
        { key: 'usedShop', label: 'Compre um item no DriftMarket', done: tutorialState.usedShop, app: 'shop' as PhoneAppView },
        { key: 'usedGps', label: 'Trace uma rota no GPI Maps (GPS)', done: tutorialState.usedGps, app: 'gps' as PhoneAppView }
      ]
    : [];
  const completedStepsCount = tutorialSteps.filter((s) => s.done).length;

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-3 sm:p-4 select-none z-10">
      {/* Top Bar Adapted to Selected HUD Style */}
      {hudStyle === 'racing_pro' && (
        <div className="w-full flex flex-col gap-2">
          {/* Motorsport Full-Width Top Strip with 12-Segment RPM Bar */}
          <div className="w-full bg-zinc-950/95 border border-zinc-800 rounded-xl px-3.5 py-2 shadow-xl flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
            <div className="flex items-center gap-3">
              <div className="flex flex-col leading-tight">
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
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
                <span className="text-amber-400 font-bold">
                  DRIFT {telemetry.driftScore.toLocaleString()} {telemetry.isDrifting ? `(${telemetry.driftCombo}x)` : ''}
                </span>
              </div>
              <div className="grid grid-cols-12 gap-1 h-2">
                {Array.from({ length: 12 }).map((_, idx) => {
                  const rpmPct = Math.min(1, Math.max(0, (telemetry.rpm - 900) / 7200));
                  const lit = idx / 12 < rpmPct;
                  const segColor = idx >= 9 ? 'bg-red-500' : idx >= 6 ? 'bg-amber-400' : 'bg-emerald-400';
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
                  className="flex items-center gap-1 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-amber-400 text-[11px] font-bold px-2.5 py-1.5 rounded-lg transition whitespace-nowrap"
                  title="Alternar Estilo de HUD"
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>{activeHudMeta.name}</span>
                </button>
              )}
              <button
                type="button"
                onClick={toggleAmbience}
                className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-200"
                title="Som Ambiente"
              >
                {ambienceOn ? <Volume2 className="w-3.5 h-3.5 text-amber-400" /> : <VolumeX className="w-3.5 h-3.5 text-zinc-500" />}
              </button>
              <button
                type="button"
                onClick={toggleMusic}
                className={`p-1.5 rounded-lg border ${musicOn ? 'bg-zinc-900 text-amber-400 border-amber-500/50' : 'bg-zinc-900 text-zinc-500 border-zinc-700'}`}
                title="Música"
              >
                <Music className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playPhoneBeep();
                  setPhoneApp('home');
                  setPhoneOpen((prev) => !prev);
                }}
                className="flex items-center gap-1 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs px-3 py-1.5 rounded-lg transition whitespace-nowrap"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>(P)</span>
              </button>
              <button
                onClick={onExit}
                className="flex items-center gap-1 bg-zinc-900 hover:bg-red-700 text-zinc-100 font-bold text-xs px-3 py-1.5 rounded-lg border border-zinc-700 transition"
              >
                <X className="w-3.5 h-3.5" />
                <span>SAIR</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <div className={`flex items-start justify-between w-full gap-2 ${hudStyle === 'racing_pro' ? 'mt-2' : ''}`}>
        {/* Top Left: Heat or Tutorial Status, Soundscape & Active GPS */}
        <div className="flex flex-col gap-2">
          {hudStyle === 'minimal' ? (
            <div className="flex items-center gap-2.5 bg-zinc-950/75 border border-zinc-800/80 px-3 py-1.5 rounded-lg pointer-events-auto">
              <ShieldAlert className={`w-4 h-4 ${telemetry.isPolicePursuing ? 'text-amber-400' : 'text-zinc-400'}`} />
              <span className="text-xs font-mono font-bold text-zinc-100 tabular-nums">
                {isTutorial || telemetry.heatLevel === 0
                  ? 'TUTORIAL'
                  : telemetry.isPolicePursuing
                  ? `HEAT ${telemetry.heatLevel}`
                  : telemetry.zoneName}
              </span>
              {telemetry.isDrifting && (
                <span className="text-xs font-mono font-bold text-amber-400 tabular-nums">
                  · DRIFT {telemetry.driftCombo}x
                </span>
              )}
            </div>
          ) : hudStyle === 'retro_led' ? (
            <div className="flex flex-col gap-1.5 bg-[#0b0b0e] border border-red-800/70 px-3.5 py-2 rounded-lg shadow-xl pointer-events-auto">
              <div className="flex items-center justify-between gap-4">
                <span className="text-[10px] font-mono font-bold text-red-400 tracking-widest uppercase">
                  GPI-84 · {profile.nickname}
                </span>
                <span className="text-[10px] font-mono font-bold text-amber-400 tabular-nums">
                  {telemetry.isPolicePursuing ? `HEAT-${telemetry.heatLevel}` : 'PASSIVO'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono text-zinc-200">
                <span className="text-red-300 font-bold">{telemetry.zoneName}</span>
                <button onClick={toggleAmbience} className="text-amber-400 hover:text-amber-300" title="Som Ambiente">
                  {ambienceOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-zinc-600" />}
                </button>
                <button onClick={toggleMusic} className={musicOn ? 'text-red-400' : 'text-zinc-600'} title="Trilha Sonora">
                  <Music className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : hudStyle === 'tactical' ? (
            <>
              {isTutorial || telemetry.heatLevel === 0 ? (
                <div className="flex items-center gap-2 bg-zinc-900/95 border border-amber-500/50 px-3 py-1.5 rounded-lg shadow-lg pointer-events-auto">
                  <GraduationCap className="w-5 h-5 text-amber-400" />
                  <div className="flex flex-col">
                    <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider">
                      Modo Tutorial · Instrutor Alan
                    </span>
                    <span className="text-xs font-bold text-zinc-100">
                      TREINO LIVRE (SEM PERSEGUIÇÃO)
                    </span>
                  </div>
                </div>
              ) : (
                <div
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
                      {telemetry.isPolicePursuing ? 'Perseguição Ativa' : 'Patrulha Passiva'}
                    </span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        telemetry.isPolicePursuing ? 'text-sm text-zinc-100' : 'text-xs text-zinc-300'
                      }`}
                    >
                      {telemetry.isPolicePursuing
                        ? `HEAT NÍVEL ${telemetry.heatLevel}`
                        : 'Abaixo de 200 km/h · Sem perseguição'}
                    </span>
                  </div>
                  <div className="ml-2 flex gap-1">
                    {[1, 2, 3, 4, 5].map((lvl) => (
                      <div
                        key={lvl}
                        className={`w-2.5 h-4 rounded-xs transition-colors ${
                          lvl <= telemetry.heatLevel
                            ? telemetry.isPolicePursuing
                              ? 'bg-amber-500'
                              : 'bg-zinc-600'
                            : 'bg-zinc-800'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Dynamic Zone & Audio Soundscape + Music Controls */}
              <div className={`flex items-center justify-between gap-2 bg-zinc-900/95 border px-3 py-1.5 rounded-lg shadow-lg pointer-events-auto ${envInfo.colorClass}`}>
                <div className="flex items-center gap-2">
                  {telemetry.environment === 'rain' && <CloudRain className="w-4 h-4 text-zinc-300 shrink-0" />}
                  {telemetry.environment === 'intersection' && <TrafficCone className="w-4 h-4 text-amber-400 shrink-0" />}
                  {telemetry.environment === 'highway' && <Wind className="w-4 h-4 text-zinc-300 shrink-0" />}
                  <div className="flex flex-col leading-tight">
                    <span className="text-[11px] font-bold text-zinc-100">
                      {MAP_LABELS[telemetry.mapId]} · {telemetry.zoneName}
                    </span>
                    <span className="text-[10px] text-zinc-400">Som: {ambienceOn ? envInfo.soundLabel : 'Ambiente Mudo'}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={toggleAmbience}
                    className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition"
                    title="Alternar som ambiente da cidade"
                  >
                    {ambienceOn ? <Volume2 className="w-3.5 h-3.5 text-amber-400" /> : <VolumeX className="w-3.5 h-3.5 text-zinc-500" />}
                  </button>
                  <button
                    onClick={toggleMusic}
                    className={`p-1.5 rounded transition border ${
                      musicOn ? 'bg-zinc-950 text-amber-400 border-amber-500/50' : 'bg-zinc-800 text-zinc-500 border-transparent'
                    }`}
                    title="Alternar trilha sonora Overdrive"
                  >
                    <Music className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          ) : null}

          {/* Active GPS Route Indicator */}
          {telemetry.activeGps && (
            <div className="flex items-center justify-between gap-2 bg-zinc-900/95 border border-sky-500/60 px-3 py-1.5 rounded-lg shadow-lg pointer-events-auto">
              <button
                type="button"
                onClick={() => openPhoneOn('gps')}
                className="flex items-center gap-2 text-left"
              >
                <Navigation className="w-4 h-4 text-sky-400 shrink-0" />
                <div className="flex flex-col leading-tight">
                  <span className="text-[10px] font-bold text-sky-400 uppercase">GPS Ativo</span>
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
            <div className="bg-slate-900/95 border border-amber-500/50 rounded-xl p-3 shadow-2xl pointer-events-auto w-72 sm:w-80 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
                <div>
                  <span className="text-[10px] font-black text-amber-400 uppercase block">
                    Guia Interativo ({completedStepsCount}/{tutorialSteps.length})
                  </span>
                  <h3 className="text-xs font-black text-white">Tutorial do Alan & Celular GPI</h3>
                </div>
                <button
                  type="button"
                  onClick={() => audioEngine.playVoiceLine(TUTORIAL_AUDIO.followSteps)}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-black shrink-0"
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
                      step.done ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-950/70 text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {step.done ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      ) : (
                        <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      )}
                      <span className={`truncate ${step.done ? 'line-through opacity-80' : 'font-semibold'}`}>
                        {step.label}
                      </span>
                    </div>
                    {step.app && !step.done && (
                      <button
                        type="button"
                        onClick={() => openPhoneOn(step.app!)}
                        className="text-[10px] font-black px-2 py-0.5 rounded bg-cyan-500 text-slate-950 hover:bg-cyan-400 shrink-0"
                      >
                        Abrir
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-1.5 pt-1 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playVoiceLine(TUTORIAL_AUDIO.cloudSaveTip);
                    if (onOpenSettings) {
                      onOpenSettings();
                    }
                  }}
                  className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-[10px] font-bold transition"
                  title="Dica de Alan sobre salvar progresso nas Configurações"
                >
                  <Settings className="w-3 h-3" />
                  <span>Salvar / Config</span>
                </button>
                {onFinishTutorial && (
                  <button
                    type="button"
                    onClick={onFinishTutorial}
                    className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-black transition ${
                      tutorialState.completed
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40'
                    }`}
                  >
                    {tutorialState.completed ? 'Concluir (+$5k)' : 'Finalizar Treino'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Escape Meter & Line-of-Sight indicator */}
          {(telemetry.escapeProgress > 0 || telemetry.isHiddenFromCops) && telemetry.heatLevel > 0 && (
            <div className="bg-slate-900/90 border border-emerald-500/50 px-3 py-1.5 rounded-lg shadow-lg flex flex-col gap-1 w-60">
              <div className="flex justify-between items-center text-[11px] font-bold text-emerald-400">
                <span className="flex items-center gap-1">
                  {telemetry.isHiddenFromCops && <EyeOff className="w-3.5 h-3.5" />}
                  {telemetry.isHiddenFromCops ? 'FORA DE VISÃO — DESPISTANDO' : 'DESPISTANDO VIATURAS'}
                </span>
                <span>{telemetry.escapeProgress}%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-500 h-full transition-all duration-150 rounded-full"
                  style={{ width: `${telemetry.escapeProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Cops Destroyed & Escapes Accumulated Counters */}
          {(telemetry.copsDestroyed > 0 || telemetry.escapesCompleted > 0) && (
            <div className="bg-slate-900/90 border border-zinc-700 px-3 py-1 rounded text-xs font-bold text-zinc-200 flex items-center gap-3 w-fit font-mono tabular-nums">
              {telemetry.copsDestroyed > 0 && (
                <span className="text-red-400">
                  Viaturas: <strong className="text-white">{telemetry.copsDestroyed}</strong>
                </span>
              )}
              {telemetry.escapesCompleted > 0 && (
                <span className="text-emerald-400">
                  Fugas: <strong className="text-white">{telemetry.escapesCompleted}</strong>
                </span>
              )}
            </div>
          )}

          {/* Online Multiplayer Server Dock (Races, Bets, Co-op Escape, Chat) */}
          {multiplayerCode && (
            <div className="bg-zinc-950/95 border border-zinc-800 rounded-xl shadow-2xl pointer-events-auto w-72 sm:w-80 overflow-hidden">
              <div className="px-3 py-2 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Globe className={`w-3.5 h-3.5 shrink-0 ${wsConnected ? 'text-emerald-400' : 'text-amber-400'}`} />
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
                    <div className="bg-amber-500/15 border border-amber-500/60 rounded-lg px-2.5 py-2 text-xs">
                      <div className="flex items-center justify-between font-bold text-amber-300">
                        <span>CORRIDA APOSTADA ATIVA</span>
                        <span className="font-mono tabular-nums">${runningRace.betAmount.toLocaleString()}</span>
                      </div>
                      <div className="text-[11px] text-zinc-200 mt-0.5 flex items-center justify-between">
                        <span className="truncate">Meta: {runningRace.checkpointName}</span>
                        {telemetry.raceTargetDistance !== null && telemetry.raceTargetDistance !== undefined && (
                          <span className="font-mono font-bold text-amber-400 tabular-nums shrink-0 ml-2">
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
                          className="h-8 px-2 rounded-lg bg-zinc-900 border border-zinc-700 text-[11px] font-mono font-bold text-amber-400 outline-none"
                        >
                          <option value={500}>$500</option>
                          <option value={1500}>$1.500</option>
                          <option value={3000}>$3.000</option>
                          <option value={5000}>$5.000</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => onCreateRaceBet?.(betAmountChoice)}
                          className="flex-1 h-8 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-[11px] flex items-center justify-center gap-1 whitespace-nowrap transition"
                        >
                          <Swords className="w-3.5 h-3.5" />
                          <span>Apostar Corrida</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSendCoopSos?.()}
                          className="h-8 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] flex items-center gap-1 whitespace-nowrap transition"
                          title="Enviar SOS / Fuga Co-op para equipe"
                        >
                          <Radio className="w-3.5 h-3.5" />
                          <span>SOS</span>
                        </button>
                      </div>

                      {multiplayerMode === 'coop_escape' && (
                        <div className="text-[10px] text-sky-300 bg-sky-950/50 border border-sky-500/30 rounded px-2 py-1">
                          Co-op ativo: derrubar viaturas acelera +25% a fuga de todo o grupo!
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
                                  className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-zinc-950 text-[10px] font-bold shrink-0"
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
                                  ? 'text-amber-400'
                                  : m.kind === 'coop'
                                  ? 'text-sky-400'
                                  : m.kind === 'system'
                                  ? 'text-zinc-400'
                                  : 'text-emerald-400'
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

        {/* Center: Drift Combo and Score (Tactical & Retro LED) */}
        {(hudStyle === 'tactical' || hudStyle === 'retro_led') && (
          <div className="flex flex-col items-center">
            {telemetry.isDrifting && (
              <div
                className={`flex items-center gap-1.5 px-4 py-1 rounded-full mb-1 border ${
                  hudStyle === 'retro_led'
                    ? 'bg-red-950/90 border-red-500 text-red-300'
                    : 'bg-amber-500/25 border-amber-400 text-amber-200'
                }`}
              >
                <Flame className="w-4 h-4" />
                <span className="text-xs font-black tracking-wider">DRIFT {telemetry.driftCombo}x</span>
              </div>
            )}
            <div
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
                  className="hidden sm:flex items-center gap-1.5 bg-zinc-900/95 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 hover:border-amber-500/70 font-bold text-xs px-3 py-2 rounded-lg shadow-lg transition whitespace-nowrap"
                  title="Trocar modelo de HUD"
                >
                  <Monitor className="w-3.5 h-3.5 text-amber-400" />
                  <span>{activeHudMeta.name}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  audioEngine.playPhoneBeep();
                  setPhoneApp('home');
                  setPhoneOpen((prev) => !prev);
                }}
                className={`flex items-center gap-1.5 font-bold text-xs px-3.5 py-2 rounded-lg shadow-lg border transition active:scale-95 ${
                  phoneOpen
                    ? 'bg-zinc-100 text-zinc-950 border-zinc-200'
                    : 'bg-amber-500 hover:bg-amber-400 text-zinc-950 border-amber-400'
                }`}
                title="Abrir Celular GPI (Tecla P)"
              >
                <Smartphone className="w-4 h-4" />
                <span>CELULAR (P)</span>
              </button>

              <button
                onClick={onExit}
                className="flex items-center gap-1 bg-zinc-900 hover:bg-red-700 text-zinc-100 font-bold text-xs px-3.5 py-2 rounded-lg shadow-lg border border-zinc-700 hover:border-red-500 transition active:scale-95"
                title="Sair do Jogo"
              >
                <X className="w-4 h-4" />
                <span>SAIR</span>
              </button>
            </div>
          )}

          {/* Live Interconnected Atlas Radar */}
          <div
            className={`p-1.5 rounded-xl shadow-xl hidden sm:flex flex-col items-center border ${
              hudStyle === 'retro_led'
                ? 'bg-[#0b0b0e] border-red-800/80'
                : hudStyle === 'minimal'
                ? 'bg-zinc-950/75 border-zinc-800/80'
                : 'bg-zinc-900/95 border-zinc-700'
            }`}
          >
            <svg
              viewBox="0 0 100 100"
              className={`${
                hudStyle === 'minimal' ? 'w-24 h-24 sm:w-28 sm:h-28' : 'w-32 h-32 sm:w-36 sm:h-36'
              } bg-sky-950 rounded-lg overflow-hidden`}
            >
              {/* Atlas Continents & Interconnecting Bridges */}
              {atlasZones.map((zone, idx) => {
                const x1 = toRadarX(zone.maxX);
                const x2 = toRadarX(zone.minX);
                const y1 = toRadarY(zone.maxZ);
                const y2 = toRadarY(zone.minZ);
                const fill =
                  zone.label === 'Praia'
                    ? '#38bdf8'
                    : zone.biome === 'forest'
                    ? '#2e6f40'
                    : zone.biome === 'desert'
                    ? '#c29b61'
                    : zone.biome === 'bridge'
                    ? '#64748b'
                    : '#475569';
                return (
                  <rect
                    key={`az_${idx}`}
                    x={x1}
                    y={y1}
                    width={Math.max(1, x2 - x1)}
                    height={Math.max(1, y2 - y1)}
                    fill={fill}
                    opacity={zone.label === 'Praia' ? 0.5 : 0.72}
                    rx={zone.biome === 'bridge' ? 0.3 : 1}
                  />
                );
              })}

              {/* District Blocks across all 3 Territories */}
              {mapBlocks.map((b, i) => {
                const x1 = toRadarX(b.maxX);
                const x2 = toRadarX(b.minX);
                const y1 = toRadarY(b.maxZ);
                const y2 = toRadarY(b.minZ);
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

              {/* Border Sign Gates */}
              {atlasGates.map((gate) => (
                <circle
                  key={gate.id}
                  cx={toRadarX(gate.x)}
                  cy={toRadarY(gate.z)}
                  r="1.9"
                  fill="#facc15"
                  stroke="#0f172a"
                  strokeWidth="0.5"
                />
              ))}

              {/* Enterable Accessible Locations */}
              {ACCESSIBLE_LOCATIONS.map((loc) => {
                const rx = toRadarX(loc.entryX);
                const ry = toRadarY(loc.entryZ);
                return (
                  <rect
                    key={loc.id}
                    x={rx - 1.5}
                    y={ry - 1.5}
                    width="3.0"
                    height="3.0"
                    rx="0.5"
                    fill={loc.accentHex}
                    stroke="#09090b"
                    strokeWidth="0.55"
                  />
                );
              })}

              {/* Active GPS Route Line & Pin */}
              {telemetry.activeGps && (
                <>
                  <line
                    x1={toRadarX(telemetry.playerX)}
                    y1={toRadarY(telemetry.playerZ)}
                    x2={toRadarX(telemetry.activeGps.x)}
                    y2={toRadarY(telemetry.activeGps.z)}
                    stroke="#22d3ee"
                    strokeWidth="1.4"
                    strokeDasharray="2 1.2"
                  />
                  <circle
                    cx={toRadarX(telemetry.activeGps.x)}
                    cy={toRadarY(telemetry.activeGps.z)}
                    r="2.8"
                    fill="#22d3ee"
                    stroke="#0f172a"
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
                  stroke={telemetry.isPolicePursuing ? '#38bdf8' : '#d4d4d8'}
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
                    stroke="#f59e0b"
                    strokeWidth="1.5"
                    strokeDasharray="2 1"
                  />
                  <circle
                    cx={toRadarX(runningRace.targetX)}
                    cy={toRadarY(runningRace.targetZ)}
                    r="3.1"
                    fill="#f59e0b"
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
                    <polygon points="0,-3.2 2.4,2.4 0,1.2 -2.4,2.4" fill="#38bdf8" stroke="#09090b" strokeWidth="0.55" />
                  </g>
                );
              })}

              {/* Player Arrow */}
              <g transform={`translate(${toRadarX(telemetry.playerX)}, ${toRadarY(telemetry.playerZ)}) rotate(${headingDeg})`}>
                <polygon points="0,-3.8 2.8,3 0,1.5 -2.8,3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.6" />
              </g>
            </svg>
            <span className="text-[9px] text-slate-300 font-bold tracking-wider mt-1 uppercase">
              Atlas • 3 Territórios
            </span>
          </div>
        </div>
      </div>

      {/* Busted / Zero HP End Screen (Only ways an infinite run ends!) */}
      {telemetry.isBusted && (
        <div className="self-center bg-zinc-950/95 border-2 border-red-500 px-7 py-6 rounded-2xl text-center shadow-2xl pointer-events-auto max-w-md w-[92%]">
          <h2 className="text-2xl sm:text-3xl font-black text-red-400 tracking-wide uppercase">
            {telemetry.gameOverReason === 'hp_zero'
              ? 'SEM HP — VEÍCULO DESTRUÍDO!'
              : 'PRESO PELA POLÍCIA!'}
          </h2>
          <p className="text-zinc-300 text-xs sm:text-sm mt-1.5">
            {telemetry.gameOverReason === 'hp_zero'
              ? 'Seu HP chegou a zero pelos impactos. Repare em oficinas ou evite colisões pesadas na próxima!'
              : 'As viaturas cercaram seu veículo. Todo o seu progresso acumulado foi registrado!'}
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2 bg-zinc-900 border border-zinc-800 rounded-xl p-3 font-mono tabular-nums">
            <div>
              <span className="text-[10px] text-zinc-500 block uppercase">Drift Score</span>
              <span className="text-sm font-bold text-amber-400">
                {telemetry.driftScore.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-zinc-500 block uppercase">Viaturas</span>
              <span className="text-sm font-bold text-zinc-100">{telemetry.copsDestroyed}</span>
            </div>
            <div>
              <span className="text-[10px] text-zinc-500 block uppercase">Fugas</span>
              <span className="text-sm font-bold text-emerald-400">{telemetry.escapesCompleted}</span>
            </div>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row gap-2.5 justify-center">
            {onRestart && (
              <button
                type="button"
                onClick={onRestart}
                className="flex-1 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold px-5 py-2.5 rounded-lg text-sm transition whitespace-nowrap"
              >
                Jogar Novamente
              </button>
            )}
            <button
              type="button"
              onClick={onExit}
              className="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold px-5 py-2.5 rounded-lg text-sm transition whitespace-nowrap"
            >
              Voltar ao Menu
            </button>
          </div>
        </div>
      )}

      {/* Border Crossing Toll Notification Overlay */}
      {telemetry.borderPrompt && !telemetry.isBusted && (
        <div className="self-center bg-slate-900 border-2 border-amber-400 px-6 py-5 rounded-2xl text-center shadow-2xl pointer-events-auto max-w-md w-[92%]">
          <div className="inline-flex items-center gap-1.5 bg-amber-500/20 border border-amber-400/50 text-amber-300 px-3 py-1 rounded-md text-[11px] font-black uppercase tracking-wider mb-2">
            <MapPin className="w-3.5 h-3.5" />
            <span>Placa de Fronteira • Pedágio</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight">
            Quer ir para {telemetry.borderPrompt.toMapName}?
          </h2>

          <p className="text-slate-300 text-xs sm:text-sm mt-2">
            Para cruzar a ponte e entrar neste território, pague a taxa de travessia ou dê meia volta para continuar em{' '}
            <span className="font-bold text-white">{MAP_LABELS[telemetry.borderPrompt.fromMap]}</span>.
          </p>

          <div className="mt-3 flex items-center justify-center gap-4 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs">
            <div className="flex items-center gap-1.5 text-amber-300 font-black">
              <Coins className="w-4 h-4 text-amber-400" />
              <span>Pedágio: ${telemetry.borderPrompt.tollCost.toLocaleString()}</span>
            </div>
            <span className="text-slate-600">|</span>
            <div className={`font-bold ${profile.cash >= telemetry.borderPrompt.tollCost ? 'text-emerald-400' : 'text-red-400'}`}>
              Seu Saldo: ${profile.cash.toLocaleString()}
            </div>
          </div>

          {profile.cash < telemetry.borderPrompt.tollCost && (
            <div className="mt-2.5 bg-red-950/90 border border-red-500/70 text-red-200 text-xs font-bold px-3 py-2 rounded-lg">
              Dinheiro insuficiente para o pedágio! Dê meia volta e faça drift ou fuja da polícia para juntar moedas.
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
              className={`flex-1 py-2.5 px-4 rounded-xl font-black text-sm transition flex items-center justify-center gap-1.5 ${
                profile.cash >= telemetry.borderPrompt.tollCost
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg cursor-pointer'
                  : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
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
              className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-bold text-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-amber-400" />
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
      />

      {/* Live Online & Destruction Notifications */}
      {onlineBanner && (
        <div className="self-center pointer-events-none bg-zinc-950/95 border border-amber-500/80 px-4 py-2 rounded-xl shadow-2xl text-xs font-bold text-amber-300 text-center max-w-md">
          {onlineBanner}
        </div>
      )}

      {coopAlert && (
        <div className="self-center pointer-events-auto bg-sky-950/95 border border-sky-400/70 px-4 py-2 rounded-xl shadow-2xl flex items-center gap-3 max-w-md">
          <Radio className="w-4 h-4 text-sky-400 shrink-0" />
          <div className="min-w-0 flex-1 text-xs">
            <span className="font-bold text-sky-300 block">{coopAlert.fromName} enviou SOS</span>
            <span className="text-zinc-200 truncate block">{coopAlert.message}</span>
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
            className="px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-zinc-950 text-[11px] font-bold whitespace-nowrap shrink-0"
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
          <div className="self-center pointer-events-auto bg-zinc-950/95 border border-amber-500/70 rounded-xl px-4 py-2.5 shadow-2xl flex items-center gap-3 max-w-md">
            <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
              <DoorOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                {telemetry.nearbyLocation.destructible && !telemetry.nearbyLocation.isDestroyed
                  ? `PAREDE QUEBRÁVEL (>45 KM/H) · ${telemetry.nearbyLocation.distance}m`
                  : telemetry.nearbyLocation.destructible && telemetry.nearbyLocation.isDestroyed
                  ? `FACHADA DESTRUÍDA · ACESSE LIVRE (${telemetry.nearbyLocation.distance}m)`
                  : `Entrada Disponível · ${telemetry.nearbyLocation.distance}m`}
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
              className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold whitespace-nowrap shrink-0 transition"
            >
              Entrar (E)
            </button>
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
        <div className="flex flex-wrap items-center justify-center gap-2 pointer-events-auto">
          {/* Contextual Vehicle Action */}
          {telemetry.locomotionMode !== 'on_foot' ? (
            <button
              type="button"
              disabled={telemetry.isFallen}
              onClick={() => engineRef.current?.exitCurrentVehicle()}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-black shadow-xl transition border active:scale-95 ${
                telemetry.isFallen
                  ? 'bg-zinc-900 text-zinc-600 border-zinc-800 cursor-not-allowed'
                  : 'bg-amber-500 hover:bg-amber-400 text-zinc-950 border-amber-300 shadow-amber-500/20'
              }`}
              title="Deixar veículo estacionado no local e andar a pé (Tecla F)"
            >
              <LogOut className="w-4 h-4" />
              <span>Sair do Veículo (F)</span>
            </button>
          ) : telemetry.nearbyVehiclePrompt ? (
            telemetry.nearbyVehiclePrompt.action === 'steal' ? (
              <button
                type="button"
                disabled={telemetry.isFallen}
                onClick={() => engineRef.current?.stealNearbyCivilianCar()}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black shadow-xl transition border bg-red-600 hover:bg-red-500 text-white border-red-400 shadow-red-600/30 animate-pulse active:scale-95"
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
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black shadow-xl transition border bg-emerald-500 hover:bg-emerald-400 text-zinc-950 border-emerald-300 shadow-emerald-500/20 active:scale-95"
                title={`Entrar no ${telemetry.nearbyVehiclePrompt.name} (Tecla F)`}
              >
                <Key className="w-4 h-4" />
                <span>Entrar no Veículo (F) · {telemetry.nearbyVehiclePrompt.name}</span>
              </button>
            )
          ) : (
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-zinc-950/85 border border-zinc-800 text-zinc-400 text-xs font-medium shadow-md">
              <Footprints className="w-3.5 h-3.5 text-zinc-300" />
              <span>A pé · Aproxime-se de um veículo ou roube um carro com [F]</span>
            </div>
          )}

          {/* Photo Mode & Replay Button */}
          <button
            type="button"
            onClick={() => engineRef.current?.enterPhotoMode()}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-black shadow-xl transition border bg-sky-600 hover:bg-sky-500 text-white border-sky-400/40 shadow-sky-600/20 active:scale-95"
            title="Abrir Modo Foto com Replay de até 5 minutos (Tecla P)"
          >
            <Camera className="w-4 h-4" />
            <span>Modo Foto & Replay (P)</span>
          </button>
        </div>

        {/* Speedometer, HP & Energy/Nitro Bars Styled by Selected HUD */}
        {hudStyle === 'racing_pro' ? (
          <div className="bg-zinc-950/95 border border-amber-500/60 px-5 py-2.5 rounded-xl shadow-2xl flex items-center gap-5">
            <div className="flex flex-col gap-1 w-28">
              <div className="flex justify-between text-[10px] font-bold tabular-nums">
                <span className="text-emerald-400">HP</span>
                <span className={telemetry.playerHealth <= 30 ? 'text-red-400' : 'text-zinc-100'}>
                  {telemetry.playerHealth}%
                </span>
              </div>
              <div className="w-full bg-zinc-800 h-2 rounded-xs overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    telemetry.playerHealth <= 30 ? 'bg-red-500' : telemetry.playerHealth <= 60 ? 'bg-amber-400' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${telemetry.playerHealth}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 border-x border-zinc-800 px-5">
              <div className="w-10 h-10 rounded-lg bg-amber-500 text-zinc-950 font-display text-2xl font-bold flex items-center justify-center tabular-nums">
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
                <span className="text-xs font-bold text-amber-400">KM/H</span>
              </div>
            </div>

            <div className="flex flex-col gap-1 w-28">
              <div className="flex justify-between text-[10px] font-bold text-amber-400 tabular-nums">
                <span>{telemetry.locomotionMode === 'car' || telemetry.locomotionMode === 'motorcycle' ? 'NOS' : 'FOLEGO'}</span>
                <span>{telemetry.nitroAmount}%</span>
              </div>
              <div className="w-full bg-zinc-800 h-2 rounded-xs overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 ${telemetry.isNitroActive ? 'bg-sky-400' : 'bg-amber-500'}`}
                  style={{ width: `${telemetry.nitroAmount}%` }}
                />
              </div>
            </div>
          </div>
        ) : hudStyle === 'minimal' ? (
          <div className="flex items-center gap-4 bg-zinc-950/75 border border-zinc-800/80 px-4 py-1.5 rounded-xl">
            <span className="text-3xl font-mono font-bold text-zinc-50 tabular-nums">
              {Math.abs(telemetry.speed)} <span className="text-xs text-amber-400">KM/H</span>
            </span>
            <span className="text-xs font-mono text-emerald-400 font-bold tabular-nums">
              HP {telemetry.playerHealth}%
            </span>
            <span className="text-xs font-mono text-amber-300 font-bold tabular-nums">
              NOS {telemetry.nitroAmount}%
            </span>
          </div>
        ) : hudStyle === 'retro_led' ? (
          <div className="bg-[#0b0b0e] border-2 border-red-900/80 px-5 py-2.5 rounded-xl shadow-2xl flex items-center gap-4 sm:gap-6">
            {/* Segmented LED HP */}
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

            <div className="flex items-baseline gap-2 border-x border-red-950 px-4">
              <span className="text-4xl sm:text-5xl font-mono font-bold text-red-500 tracking-tighter tabular-nums">
                {String(Math.abs(telemetry.speed)).padStart(3, '0')}
              </span>
              <div className="flex flex-col leading-none font-mono">
                <span className="text-[11px] font-bold text-amber-400">KM/H</span>
                <span className="text-[10px] text-red-400">
                  G-{telemetry.gear}
                </span>
              </div>
            </div>

            {/* Segmented LED NOS */}
            <div className="flex flex-col gap-1 w-28">
              <div className="flex justify-between text-[10px] font-mono font-bold text-amber-400 tabular-nums">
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
          </div>
        ) : (
          <div className="flex items-end justify-center gap-3 sm:gap-4">
            <div className="bg-zinc-900/95 border border-zinc-700 px-4 py-2.5 rounded-xl shadow-xl flex flex-col gap-1 w-32 sm:w-36">
              <div className="flex justify-between text-[10px] font-bold tabular-nums">
                <span className="flex items-center gap-1 text-emerald-400">
                  <Heart className="w-3 h-3" />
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
                      ? 'bg-red-500'
                      : telemetry.playerHealth <= 60
                      ? 'bg-amber-400'
                      : 'bg-emerald-500'
                  }`}
                  style={{ width: `${telemetry.playerHealth}%` }}
                />
              </div>
            </div>

            <div className="bg-zinc-900/95 border border-zinc-700 px-5 py-2.5 rounded-xl shadow-2xl flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl font-mono font-bold text-zinc-50 tracking-tighter tabular-nums">
                {Math.abs(telemetry.speed)}
              </span>
              <div className="flex flex-col items-start leading-none">
                <span className="text-xs font-bold text-amber-400">KM/H</span>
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

            <div className="bg-zinc-900/95 border border-zinc-700 px-4 py-2.5 rounded-xl shadow-xl flex flex-col gap-1 w-36">
              <div className="flex justify-between text-[10px] font-bold text-amber-400 tabular-nums">
                <span className="flex items-center gap-1">
                  <Zap className="w-3 h-3 text-amber-400" />
                  {telemetry.locomotionMode === 'car' || telemetry.locomotionMode === 'motorcycle' ? 'NOS' : 'FOLEGO'}
                </span>
                <span>{telemetry.nitroAmount}%</span>
              </div>
              <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-100 ${
                    telemetry.isNitroActive ? 'bg-amber-300' : 'bg-amber-500'
                  }`}
                  style={{ width: `${telemetry.nitroAmount}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Mobile / Touch Controls Overlay */}
        <div className="w-full flex items-center justify-between px-2 pointer-events-auto">
          <div className="flex items-center gap-2">
            <button
              onPointerDown={() => { if (engineRef.current) engineRef.current.inputSteer = 1; }}
              onPointerUp={() => { if (engineRef.current) engineRef.current.inputSteer = 0; }}
              onPointerLeave={() => { if (engineRef.current) engineRef.current.inputSteer = 0; }}
              className="w-16 h-16 rounded-xl bg-slate-800/90 active:bg-amber-500 active:text-slate-950 border border-slate-600 text-white font-black text-xl flex items-center justify-center shadow-lg transition select-none"
            >
              ◀
            </button>
            <button
              onPointerDown={() => { if (engineRef.current) engineRef.current.inputSteer = -1; }}
              onPointerUp={() => { if (engineRef.current) engineRef.current.inputSteer = 0; }}
              onPointerLeave={() => { if (engineRef.current) engineRef.current.inputSteer = 0; }}
              className="w-16 h-16 rounded-xl bg-slate-800/90 active:bg-amber-500 active:text-slate-950 border border-slate-600 text-white font-black text-xl flex items-center justify-center shadow-lg transition select-none"
            >
              ▶
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onPointerDown={() => { if (engineRef.current) engineRef.current.inputHandbrake = true; }}
              onPointerUp={() => { if (engineRef.current) engineRef.current.inputHandbrake = false; }}
              onPointerLeave={() => { if (engineRef.current) engineRef.current.inputHandbrake = false; }}
              className="px-3.5 h-16 rounded-xl bg-amber-600/90 active:bg-amber-400 text-white active:text-slate-950 font-bold text-xs flex flex-col items-center justify-center border border-amber-500/50 shadow-lg transition select-none"
            >
              <RotateCcw className="w-4 h-4 mb-0.5" />
              <span>
                {telemetry.locomotionMode === 'skateboard'
                  ? 'MANOBRA'
                  : telemetry.locomotionMode === 'on_foot'
                  ? 'ESQUIVA'
                  : 'DRIFT'}
              </span>
            </button>

            <button
              onPointerDown={() => { if (engineRef.current) engineRef.current.inputNitro = true; }}
              onPointerUp={() => { if (engineRef.current) engineRef.current.inputNitro = false; }}
              onPointerLeave={() => { if (engineRef.current) engineRef.current.inputNitro = false; }}
              className="px-3.5 h-16 rounded-xl bg-cyan-600/90 active:bg-cyan-400 text-white active:text-slate-950 font-bold text-xs flex flex-col items-center justify-center border border-cyan-400/50 shadow-lg transition select-none"
            >
              <Zap className="w-4 h-4 mb-0.5" />
              <span>
                {telemetry.locomotionMode === 'car' || telemetry.locomotionMode === 'motorcycle' ? 'NITRO' : 'SPRINT'}
              </span>
            </button>

            <button
              onPointerDown={() => { if (engineRef.current) engineRef.current.inputBrake = 1; }}
              onPointerUp={() => { if (engineRef.current) engineRef.current.inputBrake = 0; }}
              onPointerLeave={() => { if (engineRef.current) engineRef.current.inputBrake = 0; }}
              className="w-16 h-16 rounded-xl bg-red-600/90 active:bg-red-400 text-white font-black text-xs flex flex-col items-center justify-center border border-red-500/50 shadow-lg transition select-none"
            >
              <span>{telemetry.locomotionMode === 'on_foot' ? 'RECUAR' : 'FREIO'}</span>
            </button>

            <button
              onPointerDown={() => { if (engineRef.current) engineRef.current.inputThrottle = 1; }}
              onPointerUp={() => { if (engineRef.current) engineRef.current.inputThrottle = 0; }}
              onPointerLeave={() => { if (engineRef.current) engineRef.current.inputThrottle = 0; }}
              className="w-20 h-16 rounded-xl bg-amber-500 hover:bg-amber-400 active:bg-amber-300 text-slate-950 font-black text-sm flex flex-col items-center justify-center border border-amber-300 shadow-lg transition select-none"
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

        {/* Keyboard Hint */}
        <div className="text-[11px] text-slate-300 font-medium hidden sm:block bg-slate-900/75 px-3 py-1 rounded-md">
          Teclado: <kbd className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded">W/A/S/D</kbd> Mover • <kbd className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded">F</kbd> Entrar/Sair/Roubar Veículo • <kbd className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded">P</kbd> Modo Foto & Replay • <kbd className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded">E</kbd> Entrar no Local • <kbd className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded">M/T</kbd> Celular • <kbd className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded">Espaço</kbd> Drift/Esquiva • <kbd className="bg-slate-800 text-slate-200 px-1 py-0.5 rounded">Shift</kbd> Nitro
        </div>
      </div>

      {/* Photo Mode & 5-Minute Replay Modal Overlay */}
      {telemetry.isPhotoMode && (
        <PhotoModeModal
          engineRef={engineRef}
          telemetry={telemetry}
          onClose={() => engineRef.current?.exitPhotoMode()}
        />
      )}
    </div>
  );
};
