import React from 'react';
import { Monitor, CheckCircle2, Sliders } from 'lucide-react';
import { GameLanguage, HudButtonScales, HudStyleId, ManualHudConfig } from '../types/game';
import { DEFAULT_MANUAL_HUD, HUD_STYLES } from '../data/gameData';
import { ManualHudEditor } from './ManualHudEditor';
import { HudButtonSizeEditor } from './HudButtonSizeEditor';
import { getGlobalLanguage, localizeHudStyle } from '../i18n/translations';

interface HudStyleSelectorProps {
  selectedHud: HudStyleId;
  onSelect: (hudStyle: HudStyleId) => void;
  manualHud?: ManualHudConfig;
  onChangeManualHud?: (manualHud: ManualHudConfig) => void;
  hudButtonScales?: HudButtonScales;
  onChangeHudButtonScales?: (scales: HudButtonScales) => void;
  compact?: boolean;
  language?: GameLanguage;
}

const HUD_SELECTOR_TITLE: Record<GameLanguage, string> = {
  pt: 'Modelo do HUD em Jogo',
  en: 'In-Game HUD Style',
  es: 'Estilo de HUD en Juego',
  ko: '인게임 HUD 스타일',
  zh: '游戏内 HUD 样式'
};

const MiniHudDiagram: React.FC<{ styleId: HudStyleId; selected: boolean }> = ({ styleId, selected }) => {
  const accent = selected ? '#b3893b' : '#71717a';

  if (styleId === 'manual') {
    return (
      <div className="w-full h-14 rounded-md bg-zinc-950 border border-amber-500/40 p-1.5 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <Sliders className="w-3 h-3 text-amber-400" />
          <span className="font-mono text-[8px] text-amber-400 font-bold">MANUAL</span>
        </div>
        <div className="flex items-center justify-between gap-1">
          <div className="h-2 flex-1 bg-zinc-800 rounded-xs" />
          <div className="h-2 w-6 rounded-xs" style={{ backgroundColor: accent }} />
          <div className="h-2 flex-1 bg-zinc-800 rounded-xs" />
        </div>
      </div>
    );
  }

  if (styleId === 'racing_pro') {
    return (
      <div className="w-full h-14 rounded-md bg-zinc-950 border border-zinc-800 p-1.5 flex flex-col justify-between">
        <div className="flex items-center gap-1">
          <div className="h-1.5 flex-1 bg-amber-500 rounded-xs" />
          <div className="h-1.5 flex-1 bg-amber-400 rounded-xs" />
          <div className="h-1.5 flex-1 bg-red-500 rounded-xs" />
          <div className="h-1.5 flex-1 bg-zinc-800 rounded-xs" />
        </div>
        <div className="flex items-end justify-between">
          <div className="w-9 h-4 bg-zinc-800 rounded-xs" />
          <div className="px-2 py-0.5 bg-zinc-900 border border-amber-500/50 rounded-xs font-mono text-[8px] text-amber-400 font-bold">
            214 KM/H
          </div>
          <div className="w-9 h-4 bg-zinc-800 rounded-xs" />
        </div>
      </div>
    );
  }

  if (styleId === 'minimal') {
    return (
      <div className="w-full h-14 rounded-md bg-zinc-950 border border-zinc-800 p-1.5 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <div className="w-10 h-2 bg-zinc-800 rounded-xs" />
          <div className="w-5 h-5 rounded-sm border border-zinc-700 bg-zinc-900" />
        </div>
        <div className="flex items-end justify-between">
          <div className="font-mono text-[9px] text-zinc-200 font-bold">188</div>
          <div className="w-12 h-1.5 bg-zinc-800 rounded-xs" />
        </div>
      </div>
    );
  }

  if (styleId === 'retro_led') {
    return (
      <div className="w-full h-14 rounded-md bg-[#0b0b0e] border border-red-900/50 p-1.5 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[8px] text-red-400 font-bold tracking-wider">LED-84</span>
          <div className="flex gap-0.5">
            <span className="w-1.5 h-2 bg-red-500" />
            <span className="w-1.5 h-2 bg-red-500" />
            <span className="w-1.5 h-2 bg-amber-500" />
            <span className="w-1.5 h-2 bg-zinc-800" />
          </div>
        </div>
        <div className="flex items-end justify-between">
          <div className="w-10 h-2 bg-red-950 border border-red-700/60" />
          <span className="font-mono text-[10px] text-red-400 font-bold">196 KM/H</span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-14 rounded-md bg-zinc-950 border border-zinc-800 p-1.5 flex flex-col justify-between">
      <div className="flex items-start justify-between">
        <div className="w-11 h-3 bg-zinc-800 rounded-xs" />
        <div className="w-8 h-3 bg-zinc-900 border border-zinc-700 rounded-xs" />
        <div className="w-5 h-5 bg-zinc-900 border border-zinc-700 rounded-xs" />
      </div>
      <div className="flex items-end justify-center gap-1.5">
        <div className="w-7 h-2 bg-stone-500/70 rounded-xs" />
        <div className="w-10 h-3.5 rounded-xs" style={{ backgroundColor: accent }} />
        <div className="w-7 h-2 bg-zinc-600/80 rounded-xs" />
      </div>
    </div>
  );
};

export const HudStyleSelector: React.FC<HudStyleSelectorProps> = ({
  selectedHud,
  onSelect,
  manualHud,
  onChangeManualHud,
  hudButtonScales,
  onChangeHudButtonScales,
  compact = false,
  language
}) => {
  const lang = language ?? getGlobalLanguage();
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-zinc-100 flex items-center gap-2">
          <Monitor className="w-4 h-4 text-amber-400" />
          {HUD_SELECTOR_TITLE[lang]}
        </span>
        <span className="text-[11px] font-mono text-amber-400 font-semibold">
          {localizeHudStyle(selectedHud, lang)}
        </span>
      </div>

      <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? 'gap-2.5' : 'lg:grid-cols-3 gap-3'}`}>
        {HUD_STYLES.map((hud) => {
          const isSelected = hud.id === selectedHud;
          return (
            <button
              key={hud.id}
              type="button"
              onClick={() => onSelect(hud.id)}
              className={`text-left p-3 rounded-xl border transition flex flex-col gap-2 ${
                hud.id === 'manual' ? 'sm:col-span-2 lg:col-span-1' : ''
              } ${
                isSelected
                  ? 'bg-zinc-950 border-[#b3893b]'
                  : 'bg-zinc-950/60 border-zinc-800 hover:border-zinc-600'
              }`}
            >
              <MiniHudDiagram styleId={hud.id} selected={isSelected} />
              <div className="flex items-center justify-between gap-1">
                <span className={`text-xs font-bold ${isSelected ? 'text-stone-100' : 'text-zinc-200'}`}>
                  {localizeHudStyle(hud.id, lang)}
                </span>
                {isSelected ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#b3893b] shrink-0" />
                ) : (
                  <span className="text-[9px] font-mono text-zinc-500 uppercase">{hud.tag}</span>
                )}
              </div>
              <p className="text-[11px] text-zinc-400 leading-snug">{hud.description}</p>
            </button>
          );
        })}
      </div>

      {selectedHud === 'manual' && onChangeManualHud && (
        <ManualHudEditor config={manualHud ?? DEFAULT_MANUAL_HUD} onChange={onChangeManualHud} language={lang} />
      )}

      {onChangeHudButtonScales && (
        <HudButtonSizeEditor
          scales={hudButtonScales}
          onChange={onChangeHudButtonScales}
          language={lang}
        />
      )}
    </div>
  );
};
