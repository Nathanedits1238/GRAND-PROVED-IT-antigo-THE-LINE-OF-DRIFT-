import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Camera,
  Play,
  Pause,
  Rewind,
  FastForward,
  RotateCcw,
  Download,
  Eye,
  EyeOff,
  X,
  Check,
  Minimize2,
  Maximize2
} from 'lucide-react';
import { DriftEngine, GameTelemetry } from '../game/threeEngine';
import { GameLanguage, PhotoFilterId } from '../types/game';
import { localizePhotoFilter, normalizeLanguage, t } from '../i18n/translations';

interface PhotoModeModalProps {
  engineRef: React.MutableRefObject<DriftEngine | null>;
  telemetry: GameTelemetry;
  language?: GameLanguage;
  onClose: () => void;
  onRewindSuccess?: () => void;
}

export const PhotoModeModal: React.FC<PhotoModeModalProps> = ({
  engineRef,
  telemetry,
  language,
  onClose,
  onRewindSuccess
}) => {
  const lang = normalizeLanguage(language);
  const [hideUI, setHideUI] = useState(false);
  const [isMinimized, setIsMinimized] = useState(true);
  const [activeTab, setActiveTab] = useState<'camera' | 'filters'>('camera');
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string | null>(null);
  const [rewindSuccessNotice, setRewindSuccessNotice] = useState(false);
  const isDraggingRef = useRef(false);
  const lastMousePosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const timeline = telemetry.replayTimeline;
  const cameraState = telemetry.photoCamera;

  // Format seconds into MM:SS.S
  const formatTime = (seconds: number) => {
    const isNeg = seconds < 0;
    const abs = Math.abs(seconds);
    const m = Math.floor(abs / 60);
    const s = Math.floor(abs % 60);
    const ms = Math.floor((abs % 1) * 10);
    const sign = isNeg ? '-' : '';
    return `${sign}${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${ms}`;
  };

  // Keyboard shortcuts: H hide UI, M minimize/expand, Esc/P close, Space play/pause
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyH') {
        setHideUI((prev) => !prev);
      } else if (e.code === 'KeyM') {
        setIsMinimized((prev) => !prev);
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        if (capturedPhotoUrl) {
          setCapturedPhotoUrl(null);
        } else {
          onClose();
        }
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (timeline) {
          engineRef.current?.setReplayPlaying(!timeline.isPlaying);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [capturedPhotoUrl, onClose, timeline, engineRef]);

  // Viewport Drag-to-Orbit handlers
  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('.photo-ui-dock')) return;
    isDraggingRef.current = true;
    lastMousePosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDraggingRef.current || !cameraState) return;
    const dx = e.clientX - lastMousePosRef.current.x;
    const dy = e.clientY - lastMousePosRef.current.y;
    lastMousePosRef.current = { x: e.clientX, y: e.clientY };

    const newYaw = cameraState.orbitAngle - dx * 0.008;
    const newPitch = cameraState.pitch + dy * 0.006;
    engineRef.current?.setPhotoCameraOrbit(newYaw, newPitch, cameraState.distance);
  }, [cameraState, engineRef]);

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (!cameraState) return;
    const zoomDelta = e.deltaY * 0.015;
    engineRef.current?.setPhotoCameraOrbit(
      cameraState.orbitAngle,
      cameraState.pitch,
      cameraState.distance + zoomDelta
    );
  }, [cameraState, engineRef]);

  // Camera Presets
  const applyPreset = (type: 'rear' | 'front' | 'side' | 'close' | 'drone') => {
    const heading = telemetry.playerHeading;
    if (type === 'rear') {
      engineRef.current?.setPhotoCameraOrbit(heading + Math.PI, 0.28, 7.5);
    } else if (type === 'front') {
      engineRef.current?.setPhotoCameraOrbit(heading, 0.16, 6.2);
    } else if (type === 'side') {
      engineRef.current?.setPhotoCameraOrbit(heading + Math.PI * 0.65, 0.22, 6.8);
    } else if (type === 'close') {
      engineRef.current?.setPhotoCameraOrbit(heading + 0.45, 0.18, 3.4);
    } else if (type === 'drone') {
      engineRef.current?.setPhotoCameraOrbit(heading + Math.PI, 0.95, 15.0);
    }
  };

  // Capture screenshot
  const handleTakeScreenshot = async () => {
    if (!engineRef.current) return;
    const url = await engineRef.current.captureScreenshot();
    setCapturedPhotoUrl(url);
  };

  // Rewind game time
  const handleRewindTime = () => {
    if (!engineRef.current) return;
    const success = engineRef.current.rewindToCurrentReplayTime();
    if (success) {
      setRewindSuccessNotice(true);
      setTimeout(() => {
        setRewindSuccessNotice(false);
        onRewindSuccess?.();
        onClose();
      }, 700);
    }
  };

  const filters: Array<{ id: PhotoFilterId; label: string; bg: string }> = [
    { id: 'none', label: localizePhotoFilter('none', lang), bg: 'bg-zinc-800' },
    { id: 'cyberpunk', label: localizePhotoFilter('cyberpunk', lang), bg: 'bg-zinc-600' },
    { id: 'vintage', label: localizePhotoFilter('vintage', lang), bg: 'bg-stone-600' },
    { id: 'noir', label: localizePhotoFilter('noir', lang), bg: 'bg-zinc-900' },
    { id: 'vibrant', label: localizePhotoFilter('vibrant', lang), bg: 'bg-[#b3893b]' },
    { id: 'dramatic', label: localizePhotoFilter('dramatic', lang), bg: 'bg-red-950' }
  ];

  return (
    <div
      className="absolute inset-0 z-40 select-none overflow-hidden"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onWheel={handleWheel}
    >
      {/* Rewind Time Overlay */}
      {rewindSuccessNotice && (
        <div className="absolute inset-0 z-50 bg-zinc-950/70 backdrop-blur-xs flex items-center justify-center pointer-events-none">
          <div className="bg-zinc-950/95 border border-zinc-600 px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3">
            <RotateCcw className="w-6 h-6 text-[#b3893b]" />
            <div className="flex flex-col">
              <span className="text-sm font-bold text-stone-200 tracking-wider uppercase">
                Linha do Tempo Restaurada
              </span>
              <span className="text-xs text-zinc-400">
                Retornando exatamente a este momento...
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Restore UI button when completely hidden */}
      {hideUI && (
        <button
          type="button"
          onClick={() => setHideUI(false)}
          className="photo-ui-dock absolute top-4 right-4 z-50 px-3 py-2 rounded-xl bg-zinc-950/85 hover:bg-zinc-900 border border-zinc-800 text-zinc-200 shadow-xl transition flex items-center gap-2 text-xs font-semibold"
          title="Exibir Interface (Tecla H)"
        >
          <Eye className="w-4 h-4 text-[#d4a954]" />
          <span>Mostrar UI (H)</span>
        </button>
      )}

      {/* Minimized Dock: single slim floating bottom bar keeping the 3D scene clear */}
      {!hideUI && isMinimized && (
        <div className="photo-ui-dock absolute bottom-4 left-1/2 -translate-x-1/2 max-w-[96vw] bg-zinc-950/90 border border-zinc-800 backdrop-blur-md rounded-xl px-3 py-2 shadow-2xl flex flex-wrap items-center justify-center gap-1.5 pointer-events-auto">
          <span className="text-[11px] font-mono font-bold text-[#d4a954] tabular-nums px-1.5">
            {formatTime(timeline?.currentOffsetSec ?? 0)}
          </span>

          <div className="h-4 w-px bg-zinc-800" />

          <button
            type="button"
            onClick={() => engineRef.current?.stepReplay(-5)}
            className="px-2 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-semibold flex items-center gap-1 transition"
            title="Voltar 5 segundos"
          >
            <Rewind className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">-5s</span>
          </button>

          <button
            type="button"
            onClick={() => engineRef.current?.setReplayPlaying(!timeline?.isPlaying)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition ${
              timeline?.isPlaying
                ? 'bg-[#b3893b] text-zinc-950'
                : 'bg-zinc-800 text-zinc-100 hover:bg-zinc-700'
            }`}
            title="Play / Pause (Barra de Espaço)"
          >
            {timeline?.isPlaying ? (
              <Pause className="w-3.5 h-3.5 fill-current" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" />
            )}
          </button>

          <button
            type="button"
            onClick={() => engineRef.current?.stepReplay(5)}
            className="px-2 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-semibold flex items-center gap-1 transition"
            title="Avançar 5 segundos"
          >
            <FastForward className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">+5s</span>
          </button>

          <div className="h-4 w-px bg-zinc-800" />

          <button
            type="button"
            onClick={handleTakeScreenshot}
            className="px-3 py-1.5 rounded-lg bg-stone-200 hover:bg-stone-100 text-zinc-950 font-bold text-xs flex items-center gap-1.5 shadow transition active:scale-95"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{t(lang, 'photo.capture')}</span>
          </button>

          <button
            type="button"
            onClick={handleRewindTime}
            className="px-3 py-1.5 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 font-bold text-xs flex items-center gap-1.5 shadow transition active:scale-95"
            title="Restaurar este momento no jogo"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Voltar Momento</span>
          </button>

          <div className="h-4 w-px bg-zinc-800" />

          <button
            type="button"
            onClick={() => setIsMinimized(false)}
            className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-semibold flex items-center gap-1.5 transition"
            title="Expandir Controles (Tecla M)"
          >
            <Maximize2 className="w-3.5 h-3.5 text-[#d4a954]" />
            <span className="hidden md:inline">Expandir</span>
          </button>

          <button
            type="button"
            onClick={() => setHideUI(true)}
            className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-zinc-100 transition"
            title="Ocultar UI (Tecla H)"
          >
            <EyeOff className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition"
            title={t(lang, 'common.close')}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Expanded HUD Overlays (shown when !hideUI && !isMinimized) */}
      {!hideUI && !isMinimized && (
        <>
          {/* Compact Top Corners */}
          <div className="photo-ui-dock absolute top-4 left-4 flex items-center gap-2.5 bg-zinc-950/92 border border-zinc-800 backdrop-blur-md px-3.5 py-2 rounded-xl shadow-2xl pointer-events-auto">
            <Camera className="w-4 h-4 text-[#d4a954]" />
            <span className="text-xs font-bold tracking-wider text-zinc-100 uppercase">
              {t(lang, 'photo.title')}
            </span>
          </div>

          <div className="photo-ui-dock absolute top-4 right-4 flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={() => setIsMinimized(true)}
              className="px-2.5 py-2 rounded-xl bg-zinc-950/90 hover:bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-semibold flex items-center gap-1.5 shadow-xl transition"
              title="Minimizar Menu (Tecla M)"
            >
              <Minimize2 className="w-3.5 h-3.5 text-[#d4a954]" />
              <span className="hidden sm:inline">Minimizar (M)</span>
            </button>

            <button
              type="button"
              onClick={() => setHideUI(true)}
              className="px-2.5 py-2 rounded-xl bg-zinc-950/90 hover:bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-zinc-100 text-xs font-semibold flex items-center gap-1.5 shadow-xl transition"
              title="Ocultar Interface (Tecla H)"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ocultar (H)</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-zinc-950/90 hover:bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 shadow-xl transition"
              title={t(lang, 'common.close')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Left Panel: Camera Controls & Filters */}
          <div className="photo-ui-dock absolute left-4 top-16 bottom-28 w-64 bg-zinc-950/92 border border-zinc-800 backdrop-blur-md rounded-xl p-3.5 shadow-2xl flex flex-col gap-3 pointer-events-auto overflow-y-auto">
            {/* Tab Switcher */}
            <div className="grid grid-cols-2 gap-1 bg-zinc-900 p-1 rounded-lg border border-zinc-800">
              <button
                type="button"
                onClick={() => setActiveTab('camera')}
                className={`py-1.5 text-xs font-bold rounded-md transition ${
                  activeTab === 'camera'
                    ? 'bg-stone-200 text-zinc-950 shadow'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {t(lang, 'hud.camera')}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('filters')}
                className={`py-1.5 text-xs font-bold rounded-md transition ${
                  activeTab === 'filters'
                    ? 'bg-stone-200 text-zinc-950 shadow'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {t(lang, 'photo.filter')}
              </button>
            </div>

            {activeTab === 'camera' && (
              <div className="flex flex-col gap-3">
                {/* Angle Presets */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                    Ângulos Rápidos
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyPreset('rear')}
                      className="px-2 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-200 text-left transition"
                    >
                      Traseira
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset('front')}
                      className="px-2 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-200 text-left transition"
                    >
                      Frontal Baixa
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset('side')}
                      className="px-2 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-200 text-left transition"
                    >
                      Lateral Drift
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset('close')}
                      className="px-2 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-200 text-left transition"
                    >
                      Close Piloto
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset('drone')}
                      className="col-span-2 px-2 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-200 text-center transition"
                    >
                      Drone Aéreo Panorâmico
                    </button>
                  </div>
                </div>

                {/* Distance / Zoom Slider */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] font-semibold text-zinc-300">
                    <span>Distância (Zoom)</span>
                    <span className="font-mono text-[#d4a954] tabular-nums">
                      {cameraState?.distance.toFixed(1)}m
                    </span>
                  </div>
                  <input
                    type="range"
                    min="2.2"
                    max="22"
                    step="0.2"
                    value={cameraState?.distance ?? 7.5}
                    onChange={(e) =>
                      engineRef.current?.setPhotoCameraOrbit(
                        cameraState?.orbitAngle ?? 0,
                        cameraState?.pitch ?? 0.28,
                        parseFloat(e.target.value)
                      )
                    }
                    className="accent-[#b3893b] cursor-pointer"
                  />
                </div>

                {/* Field of View (FOV) */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] font-semibold text-zinc-300">
                    <span>Abertura Lente (FOV)</span>
                    <span className="font-mono text-[#d4a954] tabular-nums">
                      {Math.round(cameraState?.fov ?? 60)}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min="28"
                    max="85"
                    step="1"
                    value={cameraState?.fov ?? 60}
                    onChange={(e) => engineRef.current?.setPhotoFov(parseInt(e.target.value, 10))}
                    className="accent-[#b3893b] cursor-pointer"
                  />
                  <div className="flex justify-between text-[9px] text-zinc-500">
                    <span>Telefoto (28°)</span>
                    <span>Padrão</span>
                    <span>Olho de Peixe (85°)</span>
                  </div>
                </div>

                {/* Orbit Yaw Slider */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] font-semibold text-zinc-300">
                    <span>Ângulo Horizontal</span>
                    <span className="font-mono text-[#d4a954] tabular-nums">
                      {Math.round((((cameraState?.orbitAngle ?? 0) * 180) / Math.PI) % 360)}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max={Math.PI * 2}
                    step="0.05"
                    value={(cameraState?.orbitAngle ?? 0) % (Math.PI * 2)}
                    onChange={(e) =>
                      engineRef.current?.setPhotoCameraOrbit(
                        parseFloat(e.target.value),
                        cameraState?.pitch ?? 0.28,
                        cameraState?.distance ?? 7.5
                      )
                    }
                    className="accent-[#b3893b] cursor-pointer"
                  />
                </div>

                {/* Pitch Slider */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] font-semibold text-zinc-300">
                    <span>Elevação Vertical</span>
                    <span className="font-mono text-[#d4a954] tabular-nums">
                      {Math.round(((cameraState?.pitch ?? 0.28) * 180) / Math.PI)}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min="-0.3"
                    max="1.1"
                    step="0.03"
                    value={cameraState?.pitch ?? 0.28}
                    onChange={(e) =>
                      engineRef.current?.setPhotoCameraOrbit(
                        cameraState?.orbitAngle ?? 0,
                        parseFloat(e.target.value),
                        cameraState?.distance ?? 7.5
                      )
                    }
                    className="accent-[#b3893b] cursor-pointer"
                  />
                </div>
              </div>
            )}

            {activeTab === 'filters' && (
              <div className="flex flex-col gap-2">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                  Estilos de Imagem
                </span>
                {filters.map((f) => {
                  const active = (cameraState?.filter ?? 'none') === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => engineRef.current?.setPhotoFilter(f.id)}
                      className={`flex items-center justify-between p-2 rounded-lg border text-xs font-bold transition ${
                        active
                          ? 'border-[#b3893b] bg-zinc-900 text-zinc-100'
                          : 'border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:bg-zinc-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className={`w-4 h-4 rounded-full ${f.bg} border border-white/20`} />
                        <span>{f.label}</span>
                      </div>
                      {active && <Check className="w-3.5 h-3.5 text-[#d4a954]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bottom Bar: Timeline Scrubber & Action Controls */}
          <div className="photo-ui-dock absolute bottom-4 left-4 right-4 bg-zinc-950/92 border border-zinc-800 backdrop-blur-md rounded-xl p-3 shadow-2xl flex flex-col gap-2.5 pointer-events-auto max-w-3xl mx-auto">
            {/* Timeline Row */}
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono font-bold text-stone-200 tabular-nums shrink-0 w-16 text-right">
                {formatTime(timeline?.currentOffsetSec ?? 0)}
              </span>

              <div className="flex-1 relative flex items-center">
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.001"
                  value={timeline?.progressRatio ?? 1}
                  onChange={(e) => engineRef.current?.scrubReplay(parseFloat(e.target.value))}
                  className="w-full accent-[#b3893b] cursor-pointer h-2 bg-zinc-800 rounded-lg"
                />
              </div>

              <span className="text-xs font-mono text-zinc-400 tabular-nums shrink-0 w-16">
                /{formatTime(timeline?.totalSeconds ?? 0)}
              </span>
            </div>

            {/* Transport & Primary Actions Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-800/80">
              {/* Transport Buttons */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => engineRef.current?.stepReplay(-5)}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-bold flex items-center gap-1 transition"
                  title="Voltar 5 segundos"
                >
                  <Rewind className="w-3.5 h-3.5" />
                  <span>-5s</span>
                </button>

                <button
                  type="button"
                  onClick={() => engineRef.current?.setReplayPlaying(!timeline?.isPlaying)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow transition ${
                    timeline?.isPlaying
                      ? 'bg-[#b3893b] text-zinc-950'
                      : 'bg-zinc-800 text-zinc-100 hover:bg-zinc-700'
                  }`}
                  title="Play / Pause (Barra de Espaço)"
                >
                  {timeline?.isPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5 fill-current" />
                      <span>Pausar</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Reproduzir</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => engineRef.current?.stepReplay(5)}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-bold flex items-center gap-1 transition"
                  title="Avançar 5 segundos"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  <span>+5s</span>
                </button>

                {/* Speed selector */}
                <div className="flex items-center ml-1 bg-zinc-900 rounded-lg p-0.5 border border-zinc-800">
                  {[0.5, 1.0, 2.0].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => engineRef.current?.setReplaySpeed(s)}
                      className={`px-1.5 py-1 text-[10px] font-bold rounded ${
                        timeline?.playbackSpeed === s
                          ? 'bg-stone-200 text-zinc-950'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {s}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Main Actions: Screenshot & Rewind Time */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTakeScreenshot}
                  className="px-3.5 py-1.5 rounded-lg bg-stone-200 hover:bg-stone-100 text-zinc-950 font-bold text-xs flex items-center gap-1.5 shadow transition active:scale-95"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{t(lang, 'photo.capture')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleRewindTime}
                  className="px-3.5 py-1.5 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 font-bold text-xs flex items-center gap-1.5 shadow transition active:scale-95"
                  title="Restaura a posição, veículo, saúde e perseguição para este momento e continua jogando!"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Voltar a este momento</span>
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Captured Photo Preview Dialog */}
      {capturedPhotoUrl && (
        <div className="photo-ui-dock absolute inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl max-w-2xl w-full p-4 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#d4a954]" />
                <span className="text-xs font-bold tracking-wider text-zinc-100 uppercase">
                  Foto Capturada
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCapturedPhotoUrl(null)}
                className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative rounded-lg overflow-hidden border border-zinc-800 bg-zinc-900 max-h-[60vh] flex items-center justify-center">
              <img
                src={capturedPhotoUrl}
                alt="Captura do Modo Foto"
                className="w-full h-auto object-contain max-h-[60vh]"
              />
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[11px] text-zinc-400">
                Resolução nativa capturada direto da renderização 3D.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCapturedPhotoUrl(null)}
                  className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-bold"
                >
                  Fechar
                </button>
                <a
                  href={capturedPhotoUrl}
                  download={`grand-proved-it-shot-${Date.now()}.png`}
                  className="px-4 py-1.5 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 text-xs font-bold flex items-center gap-1.5 shadow"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Baixar PNG</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
