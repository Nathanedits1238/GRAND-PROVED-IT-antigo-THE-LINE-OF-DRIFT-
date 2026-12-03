import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Camera,
  Play,
  Pause,
  Rewind,
  FastForward,
  RotateCcw,
  Sliders,
  Download,
  Eye,
  EyeOff,
  X,
  Sparkles,
  Zap,
  Check
} from 'lucide-react';
import { DriftEngine, GameTelemetry } from '../game/threeEngine';
import { PhotoFilterId } from '../types/game';

interface PhotoModeModalProps {
  engineRef: React.MutableRefObject<DriftEngine | null>;
  telemetry: GameTelemetry;
  onClose: () => void;
  onRewindSuccess?: () => void;
}

export const PhotoModeModal: React.FC<PhotoModeModalProps> = ({
  engineRef,
  telemetry,
  onClose,
  onRewindSuccess
}) => {
  const [hideUI, setHideUI] = useState(false);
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

  // Keyboard shortcut to toggle UI (H) or close (Escape / P)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyH') {
        setHideUI((prev) => !prev);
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
    { id: 'none', label: 'Natural', bg: 'bg-zinc-800' },
    { id: 'cyberpunk', label: 'Cyberpunk Neon', bg: 'bg-gradient-to-r from-pink-500 to-cyan-500' },
    { id: 'vintage', label: 'Vintage 70s', bg: 'bg-gradient-to-r from-amber-600 to-yellow-800' },
    { id: 'noir', label: 'Noir P&B', bg: 'bg-gradient-to-r from-zinc-900 to-zinc-400' },
    { id: 'vibrant', label: 'Super Cores', bg: 'bg-gradient-to-r from-emerald-500 to-amber-500' },
    { id: 'dramatic', label: 'Dramático', bg: 'bg-gradient-to-r from-indigo-900 to-red-800' }
  ];

  return (
    <div
      className="absolute inset-0 z-40 select-none overflow-hidden"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onWheel={handleWheel}
    >
      {/* Rewind Time Flash Overlay */}
      {rewindSuccessNotice && (
        <div className="absolute inset-0 z-50 bg-cyan-400/30 backdrop-blur-xs flex items-center justify-center animate-pulse pointer-events-none">
          <div className="bg-zinc-950/90 border border-cyan-400 px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3">
            <Zap className="w-7 h-7 text-cyan-400 animate-spin" />
            <div className="flex flex-col">
              <span className="text-sm font-black text-cyan-300 tracking-wider uppercase">
                Linha do Tempo Restaurada!
              </span>
              <span className="text-xs text-zinc-300">
                Voltando a jogar exatamente neste momento...
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Floating Hide/Show UI Button (Always accessible) */}
      <button
        type="button"
        onClick={() => setHideUI((prev) => !prev)}
        className="absolute top-4 right-4 z-50 p-2.5 rounded-xl bg-zinc-950/80 hover:bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white shadow-xl transition flex items-center gap-2 text-xs font-semibold"
        title="Ocultar/Exibir Interface (Tecla H)"
      >
        {hideUI ? <Eye className="w-4 h-4 text-amber-400" /> : <EyeOff className="w-4 h-4" />}
        <span className="hidden sm:inline">{hideUI ? 'Mostrar UI (H)' : 'Ocultar UI (H)'}</span>
      </button>

      {/* Main HUD Overlays (hidden if hideUI is true) */}
      {!hideUI && (
        <>
          {/* Top Bar */}
          <div className="photo-ui-dock absolute top-4 left-4 right-20 flex items-center justify-between pointer-events-auto">
            <div className="flex items-center gap-3 bg-zinc-950/90 border border-zinc-800/90 backdrop-blur-md px-4 py-2 rounded-2xl shadow-2xl">
              <div className="w-8 h-8 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-400">
                <Camera className="w-4 h-4" />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black tracking-wider text-white uppercase">
                    Modo Foto & Replay
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-500/20 text-red-400 border border-red-500/30">
                    BUFFER 5 MIN
                  </span>
                </div>
                <span className="text-[11px] text-zinc-400">
                  Arraste na tela para orbitar câmera livremente
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2.5 rounded-xl bg-zinc-950/80 hover:bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white transition"
              title="Sair do Modo Foto (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Left Panel: Camera Controls & Filters */}
          <div className="photo-ui-dock absolute left-4 top-24 bottom-32 w-72 bg-zinc-950/90 border border-zinc-800/90 backdrop-blur-md rounded-2xl p-4 shadow-2xl flex flex-col gap-3 pointer-events-auto overflow-y-auto">
            {/* Tab Switcher */}
            <div className="grid grid-cols-2 gap-1 bg-zinc-900/90 p-1 rounded-xl border border-zinc-800">
              <button
                type="button"
                onClick={() => setActiveTab('camera')}
                className={`py-1.5 text-xs font-bold rounded-lg transition ${
                  activeTab === 'camera'
                    ? 'bg-sky-500 text-zinc-950 shadow'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Câmera Livre
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('filters')}
                className={`py-1.5 text-xs font-bold rounded-lg transition ${
                  activeTab === 'filters'
                    ? 'bg-sky-500 text-zinc-950 shadow'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Filtros & Cor
              </button>
            </div>

            {activeTab === 'camera' && (
              <div className="flex flex-col gap-3.5">
                {/* Angle Presets */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
                    Ângulos Rápidos
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyPreset('rear')}
                      className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-200 text-left transition"
                    >
                      Traseira
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset('front')}
                      className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-200 text-left transition"
                    >
                      Frontal Baixa
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset('side')}
                      className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-200 text-left transition"
                    >
                      Lateral Drift
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset('close')}
                      className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-200 text-left transition"
                    >
                      Close Piloto
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPreset('drone')}
                      className="col-span-2 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-200 text-center transition"
                    >
                      Drone Aéreo Panorâmico
                    </button>
                  </div>
                </div>

                {/* Distance / Zoom Slider */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] font-semibold text-zinc-300">
                    <span>Distância (Zoom)</span>
                    <span className="font-mono text-sky-400">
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
                    className="accent-sky-500 cursor-pointer"
                  />
                </div>

                {/* Field of View (FOV) */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] font-semibold text-zinc-300">
                    <span>Abertura Lente (FOV)</span>
                    <span className="font-mono text-sky-400">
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
                    className="accent-sky-500 cursor-pointer"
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
                    <span className="font-mono text-sky-400">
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
                    className="accent-sky-500 cursor-pointer"
                  />
                </div>

                {/* Pitch Slider */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] font-semibold text-zinc-300">
                    <span>Elevação Vertical</span>
                    <span className="font-mono text-sky-400">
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
                    className="accent-sky-500 cursor-pointer"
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
                      className={`flex items-center justify-between p-2 rounded-xl border text-xs font-bold transition ${
                        active
                          ? 'border-sky-400 bg-sky-500/20 text-white'
                          : 'border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:bg-zinc-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className={`w-4 h-4 rounded-full ${f.bg} border border-white/20`} />
                        <span>{f.label}</span>
                      </div>
                      {active && <Check className="w-3.5 h-3.5 text-sky-400" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bottom Bar: Timeline Scrubber & Action Controls */}
          <div className="photo-ui-dock absolute bottom-4 left-4 right-4 bg-zinc-950/95 border border-zinc-800/90 backdrop-blur-md rounded-2xl p-3.5 shadow-2xl flex flex-col gap-3 pointer-events-auto max-w-4xl mx-auto">
            {/* Timeline Row */}
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono font-bold text-sky-400 tabular-nums shrink-0 w-16 text-right">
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
                  className="w-full accent-sky-400 cursor-pointer h-2 bg-zinc-800 rounded-lg"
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
                  className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 shadow transition ${
                    timeline?.isPlaying
                      ? 'bg-amber-500 text-zinc-950'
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
                          ? 'bg-sky-500 text-zinc-950'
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
                  className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-zinc-950 font-black text-xs flex items-center gap-2 shadow-lg transition active:scale-95"
                >
                  <Camera className="w-4 h-4" />
                  <span>Capturar Foto</span>
                </button>

                <button
                  type="button"
                  onClick={handleRewindTime}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-zinc-950 font-black text-xs flex items-center gap-2 shadow-lg transition active:scale-95"
                  title="Restaura a posição, veículo, saúde e perseguição para este momento e continua jogando!"
                >
                  <RotateCcw className="w-4 h-4" />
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
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl max-w-2xl w-full p-4 shadow-2xl flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-sky-400" />
                <span className="text-xs font-black tracking-wider text-white uppercase">
                  Foto Capturada
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCapturedPhotoUrl(null)}
                className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative rounded-xl overflow-hidden border border-zinc-800 bg-zinc-900 max-h-[60vh] flex items-center justify-center">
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
                  className="px-4 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-zinc-950 text-xs font-black flex items-center gap-1.5 shadow"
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
