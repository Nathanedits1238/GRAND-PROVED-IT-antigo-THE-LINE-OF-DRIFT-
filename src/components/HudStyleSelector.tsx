import React from 'react';
import { Monitor, CheckCircle2 } from 'lucide-react';
import { HudStyleId } from '../types/game';
import { HUD_STYLES } from '../data/gameData';

interface HudStyleSelectorProps {
  selectedHud: HudStyleId;
  onSelect: (hudStyle: HudStyleId) => void;
  compact?: boolean;
}

const MiniHudDiagram: React.FC<{ styleId: HudStyleId; selected: boolean }> = ({ styleId, selected }) => {
  const accent = selected ? '#f59e0b' : '#71717a';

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

  // Tactical default
  return (
    <div className="w-full h-14 rounded-md bg-zinc-950 border border-zinc-800 p-1.5 flex flex-col justify-between">
      <div className="flex items-start justify-between">
        <div className="w-11 h-3 bg-zinc-800 rounded-xs" />
        <div className="w-8 h-3 bg-zinc-900 border border-zinc-700 rounded-xs" />
        <div className="w-5 h-5 bg-sky-950 border border-zinc-700 rounded-xs" />
      </div>
      <div className="flex items-end justify-center gap-1.5">
        <div className="w-7 h-2 bg-emerald-600/70 rounded-xs" />
        <div className="w-10 h-3.5 rounded-xs" style={{ backgroundColor: accent }} />
        <div className="w-7 h-2 bg-amber-600/70 rounded-xs" />
      </div>
    </div>
  );
};

export const HudStyleSelector: React.FC<HudStyleSelectorProps> = ({
  selectedHud,
  onSelect,
  compact = false
}) => {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-zinc-100 flex items-center gap-2">
          <Monitor className="w-4 h-4 text-amber-400" />
          Modelo do HUD em Jogo
        </span>
        <span className="text-[11px] font-mono text-amber-400 font-semibold">
          {HUD_STYLES.find((h) => h.id === selectedHud)?.name}
        </span>
      </div>

      <div className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? 'gap-2.5' : 'lg:grid-cols-4 gap-3'}`}>
        {HUD_STYLES.map((hud) => {
          const isSelected = hud.id === selectedHud;
          return (
            <button
              key={hud.id}
              type="button"
              onClick={() => onSelect(hud.id)}
              className={`text-left p-3 rounded-xl border transition flex flex-col gap-2 ${
                isSelected
                  ? 'bg-zinc-950 border-amber-500 shadow-lg'
                  : 'bg-zinc-950/60 border-zinc-800 hover:border-zinc-600'
              }`}
            >
              <MiniHudDiagram styleId={hud.id} selected={isSelected} />
              <div className="flex items-center justify-between gap-1">
                <span className={`text-xs font-bold ${isSelected ? 'text-amber-400' : 'text-zinc-100'}`}>
                  {hud.name}
                </span>
                {isSelected ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                ) : (
                  <span className="text-[9px] font-mono text-zinc-500 uppercase">{hud.tag}</span>
                )}
              </div>
              <p className="text-[11px] text-zinc-400 leading-snug">{hud.description}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
