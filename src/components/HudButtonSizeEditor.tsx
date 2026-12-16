import React, { useMemo, useState } from 'react';
import { Minus, Plus, RotateCcw, SlidersHorizontal, ChevronDown, ChevronUp } from 'lucide-react';
import { GameLanguage, HudButtonId, HudButtonScales } from '../types/game';
import {
  HUD_BUTTON_SCALE_MAX,
  HUD_BUTTON_SCALE_MIN,
  HUD_BUTTON_SCALE_STEP
} from '../data/gameData';
import { normalizeLanguage } from '../i18n/translations';

interface HudButtonSizeEditorProps {
  scales?: HudButtonScales;
  onChange: (next: HudButtonScales) => void;
  language?: GameLanguage;
  defaultExpanded?: boolean;
}

type ButtonGroupId = 'all' | 'top_menu' | 'world_actions' | 'virtual_controls';

interface HudButtonMeta {
  id: HudButtonId;
  group: Exclude<ButtonGroupId, 'all'>;
  shortcut?: string;
}

const HUD_BUTTON_LIST: HudButtonMeta[] = [
  // Top & Utility HUD
  { id: 'inventory', group: 'top_menu', shortcut: 'I' },
  { id: 'phone', group: 'top_menu', shortcut: 'M' },
  { id: 'pause', group: 'top_menu', shortcut: 'Esc' },
  { id: 'hudStyle', group: 'top_menu' },
  { id: 'audio', group: 'top_menu' },

  // World & Contextual Actions
  { id: 'vehicleAction', group: 'world_actions', shortcut: 'F' },
  { id: 'enterLocation', group: 'world_actions', shortcut: 'E' },
  { id: 'pickupItem', group: 'world_actions', shortcut: 'G' },
  { id: 'benchSit', group: 'world_actions', shortcut: 'G' },
  { id: 'npcDialogue', group: 'world_actions', shortcut: 'H' },
  { id: 'photoMode', group: 'world_actions', shortcut: 'P' },

  // Virtual Controls (Touch / Joystick / Gamepad)
  { id: 'steerLeft', group: 'virtual_controls', shortcut: 'A / ◀' },
  { id: 'steerRight', group: 'virtual_controls', shortcut: 'D / ▶' },
  { id: 'accelerate', group: 'virtual_controls', shortcut: 'W / A' },
  { id: 'brake', group: 'virtual_controls', shortcut: 'S / LT' },
  { id: 'driftJump', group: 'virtual_controls', shortcut: 'Espaço / B' },
  { id: 'nitroSprint', group: 'virtual_controls', shortcut: 'Shift / RT' },
  { id: 'joystick', group: 'virtual_controls' },
  { id: 'dpad', group: 'virtual_controls', shortcut: 'Gamepad' },
  { id: 'layoutSwitcher', group: 'virtual_controls' }
];

interface EditorStrings {
  title: string;
  subtitle: string;
  openBtn: string;
  closeBtn: string;
  resetAll: string;
  allMinus: string;
  allPlus: string;
  modifiedBadge: string;
  defaultBadge: string;
  decreaseAria: string;
  increaseAria: string;
  resetOne: string;
  groups: Record<ButtonGroupId, string>;
  buttons: Record<HudButtonId, string>;
}

const EDITOR_COPY: Record<GameLanguage, EditorStrings> = {
  pt: {
    title: 'Tamanho de Cada Botão do HUD',
    subtitle: 'Aumente ou diminua individualmente cada botão para melhor conforto na tela.',
    openBtn: 'Ajustar Botões',
    closeBtn: 'Recolher',
    resetAll: 'Restaurar 100%',
    allMinus: '- Todos',
    allPlus: '+ Todos',
    modifiedBadge: 'customizados',
    defaultBadge: 'Padrão 100%',
    decreaseAria: 'Diminuir botão',
    increaseAria: 'Aumentar botão',
    resetOne: 'Voltar para 100%',
    groups: {
      all: 'Todos',
      top_menu: 'Barra & Menu',
      world_actions: 'Ações no Mundo',
      virtual_controls: 'Direção & Toque'
    },
    buttons: {
      inventory: 'Inventário',
      phone: 'Celular',
      pause: 'Pausa / Start',
      hudStyle: 'Trocar Estilo HUD',
      audio: 'Som & Música',
      vehicleAction: 'Entrar / Sair Veículo',
      enterLocation: 'Entrar em Local',
      pickupItem: 'Pegar Item do Chão',
      benchSit: 'Sentar / Levantar Banco',
      npcDialogue: 'Diálogo NPC',
      photoMode: 'Modo Foto & Replay',
      steerLeft: 'Virar Esquerda',
      steerRight: 'Virar Direita',
      accelerate: 'Acelerar / Andar',
      brake: 'Freio / Recuar',
      driftJump: 'Drift / Pulo / Manobra',
      nitroSprint: 'Nitro / Sprint',
      joystick: 'Joystick Analógico',
      dpad: 'D-Pad, Câmera & L1',
      layoutSwitcher: 'Barra Botões / Joystick / Gamepad'
    }
  },
  en: {
    title: 'Individual HUD Button Sizes',
    subtitle: 'Increase or decrease each HUD button individually for optimal ergonomics.',
    openBtn: 'Resize Buttons',
    closeBtn: 'Collapse',
    resetAll: 'Reset 100%',
    allMinus: '- All',
    allPlus: '+ All',
    modifiedBadge: 'customized',
    defaultBadge: 'Default 100%',
    decreaseAria: 'Decrease button size',
    increaseAria: 'Increase button size',
    resetOne: 'Reset to 100%',
    groups: {
      all: 'All',
      top_menu: 'Top Bar & Menu',
      world_actions: 'World Actions',
      virtual_controls: 'Driving & Touch'
    },
    buttons: {
      inventory: 'Inventory',
      phone: 'Smartphone',
      pause: 'Pause / Start',
      hudStyle: 'HUD Style Switch',
      audio: 'Sound & Music',
      vehicleAction: 'Enter / Exit Vehicle',
      enterLocation: 'Enter Location',
      pickupItem: 'Pick Up Item',
      benchSit: 'Sit / Stand Bench',
      npcDialogue: 'NPC Dialogue',
      photoMode: 'Photo Mode & Replay',
      steerLeft: 'Steer Left',
      steerRight: 'Steer Right',
      accelerate: 'Accelerate / Walk',
      brake: 'Brake / Back',
      driftJump: 'Drift / Jump / Trick',
      nitroSprint: 'Nitro / Sprint',
      joystick: 'Analog Joystick',
      dpad: 'D-Pad, Camera & L1',
      layoutSwitcher: 'Control Layout Switcher'
    }
  },
  es: {
    title: 'Tamaño de Cada Botón del HUD',
    subtitle: 'Aumenta o reduce cada botón individualmente para mayor comodidad en pantalla.',
    openBtn: 'Ajustar Botones',
    closeBtn: 'Contraer',
    resetAll: 'Restaurar 100%',
    allMinus: '- Todos',
    allPlus: '+ Todos',
    modifiedBadge: 'personalizados',
    defaultBadge: 'Estándar 100%',
    decreaseAria: 'Reducir botón',
    increaseAria: 'Aumentar botón',
    resetOne: 'Restaurar a 100%',
    groups: {
      all: 'Todos',
      top_menu: 'Barra y Menú',
      world_actions: 'Acciones',
      virtual_controls: 'Conducción y Táctil'
    },
    buttons: {
      inventory: 'Inventario',
      phone: 'Teléfono',
      pause: 'Pausa / Start',
      hudStyle: 'Cambiar HUD',
      audio: 'Sonido y Música',
      vehicleAction: 'Entrar / Salir Vehículo',
      enterLocation: 'Entrar a Lugar',
      pickupItem: 'Recoger Objeto',
      benchSit: 'Sentarse en Banco',
      npcDialogue: 'Diálogo NPC',
      photoMode: 'Modo Foto y Replay',
      steerLeft: 'Girar Izquierda',
      steerRight: 'Girar Derecha',
      accelerate: 'Acelerar / Caminar',
      brake: 'Freno / Atrás',
      driftJump: 'Drift / Salto / Truco',
      nitroSprint: 'Nitro / Sprint',
      joystick: 'Joystick Analógico',
      dpad: 'D-Pad, Cámara y L1',
      layoutSwitcher: 'Selector Botones / Joystick'
    }
  },
  ko: {
    title: '개별 HUD 버튼 크기 조절',
    subtitle: '화면 편의에 맞게 각 HUD 버튼을 개별적으로 키우거나 줄이세요.',
    openBtn: '버튼 크기 조절',
    closeBtn: '접기',
    resetAll: '100% 초기화',
    allMinus: '- 전체',
    allPlus: '+ 전체',
    modifiedBadge: '사용자 지정',
    defaultBadge: '기본 100%',
    decreaseAria: '버튼 축소',
    increaseAria: '버튼 확대',
    resetOne: '100%로 복원',
    groups: {
      all: '전체',
      top_menu: '상단 및 메뉴',
      world_actions: '월드 상호작용',
      virtual_controls: '주행 및 터치'
    },
    buttons: {
      inventory: '인벤토리',
      phone: '스마트폰',
      pause: '일시정지 / Start',
      hudStyle: 'HUD 스타일 전환',
      audio: '사운드 및 음악',
      vehicleAction: '차량 탑승 / 하차',
      enterLocation: '건물 입장',
      pickupItem: '아이템 줍기',
      benchSit: '벤치 앉기 / 일어서기',
      npcDialogue: 'NPC 대화',
      photoMode: '포토 모드 및 리플레이',
      steerLeft: '좌회전',
      steerRight: '우회전',
      accelerate: '가속 / 걷기',
      brake: '브레이크 / 후진',
      driftJump: '드리프트 / 점프',
      nitroSprint: '니트로 / 전력질주',
      joystick: '아날로그 조이스틱',
      dpad: 'D-패드 / 카메라 / L1',
      layoutSwitcher: '조작 레이아웃 전환'
    }
  },
  zh: {
    title: '单独调整各 HUD 按钮大小',
    subtitle: '可单独放大或缩小屏幕上的每个 HUD 按钮以获得更佳操控体验。',
    openBtn: '调整按钮大小',
    closeBtn: '收起',
    resetAll: '重置为 100%',
    allMinus: '- 全部',
    allPlus: '+ 全部',
    modifiedBadge: '已自定义',
    defaultBadge: '默认 100%',
    decreaseAria: '缩小按钮',
    increaseAria: '放大按钮',
    resetOne: '重置为 100%',
    groups: {
      all: '全部',
      top_menu: '顶部栏与菜单',
      world_actions: '场景交互',
      virtual_controls: '驾驶与触控'
    },
    buttons: {
      inventory: '背包',
      phone: '手机',
      pause: '暂停 / Start',
      hudStyle: '切换 HUD 样式',
      audio: '音效与音乐',
      vehicleAction: '上下车',
      enterLocation: '进入建筑',
      pickupItem: '拾取物品',
      benchSit: '长椅坐下 / 起身',
      npcDialogue: 'NPC 对话',
      photoMode: '拍照模式与回放',
      steerLeft: '左转',
      steerRight: '右转',
      accelerate: '加速 / 行走',
      brake: '刹车 / 后退',
      driftJump: '漂移 / 跳跃',
      nitroSprint: '氮气 / 冲刺',
      joystick: '模拟摇杆',
      dpad: '十字键 / 视角 / L1',
      layoutSwitcher: '操作布局切换'
    }
  }
};

function clampScale(val: number): number {
  const clamped = Math.max(HUD_BUTTON_SCALE_MIN, Math.min(HUD_BUTTON_SCALE_MAX, val));
  return Math.round(clamped * 100) / 100;
}

export const HudButtonSizeEditor: React.FC<HudButtonSizeEditorProps> = ({
  scales = {},
  onChange,
  language,
  defaultExpanded = false
}) => {
  const lang = normalizeLanguage(language);
  const copy = EDITOR_COPY[lang];
  const [expanded, setExpanded] = useState<boolean>(defaultExpanded);
  const [activeGroup, setActiveGroup] = useState<ButtonGroupId>('all');

  const modifiedCount = useMemo(
    () =>
      HUD_BUTTON_LIST.filter((b) => {
        const s = scales[b.id];
        return typeof s === 'number' && Math.abs(s - 1) > 0.01;
      }).length,
    [scales]
  );

  const visibleButtons = useMemo(
    () => (activeGroup === 'all' ? HUD_BUTTON_LIST : HUD_BUTTON_LIST.filter((b) => b.group === activeGroup)),
    [activeGroup]
  );

  const setButtonScale = (id: HudButtonId, rawVal: number) => {
    const nextVal = clampScale(rawVal);
    const next: HudButtonScales = { ...scales };
    if (Math.abs(nextVal - 1) <= 0.005) {
      delete next[id];
    } else {
      next[id] = nextVal;
    }
    onChange(next);
  };

  const stepAll = (delta: number) => {
    const next: HudButtonScales = { ...scales };
    for (const btn of visibleButtons) {
      const current = typeof next[btn.id] === 'number' ? next[btn.id]! : 1;
      const updated = clampScale(current + delta);
      if (Math.abs(updated - 1) <= 0.005) {
        delete next[btn.id];
      } else {
        next[btn.id] = updated;
      }
    }
    onChange(next);
  };

  const resetAll = () => {
    onChange({});
  };

  return (
    <div className="bg-zinc-950/90 border border-zinc-800 rounded-xl p-3.5 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#b3893b] shrink-0" />
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-100">
              {copy.title}
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">{copy.subtitle}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-mono text-zinc-400 tabular-nums">
            {modifiedCount > 0 ? `${modifiedCount} ${copy.modifiedBadge}` : copy.defaultBadge}
          </span>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 hover:border-[#b3893b] text-xs font-bold text-zinc-100 flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <span>{expanded ? copy.closeBtn : copy.openBtn}</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5 text-[#b3893b]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#b3893b]" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="flex flex-col gap-3 pt-2 border-t border-zinc-800/80">
          {/* Category Filter Tabs + Global Quick Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1 bg-zinc-900 p-1 rounded-lg border border-zinc-800">
              {(['all', 'top_menu', 'world_actions', 'virtual_controls'] as ButtonGroupId[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setActiveGroup(g)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition whitespace-nowrap ${
                    activeGroup === g
                      ? 'bg-[#b3893b] text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {copy.groups[g]}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => stepAll(-HUD_BUTTON_SCALE_STEP)}
                className="px-2 py-1 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-[11px] font-mono font-bold transition whitespace-nowrap"
              >
                {copy.allMinus}
              </button>
              <button
                type="button"
                onClick={() => stepAll(HUD_BUTTON_SCALE_STEP)}
                className="px-2 py-1 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-[11px] font-mono font-bold transition whitespace-nowrap"
              >
                {copy.allPlus}
              </button>
              {modifiedCount > 0 && (
                <button
                  type="button"
                  onClick={resetAll}
                  className="px-2.5 py-1 rounded-md bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[#d4a954] text-[11px] font-bold flex items-center gap-1 transition whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{copy.resetAll}</span>
                </button>
              )}
            </div>
          </div>

          {/* Individual Button Scale Rows */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
            {visibleButtons.map((btn) => {
              const scale = typeof scales[btn.id] === 'number' ? clampScale(scales[btn.id]!) : 1;
              const pct = Math.round(scale * 100);
              const isModified = Math.abs(scale - 1) > 0.01;
              return (
                <div
                  key={btn.id}
                  className={`flex flex-col gap-1.5 px-3 py-2 rounded-lg border transition ${
                    isModified
                      ? 'bg-zinc-900/95 border-[#b3893b]/70'
                      : 'bg-zinc-900/60 border-zinc-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-zinc-100 truncate">
                        {copy.buttons[btn.id]}
                      </span>
                      {btn.shortcut && (
                        <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                          ({btn.shortcut})
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`text-xs font-mono font-bold tabular-nums ${
                          isModified ? 'text-[#d4a954]' : 'text-zinc-300'
                        }`}
                      >
                        {pct}%
                      </span>
                      {isModified && (
                        <button
                          type="button"
                          onClick={() => setButtonScale(btn.id, 1)}
                          className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-100 transition"
                          title={copy.resetOne}
                          aria-label={copy.resetOne}
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setButtonScale(btn.id, scale - HUD_BUTTON_SCALE_STEP)}
                      disabled={scale <= HUD_BUTTON_SCALE_MIN + 0.001}
                      aria-label={`${copy.decreaseAria}: ${copy.buttons[btn.id]}`}
                      className="w-7 h-7 rounded-md bg-zinc-950 hover:bg-zinc-800 disabled:opacity-40 border border-zinc-700 text-zinc-200 flex items-center justify-center shrink-0 transition"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>

                    <input
                      type="range"
                      min={HUD_BUTTON_SCALE_MIN}
                      max={HUD_BUTTON_SCALE_MAX}
                      step={HUD_BUTTON_SCALE_STEP}
                      value={scale}
                      onChange={(e) => setButtonScale(btn.id, parseFloat(e.target.value))}
                      aria-label={copy.buttons[btn.id]}
                      className="flex-1 accent-[#b3893b] cursor-pointer h-1.5 bg-zinc-800 rounded-lg"
                    />

                    <button
                      type="button"
                      onClick={() => setButtonScale(btn.id, scale + HUD_BUTTON_SCALE_STEP)}
                      disabled={scale >= HUD_BUTTON_SCALE_MAX - 0.001}
                      aria-label={`${copy.increaseAria}: ${copy.buttons[btn.id]}`}
                      className="w-7 h-7 rounded-md bg-zinc-950 hover:bg-zinc-800 disabled:opacity-40 border border-zinc-700 text-zinc-200 flex items-center justify-center shrink-0 transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
