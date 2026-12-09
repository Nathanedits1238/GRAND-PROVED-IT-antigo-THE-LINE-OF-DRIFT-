import React, { useState } from 'react';
import { ArrowLeft, Play, Volume2, Square, Lock, CheckCircle2, ShieldAlert, Film } from 'lucide-react';
import { StoryChapterModel, PlayerProfile, GameLanguage } from '../types/game';
import { audioEngine } from '../audio/audioEngine';
import { normalizeLanguage, t, localizeStoryChapter } from '../i18n/translations';

interface StoryScreenProps {
  chapters: StoryChapterModel[];
  profile?: PlayerProfile;
  onBack: () => void;
  onStartChapter: (chapter: StoryChapterModel) => void;
  onWatchCutscene: (chapter: StoryChapterModel) => void;
}

const STORY_UI: Record<GameLanguage, { available: string; playing: string; radioAudio: string; objective: string; sagaTitle: string; chaptersList: string }> = {
  pt: {
    available: 'Disponível',
    playing: 'Tocando',
    radioAudio: 'Áudio Rádio',
    objective: 'Objetivo',
    sagaTitle: 'Modo História · A Saga de Miguel & Luca',
    chaptersList: 'Capítulos da Campanha'
  },
  en: {
    available: 'Available',
    playing: 'Playing',
    radioAudio: 'Radio Audio',
    objective: 'Objective',
    sagaTitle: 'Story Mode · Miguel & Luca Saga',
    chaptersList: 'Campaign Chapters'
  },
  es: {
    available: 'Disponible',
    playing: 'Sonando',
    radioAudio: 'Audio Radio',
    objective: 'Objetivo',
    sagaTitle: 'Modo Historia · La Saga de Miguel y Luca',
    chaptersList: 'Capítulos de Campaña'
  },
  ko: {
    available: '플레이 가능',
    playing: '재생 중',
    radioAudio: '라디오 음성',
    objective: '목표',
    sagaTitle: '스토리 모드 · 미겔 & 루카 사가',
    chaptersList: '캠페인 챕터'
  },
  zh: {
    available: '可游玩',
    playing: '播放中',
    radioAudio: '电台语音',
    objective: '目标',
    sagaTitle: '故事模式 · 米格尔与卢卡传奇',
    chaptersList: '战役章节'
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
      <header className="max-w-3xl mx-auto w-full flex items-center gap-3 pb-4 border-b border-zinc-800">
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

      <div className="max-w-3xl mx-auto w-full flex flex-col gap-4 my-6 pb-12">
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
