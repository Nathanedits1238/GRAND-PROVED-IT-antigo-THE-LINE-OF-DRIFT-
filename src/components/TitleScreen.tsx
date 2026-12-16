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
  GraduationCap,
  Smartphone,
  CheckCircle2,
  Music,
  Calendar,
  MessageSquare,
  UserRound
} from 'lucide-react';
import {
  PlayerProfile,
  Vehicle,
  MapId,
  DifficultyLevel,
  GameLanguage,
  DailyMission,
  FreeRoamCharacterId
} from '../types/game';
import { DailyCheckInClaimResult, getDailyCheckInStatus } from '../utils/dailyCheckIn';
import { DailyCheckInModal } from './DailyCheckInModal';
import { DailyMissionsPanel } from './DailyMissionsPanel';
import { CharacterPreviewSvg } from './CharacterPreviewSvg';
import {
  GAME_MAPS,
  THEME_MUSIC_URL,
  DIFFICULTY_PRESETS,
  STORY_CAST,
  getDifficultyPreset
} from '../data/gameData';
import { audioEngine } from '../audio/audioEngine';
import {
  LANGUAGE_OPTIONS,
  normalizeLanguage,
  t,
  localizeMapInfo,
  localizeDifficulty
} from '../i18n/translations';

interface TitleScreenProps {
  onNavigate: (route: string) => void;
  profile: PlayerProfile;
  selectedCar: Vehicle;
  onSelectMap: (mapId: MapId) => void;
  onSelectDifficulty: (difficulty: DifficultyLevel) => void;
  onSelectLanguage?: (language: GameLanguage) => void;
  onSelectFreeRoamCharacter?: (characterId: FreeRoamCharacterId) => void;
  onClaimDailyCheckIn?: () => DailyCheckInClaimResult;
  onStartDailyMission?: (mission: DailyMission) => void;
  onClaimDailyMission?: (missionId: string) => {
    claimed: boolean;
    cashAwarded: number;
    repAwarded: number;
  };
  onClaimDailyMissionBonus?: () => {
    claimed: boolean;
    cashAwarded: number;
    repAwarded: number;
  };
  onRerollDailyMission?: (missionId: string) => boolean;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onNavigate,
  profile,
  selectedCar,
  onSelectMap,
  onSelectDifficulty,
  onSelectLanguage,
  onSelectFreeRoamCharacter,
  onClaimDailyCheckIn,
  onStartDailyMission,
  onClaimDailyMission,
  onClaimDailyMissionBonus,
  onRerollDailyMission
}) => {
  const [showFullMapModal, setShowFullMapModal] = useState(false);
  const [showDailyCheckInModal, setShowDailyCheckInModal] = useState(false);
  const [showTrainingModal, setShowTrainingModal] = useState(false);
  const [menuMusicPlaying, setMenuMusicPlaying] = useState(false);
  const lang = normalizeLanguage(profile.language);
  const checkInStatus = getDailyCheckInStatus(profile.dailyCheckIn);
  const activeDifficulty = getDifficultyPreset(profile.difficulty);
  const activeDiffText = localizeDifficulty(activeDifficulty.id, lang);

  const freeRoamCharacters = STORY_CAST.filter(
    (c): c is typeof c & { id: FreeRoamCharacterId } =>
      c.id === 'miguel' || c.id === 'luca' || c.id === 'alan'
  );
  const activeFreeRoamChar =
    freeRoamCharacters.find((c) => c.id === (profile.freeRoamCharacterId ?? 'miguel')) ??
    freeRoamCharacters[0];

  const activeMap = GAME_MAPS.find((m) => m.id === profile.selectedTrackId) || GAME_MAPS[0];
  const activeMapText = localizeMapInfo(activeMap.id, lang);

  const getMapIcon = (biome: 'city' | 'forest' | 'desert', isSelected: boolean) => {
    const cls = `w-4 h-4 ${isSelected ? 'text-[#b3893b]' : 'text-zinc-500'}`;
    if (biome === 'forest') return <Trees className={cls} />;
    if (biome === 'desert') return <Sun className={cls} />;
    return <Building2 className={cls} />;
  };

  return (
    <div className="relative w-full h-full min-h-screen bg-zinc-950 text-zinc-100 flex flex-col justify-between p-4 sm:p-6 overflow-y-auto">
      {/* Subtle Desaturated Cover Backdrop */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <img
          src="/assets/aistudio/1795732412848_f9cc8f19.jpg"
          alt=""
          className="w-full h-full object-cover opacity-15 grayscale-[70%]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/80 via-zinc-950/90 to-zinc-950" />
      </div>

      {/* Top Header Bar */}
      <header className="relative z-10 flex flex-wrap items-center justify-between w-full max-w-5xl mx-auto pt-1 pb-3 border-b border-zinc-800/80 gap-3">
        <div className="flex items-center gap-3">
          <img
            src="/assets/aistudio/1795732487333_55b4f9ac.jpg"
            alt="Logo Grand Proved It GPI"
            className="w-11 h-11 rounded-lg border border-zinc-700 object-cover bg-zinc-100"
          />
          <div>
            <span className="text-[10px] tracking-[0.2em] font-bold text-[#b3893b] uppercase block">
              Grand Proved It · GPI
            </span>
            <h2 className="text-sm font-semibold text-zinc-100">
              {activeMapText.name} · {activeMapText.subtitle}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Compact Language Switcher */}
          {onSelectLanguage && (
            <div
              className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 p-1 rounded-lg"
              aria-label={t(lang, 'common.language')}
            >
              {LANGUAGE_OPTIONS.map((opt) => {
                const isLang = opt.id === lang;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectLanguage(opt.id)}
                    title={opt.nativeLabel}
                    className={`px-2 py-1 rounded text-[11px] font-mono font-bold transition whitespace-nowrap ${
                      isLang
                        ? 'bg-stone-200 text-zinc-950'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
                    }`}
                  >
                    {opt.code}
                  </button>
                );
              })}
            </div>
          )}

          {/* Player Profile Quick Info */}
          <div className="flex items-center gap-3 sm:gap-4 bg-zinc-900 border border-zinc-800 px-3.5 py-2 rounded-lg">
            <div className="flex flex-col text-right">
              <span className="text-xs font-bold text-zinc-100">{profile.name}</span>
              <span className="text-[10px] font-mono text-[#b3893b] font-semibold tabular-nums">
                {t(lang, 'common.rep')} LVL {profile.repLevel} · {profile.repPoints.toLocaleString()} PTS
              </span>
            </div>
            <div className="h-7 w-px bg-zinc-800" />
            <div className="flex flex-col">
              <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">
                {t(lang, 'common.cash')}
              </span>
              <span className="text-xs font-mono font-bold text-zinc-100 tabular-nums">
                ${profile.cash.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Layout */}
      <div className="relative z-10 w-full max-w-5xl mx-auto my-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Hero Card + Navigation */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          {/* Cover Poster + Title */}
          <div className="flex items-center gap-4 bg-zinc-900/95 border border-zinc-800 rounded-xl p-3.5">
            <img
              src="/assets/aistudio/1795732406388_015ad713.jpg"
              alt="Capa Grand Proved It"
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-lg object-cover border border-zinc-700 shrink-0 grayscale-[55%] contrast-110"
            />
            <div className="flex flex-col">
              <span className="text-[10px] font-bold tracking-[0.2em] text-[#b3893b] uppercase">
                Grand Proved It · GPI
              </span>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-wide text-zinc-50 leading-none mt-1 uppercase">
                The Line of <span className="text-[#b3893b]">Drift</span>
              </h1>
              <p className="text-xs text-zinc-400 mt-1.5 leading-snug">
                {t(lang, 'title.subtitle')}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-zinc-300 font-mono tabular-nums">
                <span className="text-stone-200">{selectedCar.name}</span>
                <span className="text-zinc-600">·</span>
                <span className="text-zinc-400">{selectedCar.topSpeed} KM/H</span>
              </div>
            </div>
          </div>

          {/* Difficulty Selector (Police AI & NPC Density) */}
          <div className="bg-zinc-900/95 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
              <span className="text-zinc-400 uppercase tracking-wider">{t(lang, 'title.difficultyLabel')}</span>
              <span className="text-stone-300 font-mono truncate">
                {activeDiffText.policeLabel} · {activeDiffText.npcLabel}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {DIFFICULTY_PRESETS.map((preset) => {
                const isActive = preset.id === activeDifficulty.id;
                const pText = localizeDifficulty(preset.id, lang);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectDifficulty(preset.id)}
                    className={`py-2 px-1.5 rounded-lg border text-[11px] font-bold whitespace-nowrap truncate transition ${
                      isActive
                        ? 'bg-zinc-950 border-stone-300 text-stone-100'
                        : 'bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                    }`}
                  >
                    {pText.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-zinc-500 leading-snug">{activeDiffText.description}</p>
          </div>

          {/* Free Roam Character Selector (Miguel, Luca, Alan) */}
          <div className="bg-zinc-900/95 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
              <span className="text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                <UserRound className="w-3.5 h-3.5 text-[#b3893b]" />
                {t(lang, 'title.freeRoamChar')}
              </span>
              <span className="text-amber-400 font-mono truncate">
                {activeFreeRoamChar.name} · {activeFreeRoamChar.heightLabel}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {freeRoamCharacters.map((member) => {
                const isSelected = member.id === activeFreeRoamChar.id;
                const firstName = member.name.split(' ')[0];
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => onSelectFreeRoamCharacter?.(member.id)}
                    className={`flex items-center gap-2 p-2 rounded-lg border text-left transition ${
                      isSelected
                        ? 'bg-zinc-950 border-[#b3893b] text-zinc-100'
                        : 'bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                    }`}
                  >
                    <CharacterPreviewSvg
                      character={member.appearance}
                      className="w-9 h-12 rounded border border-zinc-800 shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="block text-xs font-bold truncate">{firstName}</span>
                      <span className="block text-[10px] font-mono text-zinc-500 truncate">
                        {member.heightLabel}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Menu Buttons */}
          <main className="flex flex-col gap-2.5">
            <button
              onClick={() => onNavigate('gameplay')}
              className="group flex items-center justify-between w-full h-14 px-5 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 font-bold text-base transition active:scale-[0.99]"
            >
              <div className="flex items-center gap-3.5">
                <Play className="w-5 h-5 fill-zinc-950" />
                <div className="text-left">
                  <span className="block leading-tight uppercase tracking-wide font-display text-xl">
                    {t(lang, 'title.playNow')}
                  </span>
                  <span className="block text-[10px] font-bold text-zinc-950/80 uppercase tracking-wider">
                    Mansão L&M · {activeFreeRoamChar.name}
                  </span>
                </div>
              </div>
              <ShieldAlert className="w-5 h-5 text-zinc-950/80 group-hover:translate-x-0.5 transition-transform" />
            </button>

            {/* Training & Daily Check-In Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShowTrainingModal(true)}
                className="flex items-center justify-between w-full h-12 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-600 text-zinc-100 font-semibold text-xs transition active:scale-[0.99]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <GraduationCap className="w-4 h-4 text-[#b3893b] shrink-0" />
                  <div className="text-left min-w-0">
                    <span className="block text-xs font-bold text-zinc-100 truncate">
                      {t(lang, 'title.tutorial')}
                    </span>
                    <span className="block text-[10px] text-zinc-400 font-medium truncate">
                      {t(lang, 'title.trainingSub')}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {profile.tutorialCompleted && (
                    <CheckCircle2 className="w-4 h-4 text-[#b3893b]" />
                  )}
                  <Smartphone className="w-4 h-4 text-zinc-400" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => setShowDailyCheckInModal(true)}
                className={`flex items-center justify-between w-full h-12 px-4 rounded-lg border font-semibold text-xs transition active:scale-[0.99] ${
                  checkInStatus.canClaimToday
                    ? 'bg-zinc-900 hover:bg-zinc-800 border-[#b3893b] text-zinc-100'
                    : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-800 hover:border-zinc-600 text-zinc-200'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Calendar className="w-4 h-4 text-[#b3893b] shrink-0" />
                  <div className="text-left min-w-0">
                    <span className="block text-xs font-bold text-zinc-100 truncate">
                      {t(lang, 'checkin.buttonTitle')}
                    </span>
                    <span
                      className={`block text-[10px] font-mono truncate tabular-nums ${
                        checkInStatus.canClaimToday ? 'text-[#b3893b]' : 'text-zinc-400'
                      }`}
                    >
                      {checkInStatus.canClaimToday
                        ? `${t(lang, 'checkin.dayLabel', { day: checkInStatus.nextReward.day })} · +$${checkInStatus.nextReward.cash.toLocaleString()}`
                        : `${t(lang, 'checkin.claimedBadge')} · ${t(lang, 'checkin.streakDays', { count: checkInStatus.effectiveStreak })}`}
                    </span>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-bold shrink-0 ${
                    checkInStatus.canClaimToday ? 'text-[#b3893b]' : 'text-zinc-400'
                  }`}
                >
                  {checkInStatus.canClaimToday
                    ? t(lang, 'checkin.readyBadge')
                    : t(lang, 'checkin.claimedBadge')}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                onClick={() => onNavigate('story')}
                className="flex items-center gap-3 w-full h-11 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-600 text-zinc-200 font-semibold text-xs transition"
              >
                <BookOpen className="w-4 h-4 text-[#b3893b] shrink-0" />
                <span className="truncate">{t(lang, 'title.storyMode')}</span>
              </button>

              <button
                onClick={() => onNavigate('career')}
                className="flex items-center gap-3 w-full h-11 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-600 text-zinc-200 font-semibold text-xs transition"
              >
                <Compass className="w-4 h-4 text-[#b3893b] shrink-0" />
                <span className="truncate">{t(lang, 'title.career')}</span>
              </button>

              <button
                onClick={() => onNavigate('garage')}
                className="flex items-center gap-3 w-full h-11 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-600 text-zinc-200 font-semibold text-xs transition"
              >
                <Wrench className="w-4 h-4 text-[#b3893b] shrink-0" />
                <span className="truncate">{t(lang, 'title.garage')}</span>
              </button>

              <button
                onClick={() => onNavigate('multiplayer')}
                className="flex items-center gap-3 w-full h-11 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-600 text-zinc-200 font-semibold text-xs transition"
              >
                <Users className="w-4 h-4 text-[#b3893b] shrink-0" />
                <span className="truncate">{t(lang, 'title.multiplayer')}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => onNavigate('challenges')}
                className="flex items-center justify-center gap-2 h-10 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-600 text-zinc-200 font-semibold text-xs transition"
              >
                <Flame className="w-4 h-4 text-[#b3893b]" />
                <span>{t(lang, 'title.challenges')}</span>
              </button>
              <button
                onClick={() => onNavigate('leaderboard')}
                className="flex items-center justify-center gap-2 h-10 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-600 text-zinc-200 font-semibold text-xs transition"
              >
                <Trophy className="w-4 h-4 text-[#b3893b]" />
                <span>{t(lang, 'title.ranking')}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('workspace')}
              className="flex items-center justify-between w-full h-11 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-[#b3893b]/70 text-zinc-100 font-semibold text-xs transition"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <MessageSquare className="w-4 h-4 text-[#b3893b] shrink-0" />
                <span className="truncate">
                  {lang === 'pt'
                    ? 'Google Chat & Google Calendar'
                    : lang === 'es'
                    ? 'Google Chat y Google Calendar'
                    : lang === 'ko'
                    ? 'Google Chat & Google Calendar'
                    : lang === 'zh'
                    ? 'Google Chat 与 Google Calendar'
                    : 'Google Chat & Google Calendar'}
                </span>
              </div>
              <Calendar className="w-4 h-4 text-zinc-400 shrink-0" />
            </button>
          </main>
        </div>

        {/* Right Column: Official 3-Map Selector & Daily Missions */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          <section className="bg-zinc-900/95 border border-zinc-800 rounded-xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <MapIcon className="w-4 h-4 text-[#b3893b]" />
                <h3 className="font-display text-base font-bold uppercase tracking-wider text-zinc-100">
                  {t(lang, 'title.openWorldSelect')}
                </h3>
              </div>
              <button
                onClick={() => setShowFullMapModal(true)}
                className="flex items-center gap-1.5 text-[11px] font-semibold text-stone-200 hover:text-white bg-zinc-950 border border-zinc-800 hover:border-zinc-600 px-2.5 py-1 rounded-md transition whitespace-nowrap"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Atlas</span>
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
                  className="w-full h-full object-contain bg-[#ebeae6] p-1 grayscale-[20%] group-hover:scale-[1.02] transition-transform"
                />
                <span className="absolute bottom-2 right-2 bg-zinc-950/90 text-stone-200 text-[10px] font-bold px-2 py-0.5 rounded border border-zinc-700">
                  Ampliar
                </span>
              </button>

              <div className="sm:col-span-7 flex flex-col gap-2">
                {GAME_MAPS.map((map) => {
                  const isSelected = map.id === activeMap.id;
                  const mText = localizeMapInfo(map.id, lang);
                  return (
                    <button
                      key={map.id}
                      type="button"
                      onClick={() => onSelectMap(map.id)}
                      className={`text-left p-3 rounded-lg border transition-all ${
                        isSelected
                          ? 'bg-zinc-950 border-[#b3893b]'
                          : 'bg-zinc-950/60 border-zinc-800 hover:border-zinc-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {getMapIcon(map.biome, isSelected)}
                          <span className="text-xs font-bold text-zinc-100">{mText.name}</span>
                        </div>
                        <span
                          className={`text-[10px] font-mono font-bold uppercase ${
                            isSelected ? 'text-[#b3893b]' : 'text-zinc-500'
                          }`}
                        >
                          {isSelected ? t(lang, 'common.active') : t(lang, 'garage.select')}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 line-clamp-1">{mText.subtitle}</p>
                      <p className="text-[10px] text-zinc-500 mt-1.5 leading-snug">
                        {mText.districts.join(' · ')}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {onStartDailyMission &&
            onClaimDailyMission &&
            onClaimDailyMissionBonus &&
            onRerollDailyMission && (
              <DailyMissionsPanel
                profile={profile}
                onStartMission={onStartDailyMission}
                onClaimMission={onClaimDailyMission}
                onClaimBonus={onClaimDailyMissionBonus}
                onRerollMission={onRerollDailyMission}
              />
            )}
        </div>
      </div>

      {/* Footer Utility Actions */}
      <footer className="relative z-10 flex items-center justify-center gap-6 sm:gap-8 pt-3 pb-1 border-t border-zinc-800/70 max-w-5xl w-full mx-auto">
        <button
          onClick={() => onNavigate('achievements')}
          className="flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-zinc-100 transition"
        >
          <Award className="w-4 h-4 text-[#b3893b]" />
          <span>{t(lang, 'title.achievements')}</span>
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
            menuMusicPlaying ? 'text-stone-100' : 'text-zinc-400 hover:text-zinc-100'
          }`}
        >
          <Music className="w-4 h-4 text-[#b3893b]" />
          <span>{menuMusicPlaying ? t(lang, 'common.off') : t(lang, 'settings.musicVolume')}</span>
        </button>
        <button
          onClick={() => onNavigate('settings')}
          className="flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-zinc-100 transition"
        >
          <Settings className="w-4 h-4 text-[#b3893b]" />
          <span>{t(lang, 'title.settings')}</span>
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
      {/* Daily Check-In Modal */}
      {onClaimDailyCheckIn && (
        <DailyCheckInModal
          isOpen={showDailyCheckInModal}
          onClose={() => setShowDailyCheckInModal(false)}
          profile={profile}
          onClaim={onClaimDailyCheckIn}
        />
      )}

      {/* Training Mode Selection Modal (Guided vs Advanced No-Police) */}
      {showTrainingModal && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setShowTrainingModal(false)}
        >
          <div
            className="relative max-w-lg w-full bg-zinc-900 border border-zinc-700 rounded-xl p-5 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2.5">
                <GraduationCap className="w-5 h-5 text-[#b3893b] shrink-0" />
                <div>
                  <h3 className="text-base font-display font-bold text-zinc-100 uppercase tracking-wider">
                    {t(lang, 'training.modalTitle')}
                  </h3>
                  <p className="text-xs text-zinc-400">{t(lang, 'training.modalSubtitle')}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowTrainingModal(false)}
                className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowTrainingModal(false);
                  onNavigate('tutorial');
                }}
                className="text-left p-4 rounded-xl bg-zinc-950 hover:bg-zinc-950/90 border border-zinc-800 hover:border-[#b3893b] transition flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-[#b3893b]" />
                    {t(lang, 'training.guidedTitle')}
                  </span>
                  <span className="text-[11px] font-bold text-[#b3893b] uppercase">
                    {t(lang, 'training.guidedStart')}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {t(lang, 'training.guidedDesc')}
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowTrainingModal(false);
                  onNavigate('training_free');
                }}
                className="text-left p-4 rounded-xl bg-zinc-950 hover:bg-zinc-950/90 border border-zinc-800 hover:border-amber-400 transition flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                    <Compass className="w-4 h-4 text-amber-400" />
                    {t(lang, 'training.advancedTitle')}
                  </span>
                  <span className="text-[11px] font-bold text-amber-400 uppercase">
                    {t(lang, 'training.advancedStart')}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {t(lang, 'training.advancedDesc')}
                </p>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
