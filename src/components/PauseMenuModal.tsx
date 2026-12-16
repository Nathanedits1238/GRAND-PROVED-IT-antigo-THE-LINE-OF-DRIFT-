import React, { useMemo } from 'react';
import {
  Camera,
  Monitor,
  Sparkles,
  Play,
  Home,
  Lock,
  Check,
  Globe
} from 'lucide-react';
import {
  CameraMode,
  GameLanguage,
  GraphicsQuality,
  HudButtonScales,
  HudStyleId,
  ManualHudConfig,
  PlayerProfile
} from '../types/game';
import { GameTelemetry } from '../game/threeEngine';
import { DEFAULT_MANUAL_HUD, HUD_STYLES } from '../data/gameData';
import { detectDeviceGraphicsCapability } from '../utils/deviceCapabilities';
import { ManualHudEditor } from './ManualHudEditor';
import { HudButtonSizeEditor } from './HudButtonSizeEditor';
import {
  LANGUAGE_OPTIONS,
  normalizeLanguage,
  t,
  localizeHudStyle
} from '../i18n/translations';

interface PauseMenuModalProps {
  telemetry: GameTelemetry;
  profile: PlayerProfile;
  onResume: () => void;
  onExitToMenu: () => void;
  onSelectCameraMode: (mode: CameraMode) => void;
  onSelectHudStyle: (hudStyle: HudStyleId) => void;
  onUpdateManualHud?: (manualHud: ManualHudConfig) => void;
  onUpdateHudButtonScales?: (scales: HudButtonScales) => void;
  onSelectGraphicsQuality: (quality: GraphicsQuality) => void;
  onSelectLanguage?: (language: GameLanguage) => void;
}

export const PauseMenuModal: React.FC<PauseMenuModalProps> = ({
  telemetry,
  profile,
  onResume,
  onExitToMenu,
  onSelectCameraMode,
  onSelectHudStyle,
  onUpdateManualHud,
  onUpdateHudButtonScales,
  onSelectGraphicsQuality,
  onSelectLanguage
}) => {
  const lang = normalizeLanguage(profile.language);
  const deviceCap = useMemo(() => detectDeviceGraphicsCapability(), []);
  const currentHud: HudStyleId = profile.hudStyle ?? 'tactical';
  const manualConfig: ManualHudConfig = profile.manualHud ?? DEFAULT_MANUAL_HUD;
  const effectiveGraphics: GraphicsQuality =
    profile.graphicsQuality === 'ultra' && !deviceCap.ultraSupported
      ? 'high'
      : profile.graphicsQuality;

  const CAMERA_OPTIONS: { id: CameraMode; label: string }[] = [
    { id: 'chase', label: 'Chase' },
    { id: 'far', label: 'Wide' },
    { id: 'hood', label: '1st Person' },
    { id: 'cinematic', label: 'Low Street' }
  ];

  const GRAPHICS_TIERS: { id: GraphicsQuality; label: string }[] = [
    { id: 'low', label: t(lang, 'settings.gfxLow') },
    { id: 'medium', label: t(lang, 'settings.gfxMedium') },
    { id: 'high', label: t(lang, 'settings.gfxHigh') },
    { id: 'ultra', label: t(lang, 'settings.gfxUltra') }
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/85 flex items-center justify-center p-4 pointer-events-auto overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-menu-title"
    >
      <div className="w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-6 sm:p-7 flex flex-col gap-5 my-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-zinc-800">
          <div className="min-w-0">
            <h2
              id="pause-menu-title"
              className="font-display text-2xl font-bold tracking-tight text-zinc-50"
            >
              {t(lang, 'pause.title')}
            </h2>
            <p className="text-xs text-zinc-400 mt-1 truncate">
              {profile.name} · {telemetry.zoneName} · {telemetry.driftScore.toLocaleString()} pts
            </p>
          </div>

          <button
            type="button"
            onClick={onResume}
            className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-semibold transition whitespace-nowrap shrink-0"
          >
            {t(lang, 'pause.resume')} (Esc)
          </button>
        </div>

        {/* 0. Quick Language Selection */}
        {onSelectLanguage && (
          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200 flex items-center gap-2">
                <Globe className="w-4 h-4 text-amber-400" />
                {t(lang, 'pause.languageTitle')}
              </h3>
              <span className="text-xs text-amber-400 font-mono">
                {LANGUAGE_OPTIONS.find((o) => o.id === lang)?.nativeLabel}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {LANGUAGE_OPTIONS.map((opt) => {
                const selected = opt.id === lang;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectLanguage(opt.id)}
                    className={`py-2 px-2 rounded-lg border text-center transition flex flex-col items-center justify-center gap-0.5 ${
                      selected
                        ? 'bg-zinc-950 border-[#b3893b] text-stone-100'
                        : 'bg-zinc-950/70 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                    }`}
                  >
                    <span className="text-xs font-bold whitespace-nowrap">{opt.nativeLabel}</span>
                    <span className="text-[10px] font-mono text-zinc-500">{opt.code}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 1. Camera Selection */}
        <section className="flex flex-col gap-2.5 pt-2 border-t border-zinc-800/80">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200 flex items-center gap-2">
              <Camera className="w-4 h-4 text-amber-400" />
              {t(lang, 'hud.camera')}
            </h3>
            <span className="text-xs text-zinc-400 font-mono">[C]</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {CAMERA_OPTIONS.map((cam) => {
              const selected = telemetry.cameraMode === cam.id;
              return (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => onSelectCameraMode(cam.id)}
                  className={`min-h-[48px] px-3 py-2.5 rounded-xl border text-left transition flex items-center justify-between gap-1 ${
                    selected
                      ? 'bg-zinc-950 border-amber-500 text-amber-400'
                      : 'bg-zinc-950/70 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                  }`}
                >
                  <span className="text-xs font-bold truncate">{cam.label}</span>
                  {selected && <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. HUD Style Selection (Presets + Manual) */}
        <section className="flex flex-col gap-3 pt-2 border-t border-zinc-800/80">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200 flex items-center gap-2">
              <Monitor className="w-4 h-4 text-amber-400" />
              {t(lang, 'pause.hudStyleTitle')}
            </h3>
            <span className="text-xs text-zinc-400 truncate">
              {localizeHudStyle(currentHud, lang)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {HUD_STYLES.map((hud) => {
              const selected = currentHud === hud.id;
              const isManual = hud.id === 'manual';
              return (
                <button
                  key={hud.id}
                  type="button"
                  onClick={() => onSelectHudStyle(hud.id)}
                  className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left transition flex items-center justify-between gap-2 ${
                    isManual ? 'sm:col-span-2' : ''
                  } ${
                    selected
                      ? 'bg-zinc-950 border-amber-500 text-amber-400'
                      : 'bg-zinc-950/70 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                  }`}
                >
                  <span className="text-xs font-bold truncate">{localizeHudStyle(hud.id, lang)}</span>
                  {selected && <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                </button>
              );
            })}
          </div>

          {currentHud === 'manual' && onUpdateManualHud && (
            <ManualHudEditor config={manualConfig} onChange={onUpdateManualHud} language={lang} />
          )}

          {onUpdateHudButtonScales && (
            <HudButtonSizeEditor
              scales={profile.hudButtonScales}
              onChange={onUpdateHudButtonScales}
              language={lang}
            />
          )}
        </section>

        {/* 3. Graphics Quality Selection */}
        <section className="flex flex-col gap-2.5 pt-2 border-t border-zinc-800/80">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-200 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              {t(lang, 'settings.graphicsTitle')}
            </h3>
            <span className="text-xs font-mono text-zinc-400">
              Ultra: {deviceCap.ultraSupported ? t(lang, 'common.on') : t(lang, 'common.locked')}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {GRAPHICS_TIERS.map((tier) => {
              const isUltraDisabled = tier.id === 'ultra' && !deviceCap.ultraSupported;
              const selected = effectiveGraphics === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  disabled={isUltraDisabled}
                  onClick={() => {
                    if (!isUltraDisabled) {
                      onSelectGraphicsQuality(tier.id);
                    }
                  }}
                  className={`min-h-[48px] px-3 py-2.5 rounded-xl border text-left transition flex items-center justify-between gap-1 ${
                    isUltraDisabled
                      ? 'bg-zinc-950/50 border-zinc-800/60 text-zinc-600 cursor-not-allowed opacity-70'
                      : selected
                      ? 'bg-zinc-950 border-amber-500 text-amber-400'
                      : 'bg-zinc-950/70 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                  }`}
                >
                  <span className="text-xs font-bold">{tier.label}</span>
                  {isUltraDisabled ? (
                    <Lock className="w-3 h-3 text-zinc-600 shrink-0" />
                  ) : selected ? (
                    <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </section>

        {/* Footer Primary Actions */}
        <div className="pt-4 border-t border-zinc-800 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={onExitToMenu}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-zinc-950 hover:bg-red-950/80 border border-zinc-800 hover:border-red-700/80 text-zinc-200 hover:text-red-200 text-sm font-semibold transition flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Home className="w-4 h-4" />
            <span>{t(lang, 'pause.exit')}</span>
          </button>

          <button
            type="button"
            onClick={onResume}
            className="min-h-[44px] px-6 py-2.5 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 text-sm font-bold transition flex items-center justify-center gap-2 whitespace-nowrap active:scale-[0.98]"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{t(lang, 'pause.resume')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
