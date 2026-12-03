import React, { useState } from 'react';
import { ArrowLeft, Play, Volume2, Square, Lock, CheckCircle2, ShieldAlert } from 'lucide-react';
import { StoryChapterModel } from '../types/game';
import { audioEngine } from '../audio/audioEngine';

interface StoryScreenProps {
  chapters: StoryChapterModel[];
  onBack: () => void;
  onStartChapter: (chapter: StoryChapterModel) => void;
}

export const StoryScreen: React.FC<StoryScreenProps> = ({
  chapters,
  onBack,
  onStartChapter
}) => {
  const [playingChapterId, setPlayingChapterId] = useState<number | null>(null);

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
            Modo História (Luca & Miguel)
          </h1>
          <p className="text-xs text-zinc-400">
            Campanha clandestina por The Jounnte · The Chamed · The Laymed
          </p>
        </div>
      </header>

      <div className="max-w-3xl mx-auto w-full flex flex-col gap-4 my-6 pb-8">
        <div className="bg-zinc-900/70 border border-zinc-800 p-4 rounded-xl text-xs text-zinc-400 leading-relaxed">
          Acompanhe a saga clandestina de Luca & Miguel pelos territórios de Grand Proved It contra o cerco da polícia metropolitana. Ouça os comunicados de rádio e cumpra os objetivos de fuga para desbloquear novos capítulos.
        </div>

        {chapters.map((chapter) => (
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
                    {chapter.title}
                  </span>
                  {chapter.completed ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-400 font-bold uppercase">
                      <CheckCircle2 className="w-3 h-3" /> Concluído
                    </span>
                  ) : chapter.unlocked ? (
                    <span className="text-[10px] font-mono text-zinc-300 font-bold uppercase">
                      · Disponível
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono text-zinc-500 font-bold uppercase">
                      <Lock className="w-3 h-3" /> Bloqueado
                    </span>
                  )}
                </div>
                <h3 className="text-sm font-semibold text-zinc-100 mt-1">{chapter.subtitle}</h3>
              </div>

              {chapter.voiceAudioSrc && chapter.unlocked && (
                <button
                  onClick={() => toggleAudio(chapter)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition shrink-0 ${
                    playingChapterId === chapter.id
                      ? 'bg-amber-500 text-zinc-950 border-amber-400'
                      : 'bg-zinc-950 text-zinc-300 border-zinc-700 hover:border-amber-500/60'
                  }`}
                  title="Ouvir Comunicação de Luca & Miguel"
                >
                  {playingChapterId === chapter.id ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>Tocando</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                      <span>Áudio Rádio</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <p className="text-xs text-zinc-400 mt-3 leading-relaxed">
              {chapter.briefing}
            </p>

            <div className="mt-3 bg-zinc-950 border border-zinc-800 px-3 py-2 rounded-lg text-xs font-medium text-zinc-200 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Objetivo: {chapter.objectiveText}</span>
            </div>

            <div className="mt-4 pt-3 border-t border-zinc-800 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-zinc-500 block">Recompensa</span>
                <span className="text-xs font-mono font-bold text-amber-400 tabular-nums">
                  ${chapter.rewardCash.toLocaleString()} + {chapter.rewardRep} REP
                </span>
              </div>

              <button
                disabled={!chapter.unlocked}
                onClick={() => onStartChapter(chapter)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-bold text-xs transition ${
                  chapter.unlocked
                    ? 'bg-amber-500 hover:bg-amber-400 text-zinc-950 cursor-pointer'
                    : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
                }`}
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Iniciar Capítulo</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
