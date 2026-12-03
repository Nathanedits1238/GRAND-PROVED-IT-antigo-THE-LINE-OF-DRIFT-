import React, { useState } from 'react';
import {
  Play,
  BookOpen,
  Compass,
  Wrench,
  Users,
  Flame,
  Trophy,
  Award,
  Settings,
  ShieldAlert,
  Map as MapIcon,
  Trees,
  Sun,
  Building2,
  X,
  Maximize2,
  Car,
  Zap,
  Bike,
  Wind,
  Footprints,
  GraduationCap,
  Smartphone,
  CheckCircle2,
  Music
} from 'lucide-react';
import { PlayerProfile, Vehicle, MapId, LocomotionMode, DifficultyLevel } from '../types/game';
import {
  GAME_MAPS,
  LOCOMOTION_MODES,
  THEME_MUSIC_URL,
  DIFFICULTY_PRESETS,
  getDifficultyPreset
} from '../data/gameData';
import { audioEngine } from '../audio/audioEngine';

interface TitleScreenProps {
  onNavigate: (route: string) => void;
  profile: PlayerProfile;
  selectedCar: Vehicle;
  onSelectMap: (mapId: MapId) => void;
  onSelectLocomotion: (mode: LocomotionMode) => void;
  onSelectDifficulty: (difficulty: DifficultyLevel) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onNavigate,
  profile,
  selectedCar,
  onSelectMap,
  onSelectLocomotion,
  onSelectDifficulty
}) => {
  const [showFullMapModal, setShowFullMapModal] = useState(false);
  const [menuMusicPlaying, setMenuMusicPlaying] = useState(false);
  const activeDifficulty = getDifficultyPreset(profile.difficulty);

  const activeMap = GAME_MAPS.find((m) => m.id === profile.selectedTrackId) || GAME_MAPS[0];
  const activeLocomotion =
    LOCOMOTION_MODES.find((m) => m.id === (profile.selectedLocomotion ?? 'car')) || LOCOMOTION_MODES[0];

  const getMapIcon = (biome: 'city' | 'forest' | 'desert', isSelected: boolean) => {
    const cls = `w-4 h-4 ${isSelected ? 'text-amber-400' : 'text-zinc-400'}`;
    if (biome === 'forest') return <Trees className={cls} />;
    if (biome === 'desert') return <Sun className={cls} />;
    return <Building2 className={cls} />;
  };

  const getLocomotionIcon = (mode: LocomotionMode) => {
    if (mode === 'car') return <Car className="w-3.5 h-3.5" />;
    if (mode === 'motorcycle') return <Zap className="w-3.5 h-3.5" />;
    if (mode === 'bicycle') return <Bike className="w-3.5 h-3.5" />;
    if (mode === 'skateboard') return <Wind className="w-3.5 h-3.5" />;
    return <Footprints className="w-3.5 h-3.5" />;
  };

  return (
    <div className="relative w-full h-full min-h-screen bg-zinc-950 text-zinc-100 flex flex-col justify-between p-4 sm:p-6 overflow-y-auto">
      {/* Subtle Desaturated Cover Backdrop */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <img
          src="/assets/aistudio/1795732412848_f9cc8f19.jpg"
          alt=""
          className="w-full h-full object-cover opacity-20 grayscale-[40%]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/80 via-zinc-950/90 to-zinc-950" />
      </div>

      {/* Top Header Bar */}
      <header className="relative z-10 flex items-center justify-between w-full max-w-5xl mx-auto pt-1 pb-3 border-b border-zinc-800/80 gap-3">
        <div className="flex items-center gap-3">
          <img
            src="/assets/aistudio/1795732487333_55b4f9ac.jpg"
            alt="Logo Grand Proved It GPI"
            className="w-11 h-11 rounded-lg border border-zinc-700 object-cover bg-zinc-100"
          />
          <div>
            <span className="text-[10px] tracking-[0.2em] font-bold text-amber-400 uppercase block">
              Grand Proved It · GPI
            </span>
            <h2 className="text-sm font-semibold text-zinc-100">
              {activeMap.name} · {activeMap.subtitle}
            </h2>
          </div>
        </div>

        {/* Player Profile Quick Info */}
        <div className="flex items-center gap-3 sm:gap-4 bg-zinc-900 border border-zinc-800 px-3.5 py-2 rounded-lg">
          <div className="flex flex-col text-right">
            <span className="text-xs font-bold text-zinc-100">{profile.name}</span>
            <span className="text-[10px] font-mono text-amber-400 font-semibold tabular-nums">
              REP LVL {profile.repLevel}
            </span>
          </div>
          <div className="h-7 w-px bg-zinc-800" />
          <div className="flex flex-col">
            <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">Saldo</span>
            <span className="text-xs font-mono font-bold text-zinc-100 tabular-nums">
              ${profile.cash.toLocaleString()}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Layout */}
      <div className="relative z-10 w-full max-w-5xl mx-auto my-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Hero Card + Locomotion + Navigation */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          {/* Cover Poster + Title */}
          <div className="flex items-center gap-4 bg-zinc-900/95 border border-zinc-800 rounded-xl p-3.5">
            <img
              src="/assets/aistudio/1795732406388_015ad713.jpg"
              alt="Capa Grand Proved It"
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-lg object-cover border border-zinc-700 shrink-0"
            />
            <div className="flex flex-col">
              <span className="text-[10px] font-bold tracking-[0.2em] text-amber-400 uppercase">
                Grand Proved It · GPI
              </span>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-wide text-zinc-50 leading-none mt-1 uppercase">
                The Line of <span className="text-amber-400">Drift</span>
              </h1>
              <p className="text-xs text-zinc-400 mt-1.5 leading-snug">
                Fuga tática e drift em alta velocidade pelos 3 territórios expandidos: The Jounnte, The Chamed e The Laymed.
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-zinc-300 font-mono tabular-nums">
                <span className="text-amber-400">{selectedCar.name}</span>
                <span className="text-zinc-600">·</span>
                <span className="text-zinc-200">{selectedCar.topSpeed} KM/H</span>
              </div>
            </div>
          </div>

          {/* Locomotion Mode Picker */}
          <div className="bg-zinc-900/95 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-zinc-400 uppercase tracking-wider">Locomoção</span>
              <span className="text-amber-400 font-mono tabular-nums">
                {activeLocomotion.label} · {activeLocomotion.topSpeedText}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {LOCOMOTION_MODES.map((opt) => {
                const isActive = opt.id === activeLocomotion.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectLocomotion(opt.id)}
                    className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-lg border text-[11px] font-bold transition ${
                      isActive
                        ? 'bg-zinc-950 border-amber-500 text-amber-400'
                        : 'bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                    }`}
                  >
                    {getLocomotionIcon(opt.id)}
                    <span>{opt.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Difficulty Selector (Police AI & NPC Density) */}
          <div className="bg-zinc-900/95 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
              <span className="text-zinc-400 uppercase tracking-wider">Dificuldade (Modo Infinito)</span>
              <span className="text-amber-400 font-mono truncate">
                {activeDifficulty.policeLabel} · {activeDifficulty.npcLabel}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {DIFFICULTY_PRESETS.map((preset) => {
                const isActive = preset.id === activeDifficulty.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectDifficulty(preset.id)}
                    className={`py-2 px-1.5 rounded-lg border text-[11px] font-bold whitespace-nowrap transition ${
                      isActive
                        ? 'bg-zinc-950 border-amber-500 text-amber-400'
                        : 'bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-zinc-500 leading-snug">{activeDifficulty.description}</p>
          </div>

          {/* Primary Menu Buttons */}
          <main className="flex flex-col gap-2.5">
            <button
              onClick={() => onNavigate('gameplay')}
              className="group flex items-center justify-between w-full h-14 px-5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-base transition active:scale-[0.99]"
            >
              <div className="flex items-center gap-3.5">
                <Play className="w-5 h-5 fill-zinc-950" />
                <div className="text-left">
                  <span className="block leading-tight uppercase tracking-wide font-display text-xl">
                    Jogar Agora
                  </span>
                  <span className="block text-[10px] font-bold text-zinc-900/85 uppercase tracking-wider">
                    {activeMap.name} · {activeLocomotion.label}
                  </span>
                </div>
              </div>
              <ShieldAlert className="w-5 h-5 text-zinc-950/80 group-hover:translate-x-0.5 transition-transform" />
            </button>

            {/* Tutorial Mode Button */}
            <button
              onClick={() => onNavigate('tutorial')}
              className="flex items-center justify-between w-full h-12 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 hover:border-amber-500/70 text-zinc-100 font-semibold text-xs transition active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <GraduationCap className="w-4 h-4 text-amber-400 shrink-0" />
                <div className="text-left">
                  <span className="block text-xs font-bold text-zinc-100">Modo Tutorial (Com Alan)</span>
                  <span className="block text-[10px] text-zinc-400 font-medium">
                    Celular GPI: Comunicação, Compra Online e GPS
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {profile.tutorialCompleted && (
                  <CheckCircle2 className="w-4 h-4 text-amber-400" />
                )}
                <Smartphone className="w-4 h-4 text-zinc-300" />
              </div>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                onClick={() => onNavigate('story')}
                className="flex items-center gap-3 w-full h-11 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-600 text-zinc-200 font-semibold text-xs transition"
              >
                <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
                <span>História (Luca & Miguel)</span>
              </button>

              <button
                onClick={() => onNavigate('career')}
                className="flex items-center gap-3 w-full h-11 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-600 text-zinc-200 font-semibold text-xs transition"
              >
                <Compass className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Carreira & Open World</span>
              </button>

              <button
                onClick={() => onNavigate('garage')}
                className="flex items-center gap-3 w-full h-11 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-600 text-zinc-200 font-semibold text-xs transition"
              >
                <Wrench className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Garagem & Custom</span>
              </button>

              <button
                onClick={() => onNavigate('multiplayer')}
                className="flex items-center gap-3 w-full h-11 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-600 text-zinc-200 font-semibold text-xs transition"
              >
                <Users className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Multiplayer (4 Dígitos)</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => onNavigate('challenges')}
                className="flex items-center justify-center gap-2 h-10 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-600 text-zinc-200 font-semibold text-xs transition"
              >
                <Flame className="w-4 h-4 text-amber-400" />
                <span>Desafios</span>
              </button>
              <button
                onClick={() => onNavigate('leaderboard')}
                className="flex items-center justify-center gap-2 h-10 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-600 text-zinc-200 font-semibold text-xs transition"
              >
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>Ranking</span>
              </button>
            </div>
          </main>
        </div>

        {/* Right Column: Official 3-Map Selector & Atlas Diagram */}
        <section className="lg:col-span-6 bg-zinc-900/95 border border-zinc-800 rounded-xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-zinc-800">
            <div className="flex items-center gap-2">
              <MapIcon className="w-4 h-4 text-amber-400" />
              <h3 className="font-display text-base font-bold uppercase tracking-wider text-zinc-100">
                Territórios de Grand Proved It
              </h3>
            </div>
            <button
              onClick={() => setShowFullMapModal(true)}
              className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-400 hover:text-amber-300 bg-zinc-950 border border-zinc-800 hover:border-zinc-600 px-2.5 py-1 rounded-md transition"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Mapa Completo</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
            <button
              type="button"
              onClick={() => setShowFullMapModal(true)}
              className="sm:col-span-5 relative group rounded-lg overflow-hidden border border-zinc-700 bg-zinc-200 min-h-[190px]"
              title="Ampliar Mapa Oficial dos 3 Territórios"
            >
              <img
                src="/assets/aistudio/1795733062242_b5391972.jpg"
                alt="Mapa Oficial: The Jounnte, The Chamed e The Laymed"
                className="w-full h-full object-contain bg-[#ebeae6] p-1 group-hover:scale-[1.02] transition-transform"
              />
              <span className="absolute bottom-2 right-2 bg-zinc-950/90 text-amber-400 text-[10px] font-bold px-2 py-0.5 rounded border border-zinc-700">
                Ampliar
              </span>
            </button>

            <div className="sm:col-span-7 flex flex-col gap-2">
              {GAME_MAPS.map((map) => {
                const isSelected = map.id === activeMap.id;
                return (
                  <button
                    key={map.id}
                    type="button"
                    onClick={() => onSelectMap(map.id)}
                    className={`text-left p-3 rounded-lg border transition-all ${
                      isSelected
                        ? 'bg-zinc-950 border-amber-500'
                        : 'bg-zinc-950/60 border-zinc-800 hover:border-zinc-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {getMapIcon(map.biome, isSelected)}
                        <span className="text-xs font-bold text-zinc-100">{map.name}</span>
                      </div>
                      <span
                        className={`text-[10px] font-mono font-bold uppercase ${
                          isSelected ? 'text-amber-400' : 'text-zinc-500'
                        }`}
                      >
                        {isSelected ? 'ATIVO' : 'Selecionar'}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1 line-clamp-1">{map.subtitle}</p>
                    <p className="text-[10px] text-zinc-500 mt-1.5 leading-snug">
                      {map.districts.join(' · ')}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Footer Utility Actions */}
      <footer className="relative z-10 flex items-center justify-center gap-6 sm:gap-8 pt-3 pb-1 border-t border-zinc-800/70 max-w-5xl w-full mx-auto">
        <button
          onClick={() => onNavigate('achievements')}
          className="flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-zinc-100 transition"
        >
          <Award className="w-4 h-4 text-amber-400" />
          <span>Conquistas</span>
        </button>
        <button
          type="button"
          onClick={() => {
            const next = !menuMusicPlaying;
            setMenuMusicPlaying(next);
            audioEngine.setMusicVolume(profile.musicVolume ?? 0.5);
            audioEngine.setMusicEnabled(next, THEME_MUSIC_URL);
          }}
          className={`flex items-center gap-1.5 text-xs font-semibold transition ${
            menuMusicPlaying ? 'text-amber-400' : 'text-zinc-400 hover:text-zinc-100'
          }`}
        >
          <Music className="w-4 h-4 text-amber-400" />
          <span>{menuMusicPlaying ? 'Pausar Tema' : 'Tocar Tema'}</span>
        </button>
        <button
          onClick={() => onNavigate('settings')}
          className="flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-zinc-100 transition"
        >
          <Settings className="w-4 h-4 text-amber-400" />
          <span>Configurações</span>
        </button>
      </footer>

      {/* Full Map Diagram Modal */}
      {showFullMapModal && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setShowFullMapModal(false)}
        >
          <div
            className="relative max-w-3xl w-full bg-zinc-900 border border-zinc-700 rounded-xl p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800 mb-3">
              <div>
                <h3 className="text-sm font-bold text-zinc-100 uppercase tracking-wider">
                  Grand Proved It — Atlas Completo dos 3 Territórios
                </h3>
                <p className="text-xs text-zinc-400">
                  The Jounnte (Cidade) · The Chamed (Floresta) · The Laymed (Deserto)
                </p>
              </div>
              <button
                onClick={() => setShowFullMapModal(false)}
                className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src="/assets/aistudio/1795733062242_b5391972.jpg"
              alt="Mapa Completo Grand Proved It"
              className="w-full max-h-[75vh] object-contain rounded-lg bg-[#ebeae6]"
            />
          </div>
        </div>
      )}
    </div>
  );
};
