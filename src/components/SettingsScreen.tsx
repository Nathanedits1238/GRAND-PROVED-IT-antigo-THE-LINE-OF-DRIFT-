import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Volume2,
  Compass,
  Smartphone,
  Sparkles,
  Music,
  Cloud,
  Download,
  Upload,
  CheckCircle2,
  Cpu,
  Lock,
  HardDrive,
  Globe,
  Gauge,
  RotateCcw
} from 'lucide-react';
import { GraphicsQuality, PlayerProfile } from '../types/game';
import { audioEngine } from '../audio/audioEngine';
import {
  DIFFICULTY_PRESETS,
  getDifficultyPreset,
  TUTORIAL_AUDIO,
  GYRO_SENS_MIN,
  GYRO_SENS_MAX,
  STEERING_DEADZONE_MIN,
  STEERING_DEADZONE_MAX
} from '../data/gameData';
import { detectDeviceGraphicsCapability } from '../utils/deviceCapabilities';
import { HudStyleSelector } from './HudStyleSelector';
import {
  signInWithGoogleDrive,
  saveGameToGoogleDrive,
  loadGameFromGoogleDrive,
  getDriveAccessToken
} from '../services/googleDriveService';
import { getCurrentWorkspaceUser } from '../services/googleWorkspaceAuth';
import {
  LANGUAGE_OPTIONS,
  normalizeLanguage,
  t,
  localizeDifficulty
} from '../i18n/translations';

interface SettingsScreenProps {
  profile: PlayerProfile;
  onBack: () => void;
  onUpdateProfile: (updates: Partial<PlayerProfile>) => void;
  onExportBackup?: () => void;
  onImportBackup?: (jsonText: string) => boolean;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  profile,
  onBack,
  onUpdateProfile,
  onExportBackup,
  onImportBackup
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [driveUser, setDriveUser] = useState<string | null>(
    () => getCurrentWorkspaceUser()?.email ?? profile.cloudAccountEmail ?? null
  );
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [isDriveSyncing, setIsDriveSyncing] = useState(false);
  const [confirmSaveDriveOpen, setConfirmSaveDriveOpen] = useState(false);

  useEffect(() => {
    void getDriveAccessToken().then((tk) => {
      if (tk) {
        setDriveToken(tk);
        const u = getCurrentWorkspaceUser();
        if (u?.email) setDriveUser(u.email);
      }
    });
  }, []);

  const lang = normalizeLanguage(profile.language);
  const deviceCap = useMemo(() => detectDeviceGraphicsCapability(), []);
  const effectiveQuality: GraphicsQuality =
    profile.graphicsQuality === 'ultra' && !deviceCap.ultraSupported
      ? 'high'
      : profile.graphicsQuality;

  const GRAPHICS_TIERS: { id: GraphicsQuality; label: string }[] = [
    { id: 'low', label: t(lang, 'settings.gfxLow') },
    { id: 'medium', label: t(lang, 'settings.gfxMedium') },
    { id: 'high', label: t(lang, 'settings.gfxHigh') },
    { id: 'ultra', label: t(lang, 'settings.gfxUltra') }
  ];

  const handleVolumeChange = (newVal: number) => {
    onUpdateProfile({ soundVolume: newVal });
    audioEngine.setVolume(newVal);
  };

  const handleMusicVolumeChange = (newVal: number) => {
    onUpdateProfile({ musicVolume: newVal });
    audioEngine.setMusicVolume(newVal);
  };

  const handleConnectDrive = async () => {
    setIsDriveSyncing(true);
    try {
      const res = await signInWithGoogleDrive();
      setDriveUser(res.user.email);
      setDriveToken(res.accessToken);
      onUpdateProfile({ cloudAccountEmail: res.user.email ?? undefined });
      setBackupNotice('Conectado ao Google Workspace com sucesso!');
    } catch (err: any) {
      setBackupNotice('Erro ao conectar com Google: ' + (err?.message || 'Erro'));
    } finally {
      setIsDriveSyncing(false);
      setTimeout(() => setBackupNotice(null), 4000);
    }
  };

  const handleSaveDrive = () => {
    if (!driveToken) {
      setBackupNotice('Conecte-se ao Google primeiro.');
      setTimeout(() => setBackupNotice(null), 3000);
      return;
    }
    setConfirmSaveDriveOpen(true);
  };

  const executeConfirmSaveDrive = async () => {
    if (!driveToken) return;
    setConfirmSaveDriveOpen(false);
    setIsDriveSyncing(true);
    try {
      const ok = await saveGameToGoogleDrive(driveToken, profile);
      setBackupNotice(ok ? 'Progresso salvo com sucesso no Google Drive!' : 'Falha ao salvar no Google Drive.');
    } catch {
      setBackupNotice('Erro ao salvar no Google Drive.');
    } finally {
      setIsDriveSyncing(false);
      setTimeout(() => setBackupNotice(null), 4000);
    }
  };

  const handleLoadDrive = async () => {
    if (!driveToken) {
      setBackupNotice('Conecte-se ao Google Drive primeiro.');
      setTimeout(() => setBackupNotice(null), 3000);
      return;
    }
    setIsDriveSyncing(true);
    try {
      const data = await loadGameFromGoogleDrive(driveToken);
      if (data && onImportBackup) {
        const ok = onImportBackup(JSON.stringify(data));
        setBackupNotice(ok ? 'Progresso restaurado do Google Drive com sucesso!' : 'Dados do Google Drive inválidos.');
      } else {
        setBackupNotice('Nenhum save encontrado no Google Drive.');
      }
    } catch (err) {
      setBackupNotice('Erro ao carregar do Google Drive.');
    } finally {
      setIsDriveSyncing(false);
      setTimeout(() => setBackupNotice(null), 4000);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onImportBackup) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportBackup(String(reader.result || ''));
      setBackupNotice(ok ? 'Progresso restaurado com sucesso.' : 'Arquivo de backup inválido.');
      setTimeout(() => setBackupNotice(null), 3500);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="w-full h-full min-h-screen bg-zinc-950 text-zinc-100 flex flex-col p-4 sm:p-6 overflow-y-auto">
      <header className="max-w-2xl mx-auto w-full flex items-center gap-3 pb-4 border-b border-zinc-800">
        <button
          onClick={onBack}
          className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-amber-500/70 text-zinc-200 hover:text-amber-400 transition"
          aria-label={t(lang, 'common.back')}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-zinc-50">
            {t(lang, 'settings.title')}
          </h1>
          <p className="text-xs text-zinc-400">
            {t(lang, 'settings.subtitle')}
          </p>
        </div>
      </header>

      <div className="max-w-2xl mx-auto w-full my-6 flex flex-col gap-5">
        {/* Language Selector Card */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2 uppercase tracking-wider">
              <Globe className="w-4 h-4 text-amber-400" /> {t(lang, 'settings.languageTitle')}
            </h2>
            <span className="text-xs font-mono text-amber-400">
              {LANGUAGE_OPTIONS.find((o) => o.id === lang)?.nativeLabel}
            </span>
          </div>
          <p className="text-xs text-zinc-400">{t(lang, 'settings.languageDesc')}</p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {LANGUAGE_OPTIONS.map((opt) => {
              const selected = opt.id === lang;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateProfile({ language: opt.id })}
                  className={`py-2.5 px-2 rounded-lg border text-center transition flex flex-col items-center gap-0.5 ${
                    selected
                      ? 'bg-zinc-950 text-amber-400 border-amber-500'
                      : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                  }`}
                >
                  <span className="text-xs font-bold">{opt.nativeLabel}</span>
                  <span className="text-[10px] font-mono text-zinc-500">{opt.code}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Graphics Quality with Device-Gated Ultra */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2 uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-amber-400" /> {t(lang, 'settings.graphicsTitle')}
            </h2>
            <span
              className={`text-[11px] font-semibold font-mono ${
                deviceCap.ultraSupported ? 'text-amber-400' : 'text-zinc-500'
              }`}
            >
              Ultra: {deviceCap.ultraSupported ? t(lang, 'common.on') : t(lang, 'common.locked')}
            </span>
          </div>
          <p className="text-xs text-zinc-400 -mt-1">{t(lang, 'settings.graphicsDesc')}</p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {GRAPHICS_TIERS.map((tier) => {
              const isUltraDisabled = tier.id === 'ultra' && !deviceCap.ultraSupported;
              const isSelected = effectiveQuality === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  disabled={isUltraDisabled}
                  onClick={() => {
                    if (!isUltraDisabled) {
                      onUpdateProfile({ graphicsQuality: tier.id });
                    }
                  }}
                  className={`py-2.5 px-3 rounded-lg border text-left transition flex flex-col gap-0.5 ${
                    isUltraDisabled
                      ? 'bg-zinc-950/60 border-zinc-800/70 text-zinc-600 cursor-not-allowed opacity-70'
                      : isSelected
                      ? 'bg-zinc-950 text-amber-400 border-amber-500'
                      : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold uppercase tracking-wide">{tier.label}</span>
                    {isUltraDisabled && <Lock className="w-3 h-3 text-zinc-600 shrink-0" />}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="bg-zinc-950 border border-zinc-800/90 rounded-lg px-3.5 py-2.5 flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="flex items-center gap-1.5 font-semibold text-zinc-300">
                <Cpu className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                GPU / CPU
              </span>
              <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
                {deviceCap.cpuCores} cores
                {deviceCap.deviceMemoryGb !== null ? ` · ${deviceCap.deviceMemoryGb} GB RAM` : ''}
                {deviceCap.maxTextureSize > 0 ? ` · ${deviceCap.maxTextureSize}px` : ''}
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 leading-snug">{t(lang, 'settings.ultraUnsupported')}</p>
            <p className="text-[10px] font-mono text-zinc-500 truncate">
              GPU: {deviceCap.rendererName}
            </p>
          </div>
        </div>

        {/* Difficulty Selector (Police & NPC Density) */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-zinc-100 uppercase tracking-wider">
              {t(lang, 'settings.difficultyTitle')}
            </h2>
            <span className="text-xs font-mono text-amber-400">
              {localizeDifficulty(getDifficultyPreset(profile.difficulty).id, lang).label}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {DIFFICULTY_PRESETS.map((preset) => {
              const selected = getDifficultyPreset(profile.difficulty).id === preset.id;
              const pText = localizeDifficulty(preset.id, lang);
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onUpdateProfile({ difficulty: preset.id })}
                  className={`py-2.5 px-2.5 rounded-lg border text-center transition whitespace-nowrap truncate text-xs font-bold ${
                    selected
                      ? 'bg-zinc-950 text-amber-400 border-amber-500'
                      : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:border-zinc-600 hover:text-zinc-200'
                  }`}
                >
                  {pText.label}
                </button>
              );
            })}
          </div>

          <div className="bg-zinc-950 border border-zinc-800 rounded-lg px-3.5 py-2.5 flex flex-col gap-1 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-zinc-200 font-semibold">
              <span>{localizeDifficulty(getDifficultyPreset(profile.difficulty).id, lang).policeLabel}</span>
              <span className="text-zinc-600" aria-hidden="true">·</span>
              <span className="text-amber-400">{localizeDifficulty(getDifficultyPreset(profile.difficulty).id, lang).npcLabel}</span>
            </div>
            <p className="text-[11px] text-zinc-400">
              {localizeDifficulty(getDifficultyPreset(profile.difficulty).id, lang).description}
            </p>
          </div>
        </div>

        {/* HUD Layout Style Selector */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <HudStyleSelector
            selectedHud={profile.hudStyle ?? 'tactical'}
            onSelect={(hudStyle) => onUpdateProfile({ hudStyle })}
            manualHud={profile.manualHud}
            onChangeManualHud={(manualHud) => onUpdateProfile({ hudStyle: 'manual', manualHud })}
            hudButtonScales={profile.hudButtonScales}
            onChangeHudButtonScales={(hudButtonScales) => onUpdateProfile({ hudButtonScales })}
            language={lang}
            compact
          />
        </div>

        {/* Audio Volume Card */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Volume2 className="w-4 h-4 text-amber-400" />
              <h2 className="text-sm font-bold text-zinc-100 uppercase tracking-wider">
                {t(lang, 'settings.sfxVolume')}
              </h2>
            </div>
            <span className="text-xs font-mono font-bold text-amber-400 tabular-nums">
              {Math.round(profile.soundVolume * 100)}%
            </span>
          </div>

          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={profile.soundVolume}
            onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
            className="w-full accent-[#b3893b] cursor-pointer h-1.5 bg-zinc-800 rounded-lg appearance-none"
          />

          <div className="flex items-center justify-between pt-3 border-t border-zinc-800">
            <div className="flex items-center gap-2.5">
              <Music className="w-4 h-4 text-zinc-300" />
              <h2 className="text-sm font-bold text-zinc-100 uppercase tracking-wider">
                {t(lang, 'settings.musicVolume')}
              </h2>
            </div>
            <span className="text-xs font-mono font-bold text-zinc-200 tabular-nums">
              {Math.round((profile.musicVolume ?? 0.5) * 100)}%
            </span>
          </div>

          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={profile.musicVolume ?? 0.5}
            onChange={(e) => handleMusicVolumeChange(parseFloat(e.target.value))}
            className="w-full accent-[#b3893b] cursor-pointer h-1.5 bg-zinc-800 rounded-lg appearance-none"
          />
        </div>

        {/* Control Scheme Selector & Gyroscope */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
            <div>
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#b3893b]" />
                <h2 className="text-sm font-bold text-zinc-100 uppercase tracking-wider">
                  {t(lang, 'settings.controlsGyro')}
                </h2>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                {t(lang, 'settings.gyroSens')}
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                onUpdateProfile({
                  controlsMode: profile.controlsMode === 'gyro' ? 'touch' : 'gyro'
                })
              }
              aria-label={t(lang, 'settings.controlsGyro')}
              className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
                profile.controlsMode === 'gyro' ? 'bg-[#b3893b]' : 'bg-zinc-800 border border-zinc-700'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-zinc-50 transform transition-transform ${
                  profile.controlsMode === 'gyro' ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Gyroscope Sensitivity Slider */}
          {(() => {
            const gyroSens = profile.gyroSensitivity ?? 1.0;
            const deadzone = profile.steeringDeadzone ?? 0.1;
            const deadzonePct = Math.round(deadzone * 100);
            const gyroChanged = Math.abs(gyroSens - 1.0) > 0.01;
            const deadzoneChanged = Math.abs(deadzone - 0.1) > 0.005;

            return (
              <div className="flex flex-col gap-4 pb-3 border-b border-zinc-800">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-xs font-bold uppercase tracking-wider text-zinc-200 flex items-center gap-2">
                        <Compass className="w-3.5 h-3.5 text-[#b3893b] shrink-0" />
                        {t(lang, 'settings.gyroSens')}
                      </span>
                      <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                        {t(lang, 'settings.gyroSensDesc')}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs font-mono font-bold text-[#d4a954] tabular-nums">
                        {gyroSens.toFixed(2)}x ({Math.round(gyroSens * 100)}%)
                      </span>
                      {gyroChanged && (
                        <button
                          type="button"
                          onClick={() => onUpdateProfile({ gyroSensitivity: 1.0 })}
                          className="p-1 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-zinc-100 transition"
                          title={t(lang, 'settings.resetDefault')}
                          aria-label={t(lang, 'settings.resetDefault')}
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  <input
                    type="range"
                    min={GYRO_SENS_MIN}
                    max={GYRO_SENS_MAX}
                    step="0.05"
                    value={gyroSens}
                    onChange={(e) => onUpdateProfile({ gyroSensitivity: parseFloat(e.target.value) })}
                    aria-label={t(lang, 'settings.gyroSens')}
                    className="w-full accent-[#b3893b] cursor-pointer h-1.5 bg-zinc-800 rounded-lg appearance-none"
                  />

                  <div className="flex justify-between text-[10px] font-mono text-zinc-500 tabular-nums">
                    <span>{Math.round(GYRO_SENS_MIN * 100)}%</span>
                    <span>100% ({t(lang, 'settings.resetDefault')})</span>
                    <span>{Math.round(GYRO_SENS_MAX * 100)}%</span>
                  </div>
                </div>

                {/* Steering Wheel Deadzone Slider */}
                <div className="flex flex-col gap-2 pt-3 border-t border-zinc-800/80">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-xs font-bold uppercase tracking-wider text-zinc-200 flex items-center gap-2">
                        <Gauge className="w-3.5 h-3.5 text-[#b3893b] shrink-0" />
                        {t(lang, 'settings.steeringDeadzone')}
                      </span>
                      <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                        {t(lang, 'settings.steeringDeadzoneDesc')}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs font-mono font-bold text-[#d4a954] tabular-nums">
                        {deadzonePct}%
                      </span>
                      {deadzoneChanged && (
                        <button
                          type="button"
                          onClick={() => onUpdateProfile({ steeringDeadzone: 0.1 })}
                          className="p-1 rounded bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-zinc-100 transition"
                          title={t(lang, 'settings.resetDefault')}
                          aria-label={t(lang, 'settings.resetDefault')}
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  <input
                    type="range"
                    min={STEERING_DEADZONE_MIN}
                    max={STEERING_DEADZONE_MAX}
                    step="0.01"
                    value={deadzone}
                    onChange={(e) => onUpdateProfile({ steeringDeadzone: parseFloat(e.target.value) })}
                    aria-label={t(lang, 'settings.steeringDeadzone')}
                    className="w-full accent-[#b3893b] cursor-pointer h-1.5 bg-zinc-800 rounded-lg appearance-none"
                  />

                  {/* Visual Center Deadzone Strip */}
                  <div className="relative h-2 w-full rounded bg-zinc-950 border border-zinc-800 overflow-hidden flex items-center justify-center">
                    <div
                      className="h-full bg-[#b3893b]/55 border-x border-[#d4a954] transition-all duration-100"
                      style={{ width: `${Math.max(2, Math.round((deadzone / STEERING_DEADZONE_MAX) * 55))}%` }}
                    />
                  </div>

                  <div className="flex justify-between text-[10px] font-mono text-zinc-500 tabular-nums">
                    <span>0%</span>
                    <span>10% ({t(lang, 'settings.resetDefault')})</span>
                    <span>{Math.round(STEERING_DEADZONE_MAX * 100)}%</span>
                  </div>
                </div>
              </div>
            );
          })()}

          <div className="flex flex-col gap-2.5">
            <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2 uppercase tracking-wider">
              <Smartphone className="w-4 h-4 text-amber-400" /> {t(lang, 'settings.controlsTitle')}
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
              {(['keyboard', 'mouse', 'touch', 'joystick', 'gamepad', 'gyro'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => onUpdateProfile({ controlsMode: mode })}
                  className={`py-2.5 px-2 rounded-lg text-xs font-bold border transition text-center ${
                    profile.controlsMode === mode
                      ? 'bg-zinc-950 text-amber-400 border-amber-500 shadow-sm shadow-amber-500/20'
                      : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:border-zinc-600'
                  }`}
                >
                  {mode === 'keyboard'
                    ? t(lang, 'settings.controlsKeyboard')
                    : mode === 'mouse'
                    ? t(lang, 'settings.controlsMouse')
                    : mode === 'touch'
                    ? t(lang, 'settings.controlsTouch')
                    : mode === 'joystick'
                    ? t(lang, 'settings.controlsJoystick')
                    : mode === 'gamepad'
                    ? t(lang, 'settings.controlsGamepad')
                    : t(lang, 'settings.controlsGyro')}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Google Drive Cloud Save & Backup Card */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-zinc-100 flex items-center gap-2 uppercase tracking-wider">
                <HardDrive className="w-4 h-4 text-amber-400" /> Sincronização Google Drive
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Faça login com sua conta Google para salvar e restaurar seu progresso na nuvem.
              </p>
            </div>
            <button
              type="button"
              onClick={() => audioEngine.playVoiceLine(TUTORIAL_AUDIO.cloudSaveTip)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 hover:border-amber-500/60 text-amber-400 text-xs font-bold shrink-0 transition"
              title="Ouvir dica do Alan"
            >
              <Volume2 className="w-3.5 h-3.5" /> Dica do Alan
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-2">
            <button
              type="button"
              disabled={isDriveSyncing}
              onClick={handleConnectDrive}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-zinc-200 text-zinc-900 font-bold text-xs shadow transition disabled:opacity-60"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              <span>{driveUser ? `Conectado como ${driveUser}` : 'Entrar com Google Drive'}</span>
            </button>
          </div>

          {driveUser && (
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={isDriveSyncing}
                onClick={handleSaveDrive}
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 font-bold text-xs transition disabled:opacity-60"
              >
                <Cloud className="w-4 h-4" />
                <span>Salvar na Nuvem</span>
              </button>
              <button
                type="button"
                disabled={isDriveSyncing}
                onClick={handleLoadDrive}
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-100 transition disabled:opacity-60"
              >
                <HardDrive className="w-4 h-4 text-amber-400" />
                <span>Restaurar da Nuvem</span>
              </button>
            </div>
          )}

          <div className="border-t border-zinc-800 pt-3 flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                onExportBackup?.();
                setBackupNotice(t(lang, 'settings.exportSave'));
                setTimeout(() => setBackupNotice(null), 3500);
              }}
              className="flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-300 transition"
            >
              <Download className="w-3.5 h-3.5 text-amber-400" />
              <span>{t(lang, 'settings.exportSave')}</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-300 transition"
            >
              <Upload className="w-3.5 h-3.5 text-amber-400" />
              <span>{t(lang, 'settings.importSave')}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {backupNotice && (
            <div className="text-xs font-medium text-amber-300 bg-zinc-950 border border-amber-500/40 px-3 py-2 rounded-lg">
              {backupNotice}
            </div>
          )}
        </div>
      </div>

      {confirmSaveDriveOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-zinc-900 border border-zinc-700 rounded-xl p-5 flex flex-col gap-4 shadow-2xl">
            <h3 className="text-sm font-bold text-zinc-100">Confirmar salvamento no Google Drive</h3>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Deseja salvar e substituir o arquivo <span className="font-mono text-amber-400">the_jounnte_game_save.json</span> na sua conta Google Drive ({driveUser})?
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setConfirmSaveDriveOpen(false)}
                className="px-4 py-2 rounded-lg bg-zinc-800 text-xs font-semibold text-zinc-200"
              >
                {t(lang, 'common.cancel')}
              </button>
              <button
                type="button"
                onClick={executeConfirmSaveDrive}
                className="px-4 py-2 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-xs font-bold text-zinc-950"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
