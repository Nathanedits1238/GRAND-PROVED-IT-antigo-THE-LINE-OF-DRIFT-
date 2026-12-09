import React from 'react';
import { Sliders, RotateCcw, Eye, EyeOff } from 'lucide-react';
import { GameLanguage, ManualHudConfig } from '../types/game';
import { DEFAULT_MANUAL_HUD } from '../data/gameData';
import { getGlobalLanguage, localizeHudStyle } from '../i18n/translations';

interface ManualHudEditorProps {
  config: ManualHudConfig;
  onChange: (next: ManualHudConfig) => void;
  language?: GameLanguage;
}

const ACCENT_SWATCHES = [
  { hex: '#b3893b', label: 'Brass' },
  { hex: '#94a3b8', label: 'Steel' },
  { hex: '#b91c1c', label: 'Crimson' },
  { hex: '#a8a29e', label: 'Stone' },
  { hex: '#f4f4f5', label: 'White' }
];

const MANUAL_HUD_UI: Record<GameLanguage, {
  title: string;
  restore: string;
  baseStyle: string;
  visibleBlocks: string;
  accentColor: string;
  opacity: string;
  scale: string;
  widgets: Record<
    | 'showPoliceHeat'
    | 'showZoneAudio'
    | 'showDriftScore'
    | 'showMinimap'
    | 'showSpeedometer'
    | 'showHealthBar'
    | 'showNitroBar'
    | 'showVehicleActions'
    | 'showControlsHint',
    string
  >;
}> = {
  pt: {
    title: 'Personalização Manual do HUD',
    restore: 'Restaurar Padrão',
    baseStyle: 'Estilo Base do Painel',
    visibleBlocks: 'Blocos Visíveis na Tela',
    accentColor: 'Cor de Destaque',
    opacity: 'Opacidade',
    scale: 'Escala',
    widgets: {
      showPoliceHeat: 'Polícia / Heat',
      showZoneAudio: 'Zona & Som',
      showDriftScore: 'Placar Drift',
      showMinimap: 'Mini-Mapa Atlas',
      showSpeedometer: 'Velocímetro',
      showHealthBar: 'Barra de HP',
      showNitroBar: 'Barra de Nitro',
      showVehicleActions: 'Veículo & Foto',
      showControlsHint: 'Dicas Teclado'
    }
  },
  en: {
    title: 'Manual HUD Customization',
    restore: 'Restore Defaults',
    baseStyle: 'Base Panel Layout',
    visibleBlocks: 'Visible Screen Blocks',
    accentColor: 'Accent Color',
    opacity: 'Opacity',
    scale: 'Scale',
    widgets: {
      showPoliceHeat: 'Police / Heat',
      showZoneAudio: 'Zone & Audio',
      showDriftScore: 'Drift Score',
      showMinimap: 'Atlas Minimap',
      showSpeedometer: 'Speedometer',
      showHealthBar: 'HP Bar',
      showNitroBar: 'Nitro Bar',
      showVehicleActions: 'Vehicle & Photo',
      showControlsHint: 'Key Hints'
    }
  },
  es: {
    title: 'Personalización Manual del HUD',
    restore: 'Restaurar Valores',
    baseStyle: 'Estilo Base del Panel',
    visibleBlocks: 'Bloques Visibles',
    accentColor: 'Color Principal',
    opacity: 'Opacidad',
    scale: 'Escala',
    widgets: {
      showPoliceHeat: 'Policía / Heat',
      showZoneAudio: 'Zona y Audio',
      showDriftScore: 'Marcador Drift',
      showMinimap: 'Minimapa Atlas',
      showSpeedometer: 'Velocímetro',
      showHealthBar: 'Barra de HP',
      showNitroBar: 'Barra de Nitro',
      showVehicleActions: 'Vehículo y Foto',
      showControlsHint: 'Controles Teclado'
    }
  },
  ko: {
    title: '수동 HUD 사용자 지정',
    restore: '기본값 복원',
    baseStyle: '기본 패널 레이아웃',
    visibleBlocks: '화면 표시 항목',
    accentColor: '강조 색상',
    opacity: '투명도',
    scale: '크기 배율',
    widgets: {
      showPoliceHeat: '경찰 / 수배',
      showZoneAudio: '구역 및 오디오',
      showDriftScore: '드리프트 점수',
      showMinimap: '아틀라스 미니맵',
      showSpeedometer: '속도계',
      showHealthBar: 'HP 바',
      showNitroBar: '니트로 바',
      showVehicleActions: '차량 및 포토',
      showControlsHint: '키 안내'
    }
  },
  zh: {
    title: '手动 HUD 自定义',
    restore: '恢复默认',
    baseStyle: '基础面板样式',
    visibleBlocks: '屏幕显示模块',
    accentColor: '高亮配色',
    opacity: '不透明度',
    scale: '缩放比例',
    widgets: {
      showPoliceHeat: '警力 / 通缉',
      showZoneAudio: '区域与音效',
      showDriftScore: '漂移积分',
      showMinimap: '地图雷达',
      showSpeedometer: '速度表',
      showHealthBar: '生命条',
      showNitroBar: '氮气条',
      showVehicleActions: '载具与拍照',
      showControlsHint: '按键提示'
    }
  }
};

const WIDGET_KEYS: (keyof ManualHudConfig &
  (
    | 'showPoliceHeat'
    | 'showZoneAudio'
    | 'showDriftScore'
    | 'showMinimap'
    | 'showSpeedometer'
    | 'showHealthBar'
    | 'showNitroBar'
    | 'showVehicleActions'
    | 'showControlsHint'
  ))[] = [
  'showPoliceHeat',
  'showZoneAudio',
  'showDriftScore',
  'showMinimap',
  'showSpeedometer',
  'showHealthBar',
  'showNitroBar',
  'showVehicleActions',
  'showControlsHint'
];

const BASE_IDS: ManualHudConfig['baseStyle'][] = ['tactical', 'racing_pro', 'minimal', 'retro_led'];

export const ManualHudEditor: React.FC<ManualHudEditorProps> = ({ config, onChange, language }) => {
  const lang = language ?? getGlobalLanguage();
  const ui = MANUAL_HUD_UI[lang];

  const toggleWidget = (key: (typeof WIDGET_KEYS)[number]) => {
    onChange({
      ...config,
      [key]: !config[key]
    });
  };

  return (
    <div className="bg-zinc-950/90 border border-amber-500/40 rounded-xl p-4 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
          <Sliders className="w-4 h-4" />
          {ui.title}
        </span>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_MANUAL_HUD)}
          className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-semibold text-zinc-300 flex items-center gap-1 transition"
        >
          <RotateCcw className="w-3 h-3" />
          <span>{ui.restore}</span>
        </button>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-semibold text-zinc-400">{ui.baseStyle}</span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {BASE_IDS.map((baseId) => {
            const active = config.baseStyle === baseId;
            return (
              <button
                key={baseId}
                type="button"
                onClick={() => onChange({ ...config, baseStyle: baseId })}
                className={`py-2 px-2.5 rounded-lg border text-xs font-bold transition ${
                  active
                    ? 'bg-zinc-900 border-amber-500 text-amber-400'
                    : 'bg-zinc-900/50 border-zinc-800 text-zinc-400 hover:border-zinc-600'
                }`}
              >
                {localizeHudStyle(baseId, lang)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-semibold text-zinc-400">{ui.visibleBlocks}</span>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {WIDGET_KEYS.map((key) => {
            const enabled = config[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleWidget(key)}
                className={`px-2.5 py-2 rounded-lg border text-xs font-semibold flex items-center justify-between gap-2 transition ${
                  enabled
                    ? 'bg-zinc-900 border-zinc-700 text-zinc-100'
                    : 'bg-zinc-950 border-zinc-800/70 text-zinc-500'
                }`}
              >
                <span className="truncate">{ui.widgets[key]}</span>
                {enabled ? (
                  <Eye className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 border-t border-zinc-800/80">
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold text-zinc-400">{ui.accentColor}</span>
          <div className="flex items-center gap-2">
            {ACCENT_SWATCHES.map((swatch) => {
              const selected = config.accentColor.toLowerCase() === swatch.hex.toLowerCase();
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  title={swatch.label}
                  onClick={() => onChange({ ...config, accentColor: swatch.hex })}
                  className={`w-7 h-7 rounded-lg border-2 transition ${
                    selected ? 'border-white scale-110' : 'border-zinc-700 opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                />
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-[11px] font-semibold">
            <span className="text-zinc-400">{ui.opacity}</span>
            <span className="font-mono text-amber-400 tabular-nums">
              {Math.round(config.opacity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min="0.5"
            max="1"
            step="0.05"
            value={config.opacity}
            onChange={(e) => onChange({ ...config, opacity: parseFloat(e.target.value) })}
            className="w-full accent-[#b3893b] cursor-pointer h-1.5 bg-zinc-800 rounded-lg appearance-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-[11px] font-semibold">
            <span className="text-zinc-400">{ui.scale}</span>
            <span className="font-mono text-stone-200 tabular-nums">
              {Math.round(config.scale * 100)}%
            </span>
          </div>
          <input
            type="range"
            min="0.85"
            max="1.15"
            step="0.05"
            value={config.scale}
            onChange={(e) => onChange({ ...config, scale: parseFloat(e.target.value) })}
            className="w-full accent-[#b3893b] cursor-pointer h-1.5 bg-zinc-800 rounded-lg appearance-none"
          />
        </div>
      </div>
    </div>
  );
};
