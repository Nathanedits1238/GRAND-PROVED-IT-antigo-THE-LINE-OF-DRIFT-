import React, { useState } from 'react';
import { ArrowLeft, Play, Volume2, Square, Lock, CheckCircle2, ShieldAlert, Film, Users, Ruler } from 'lucide-react';
import { StoryChapterModel, PlayerProfile, GameLanguage } from '../types/game';
import { audioEngine } from '../audio/audioEngine';
import { normalizeLanguage, t, localizeStoryChapter } from '../i18n/translations';
import { STORY_CAST } from '../data/gameData';
import { CharacterPreviewSvg } from './CharacterPreviewSvg';

interface StoryScreenProps {
  chapters: StoryChapterModel[];
  profile?: PlayerProfile;
  onBack: () => void;
  onStartChapter: (chapter: StoryChapterModel) => void;
  onWatchCutscene: (chapter: StoryChapterModel) => void;
}

const STORY_UI: Record<
  GameLanguage,
  {
    available: string;
    playing: string;
    radioAudio: string;
    objective: string;
    sagaTitle: string;
    chaptersList: string;
    castTitle: string;
    castSubtitle: string;
    tierMain: string;
    tierSecondary: string;
    tierAntagonist: string;
  }
> = {
  pt: {
    available: 'Disponível',
    playing: 'Tocando',
    radioAudio: 'Áudio Rádio',
    objective: 'Objetivo',
    sagaTitle: 'Modo História · A Saga de Miguel & Luca',
    chaptersList: 'Capítulos da Campanha',
    castTitle: 'Elenco da História',
    castSubtitle: 'Protagonistas, aliados e o comando da perseguição com escala e visual únicos em 3D',
    tierMain: 'Principal',
    tierSecondary: 'Secundário',
    tierAntagonist: 'Antagonista'
  },
  en: {
    available: 'Available',
    playing: 'Playing',
    radioAudio: 'Radio Audio',
    objective: 'Objective',
    sagaTitle: 'Story Mode · Miguel & Luca Saga',
    chaptersList: 'Campaign Chapters',
    castTitle: 'Story Cast',
    castSubtitle: 'Main duo, allies, and pursuit command with distinct 3D proportions and outfits',
    tierMain: 'Main',
    tierSecondary: 'Supporting',
    tierAntagonist: 'Antagonist'
  },
  es: {
    available: 'Disponible',
    playing: 'Sonando',
    radioAudio: 'Audio Radio',
    objective: 'Objetivo',
    sagaTitle: 'Modo Historia · La Saga de Miguel y Luca',
    chaptersList: 'Capítulos de Campaña',
    castTitle: 'Elenco de la Historia',
    castSubtitle: 'Protagonistas, aliados y comando policial con altura y estilo 3D propios',
    tierMain: 'Principal',
    tierSecondary: 'Secundario',
    tierAntagonist: 'Antagonista'
  },
  ko: {
    available: '플레이 가능',
    playing: '재생 중',
    radioAudio: '라디오 음성',
    objective: '목표',
    sagaTitle: '스토리 모드 · 미겔 & 루카 사가',
    chaptersList: '캠페인 챕터',
    castTitle: '스토리 등장인물',
    castSubtitle: '고유한 3D 신장·체형·의상을 갖춘 주역, 조력자 및 추격 지휘관',
    tierMain: '주연',
    tierSecondary: '조연',
    tierAntagonist: '적대 세력'
  },
  zh: {
    available: '可游玩',
    playing: '播放中',
    radioAudio: '电台语音',
    objective: '目标',
    sagaTitle: '故事模式 · 米格尔与卢卡传奇',
    chaptersList: '战役章节',
    castTitle: '故事角色阵容',
    castSubtitle: '拥有独立3D身高、体型与服饰造型的主角、盟友与追缉指挥官',
    tierMain: '主角',
    tierSecondary: '配角',
    tierAntagonist: '反派'
  }
};

export const StoryScreen: React.FC<StoryScreenProps> = ({
  chapters,
  profile,
  onBack,
  onStartChapter,
  onWatchCutscene
}) => {
  const [playingChapterId, setPlayingChapterId] = useState<number | null>(null);
  const lang = normalizeLanguage(profile?.language);
  const ui = STORY_UI[lang];

  const toggleAudio = (chapter: StoryChapterModel) => {
    if (!chapter.voiceAudioSrc) return;

    if (playingChapterId === chapter.id) {
      audioEngine.stopVoiceLine();
      setPlayingChapterId(null);
    } else {
      setPlayingChapterId(chapter.id);
      audioEngine.playVoiceLine(chapter.voiceAudioSrc).then(() => {
        setPlayingChapterId(null);
      });
    }
  };

  return (
    <div className="w-full h-full min-h-screen bg-zinc-950 text-zinc-100 flex flex-col p-4 sm:p-6 overflow-y-auto">
      <header className="max-w-4xl mx-auto w-full flex items-center gap-3 pb-4 border-b border-zinc-800">
        <button
          onClick={onBack}
          className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-amber-500/70 text-zinc-200 hover:text-amber-400 transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-zinc-50">
            {ui.sagaTitle}
          </h1>
          <p className="text-xs text-zinc-400">{t(lang, 'story.subtitle')}</p>
        </div>
      </header>

      <div className="max-w-4xl mx-auto w-full flex flex-col gap-6 my-6 pb-12">
        {/* Story Cast Showcase */}
        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-400" />
              <h2 className="font-display text-lg font-bold uppercase tracking-wider text-zinc-200">
                {ui.castTitle}
              </h2>
            </div>
            <span className="text-[11px] text-zinc-400">{ui.castSubtitle}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {STORY_CAST.map((member) => {
              const tierLabel =
                member.tier === 'main'
                  ? ui.tierMain
                  : member.tier === 'antagonist'
                  ? ui.tierAntagonist
                  : ui.tierSecondary;
              const tierColor =
                member.tier === 'main'
                  ? 'text-amber-400 border-amber-500/40 bg-amber-500/10'
                  : member.tier === 'antagonist'
                  ? 'text-red-400 border-red-500/40 bg-red-500/10'
                  : 'text-sky-300 border-sky-500/40 bg-sky-500/10';

              return (
                <div
                  key={member.id}
                  className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-3.5 flex gap-3 items-start hover:border-zinc-700 transition"
                >
                  <div className="shrink-0 flex flex-col items-center gap-1.5">
                    <CharacterPreviewSvg
                      character={member.appearance}
                      className="w-20 h-28 rounded-lg border border-zinc-800"
                    />
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-zinc-300 bg-zinc-950 border border-zinc-800 px-1.5 py-0.5 rounded">
                      <Ruler className="w-2.5 h-2.5 text-amber-400" />
                      {member.heightLabel}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-1.5 flex-wrap">
                      <h3 className="text-sm font-bold text-zinc-100 leading-tight truncate">
                        {member.name}
                      </h3>
                      <span
                        className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded border ${tierColor}`}
                      >
                        {tierLabel}
                      </span>
                    </div>

                    <span className="text-[11px] font-semibold text-amber-400/90 leading-snug">
                      {member.role}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-400">
                      {member.buildLabel}
                    </span>
                    <p className="text-[11px] text-zinc-300 leading-snug mt-0.5">
                      {member.outfitSummary}
                    </p>
                    <p className="text-[10px] text-zinc-500 leading-relaxed mt-0.5 line-clamp-3">
                      {member.bio}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <h2 className="font-display text-lg font-bold uppercase tracking-wider text-zinc-200 border-b border-zinc-800 pb-2">
            {ui.chaptersList}
          </h2>

          {chapters.map((chapter) => {
            const loc = localizeStoryChapter(chapter.id, chapter, lang);
            return (
              <div
                key={chapter.id}
                className={`p-5 rounded-xl border transition-all ${
                  chapter.unlocked
                    ? 'bg-zinc-900 border-zinc-800 hover:border-zinc-600'
                    : 'bg-zinc-950 border-zinc-900 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-display text-lg font-bold uppercase text-amber-400 tracking-wide">
                        {loc.title}
                      </span>
                      {chapter.completed ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-400 font-bold uppercase">
                          <CheckCircle2 className="w-3 h-3" /> {t(lang, 'common.completed')}
                        </span>
                      ) : chapter.unlocked ? (
                        <span className="text-[10px] font-mono text-zinc-300 font-bold uppercase">
                          · {ui.available}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-zinc-500 font-bold uppercase">
                          <Lock className="w-3 h-3" /> {t(lang, 'common.locked')}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded">
                        {chapter.id === 2 || chapter.id === 4 ? 'Luca Silva' : 'Miguel Torres'}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-zinc-100 mt-1">{loc.subtitle}</h3>
                  </div>

                  {chapter.voiceAudioSrc && chapter.unlocked && (
                    <button
                      onClick={() => toggleAudio(chapter)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition shrink-0 ${
                        playingChapterId === chapter.id
                          ? 'bg-stone-200 text-zinc-950 border-stone-200'
                          : 'bg-zinc-950 text-zinc-300 border-zinc-700 hover:border-zinc-500'
                      }`}
                      title={ui.radioAudio}
                    >
                      {playingChapterId === chapter.id ? (
                        <>
                          <Square className="w-3.5 h-3.5 fill-current" />
                          <span>{ui.playing}</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                          <span>{ui.radioAudio}</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                <p className="text-xs text-zinc-400 mt-3 leading-relaxed">
                  {loc.briefing}
                </p>

                <div className="mt-3 bg-zinc-950 border border-zinc-800 px-3 py-2 rounded-lg text-xs font-medium text-zinc-200 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{ui.objective}: {loc.objectiveText}</span>
                </div>

                <div className="mt-4 pt-3 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-zinc-500 block">{t(lang, 'story.reward')}</span>
                    <span className="text-xs font-mono font-bold text-amber-400 tabular-nums">
                      ${chapter.rewardCash.toLocaleString()} + {chapter.rewardRep} {t(lang, 'common.rep')}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!chapter.unlocked}
                      onClick={() => onWatchCutscene(chapter)}
                      className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border font-bold text-xs transition whitespace-nowrap ${
                        chapter.unlocked
                          ? 'bg-zinc-950 hover:bg-zinc-800 border-zinc-700 hover:border-zinc-500 text-stone-200 cursor-pointer'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-600 cursor-not-allowed'
                      }`}
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>{t(lang, 'story.watchCutscene')}</span>
                    </button>
                    <button
                      type="button"
                      disabled={!chapter.unlocked}
                      onClick={() => onStartChapter(chapter)}
                      className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-bold text-xs transition whitespace-nowrap ${
                        chapter.unlocked
                          ? 'bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 cursor-pointer'
                          : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
                      }`}
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>{t(lang, 'story.startChapter')}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
