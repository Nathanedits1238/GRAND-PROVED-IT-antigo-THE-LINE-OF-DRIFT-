import React, { useEffect } from 'react';
import { ChevronRight, Film, SkipForward } from 'lucide-react';
import { CutsceneTelemetryState, GameLanguage } from '../types/game';
import { normalizeLanguage, t } from '../i18n/translations';

interface CutsceneOverlayProps {
  cutscene: CutsceneTelemetryState;
  language?: GameLanguage;
  onAdvance: () => void;
  onSkip: () => void;
}

export const CutsceneOverlay: React.FC<CutsceneOverlayProps> = ({
  cutscene,
  language,
  onAdvance,
  onSkip
}) => {
  const lang = normalizeLanguage(language);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onSkip();
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault();
        onAdvance();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onAdvance, onSkip]);

  return (
    <div className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between select-none">
      <div className="w-full bg-zinc-950/95 border-b border-zinc-800/80 px-5 sm:px-8 py-3.5 sm:py-4 pointer-events-auto flex items-center justify-between gap-4">
        <div className="min-w-0 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-zinc-900 border border-amber-500/50 flex items-center justify-center text-amber-400 shrink-0">
            <Film className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-amber-400">
              <span className="truncate">{cutscene.chapterLabel}</span>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span className="text-zinc-400 tabular-nums shrink-0">
                {cutscene.beatIndex + 1}/{cutscene.totalBeats}
              </span>
            </div>
            <h2 className="font-display text-base sm:text-lg font-bold uppercase tracking-wide text-zinc-50 truncate">
              {cutscene.sceneTitle}
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={onSkip}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 hover:border-amber-500/70 text-xs font-bold text-zinc-200 hover:text-amber-300 transition shrink-0 whitespace-nowrap"
        >
          <SkipForward className="w-3.5 h-3.5" />
          <span>{t(lang, 'cutscene.skip')}</span>
        </button>
      </div>

      <div className="w-full bg-zinc-950/95 border-t border-zinc-800/80 px-5 sm:px-8 pt-3 pb-4 sm:py-5 pointer-events-auto">
        <div className="max-w-4xl mx-auto flex flex-col gap-3">
          <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#b3893b] transition-[width] duration-100 ease-linear"
              style={{ width: `${Math.round(cutscene.beatProgress * 100)}%` }}
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap text-xs mb-1">
                <span className="font-display text-sm sm:text-base font-bold uppercase tracking-wide text-[#d4a954]">
                  {cutscene.speaker}
                </span>
                <span aria-hidden="true" className="text-zinc-600">·</span>
                <span className="text-zinc-400 font-medium">{cutscene.speakerRole}</span>
                {cutscene.humorTag && (
                  <>
                    <span aria-hidden="true" className="text-zinc-600">·</span>
                    <span className="text-[11px] font-mono text-zinc-300">{cutscene.humorTag}</span>
                  </>
                )}
              </div>
              <p className="text-sm sm:text-base text-zinc-100 leading-relaxed font-medium">
                “{cutscene.line}”
              </p>
            </div>

            <button
              type="button"
              onClick={onAdvance}
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 font-bold text-xs transition shrink-0 whitespace-nowrap self-end"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
