import React from 'react';
import {
  Crosshair,
  Package,
  Fuel,
  Zap,
  Flashlight,
  Coffee,
  Briefcase,
  Radio,
  Map as MapIcon,
  Shield,
  Wrench,
  Lock,
  BatteryCharging,
  BatteryLow,
  Hand,
  Backpack,
  HeartPulse,
  X
} from 'lucide-react';
import { GameTelemetry, DriftEngine } from '../game/threeEngine';
import { INVENTORY_ITEMS } from '../data/gameData';
import { GameLanguage, InventorySlotState } from '../types/game';
import { getInventoryLabel } from '../i18n/translations';
import { audioEngine } from '../audio/audioEngine';

interface InventoryBarProps {
  isOpen: boolean;
  onClose: () => void;
  telemetry: GameTelemetry;
  engineRef: React.MutableRefObject<DriftEngine | null>;
  language: GameLanguage;
  onOpenPhysicalMap: () => void;
  onActionFeedback?: (msg: string) => void;
}

const SLOT_LABEL_KEYS: Record<number, string> = {
  1: 'slot1',
  2: 'slot2',
  3: 'slot3',
  4: 'slot4',
  5: 'slot5',
  6: 'slot6',
  7: 'slot7',
  8: 'slot8',
  9: 'slot9',
  10: 'slot10'
};

function renderItemIcon(itemId: string | null, slotIndex: number, unlocked: boolean) {
  if (!unlocked) return <Lock className="w-4 h-4 text-zinc-600" />;

  switch (itemId) {
    case 'pistol_9mm':
    case 'smg_compact':
    case 'shotgun_tactical':
    case 'carbine_rifle':
      return <Crosshair className="w-5 h-5 text-[#d4a954]" />;
    case 'crowbar_melee':
      return <Wrench className="w-5 h-5 text-red-400/90" />;
    case 'tactical_bag':
      return <Backpack className="w-5 h-5 text-stone-200" />;
    case 'power_bank':
      return <BatteryCharging className="w-5 h-5 text-stone-300" />;
    case 'medkit_pack':
      return <HeartPulse className="w-5 h-5 text-red-400/90" />;
    case 'gas_tank':
      return <Fuel className="w-5 h-5 text-red-400/90" />;
    case 'nitro_tank':
      return <Zap className="w-5 h-5 text-[#d4a954]" />;
    case 'tactical_flashlight':
      return <Flashlight className="w-5 h-5 text-stone-200" />;
    case 'hot_coffee':
      return <Coffee className="w-5 h-5 text-stone-300" />;
    case 'exec_briefcase':
      return <Briefcase className="w-5 h-5 text-stone-300" />;
    case 'police_radio_hand':
      return <Radio className="w-5 h-5 text-zinc-300" />;
    case 'physical_atlas_map':
      return <MapIcon className="w-5 h-5 text-stone-200" />;
    case 'ammo_box':
    case 'silencer_kit':
    case 'holo_scope':
    case 'extended_mag':
      return <Shield className="w-5 h-5 text-[#d4a954]" />;
    default: {
      if (slotIndex === 1 || slotIndex === 7) return <Crosshair className="w-4 h-4 text-zinc-600" />;
      if (slotIndex === 3) return <Fuel className="w-4 h-4 text-zinc-600" />;
      if (slotIndex === 4) return <Zap className="w-4 h-4 text-zinc-600" />;
      if (slotIndex === 5) return <Hand className="w-4 h-4 text-zinc-600" />;
      if (slotIndex === 6) return <MapIcon className="w-4 h-4 text-zinc-600" />;
      if (slotIndex === 8) return <Shield className="w-4 h-4 text-zinc-600" />;
      return <Package className="w-4 h-4 text-zinc-600" />;
    }
  }
}

export const InventoryBar: React.FC<InventoryBarProps> = ({
  isOpen,
  onClose,
  telemetry,
  engineRef,
  language,
  onOpenPhysicalMap,
  onActionFeedback
}) => {
  const inv = telemetry.inventory;
  if (!isOpen || !inv) return null;

  const activeSlotObj = inv.slots.find((s) => s.slotIndex === inv.activeSlot);
  const activeDef = activeSlotObj?.itemId ? INVENTORY_ITEMS[activeSlotObj.itemId] : null;
  const battery = Math.round(telemetry.phoneBattery ?? 100);
  const fuel = Math.round(telemetry.fuelLevel ?? 100);
  const unlockedCount = inv.slots.filter((s) => s.unlocked).length;

  const handleSlotClick = (slot: InventorySlotState) => {
    if (!slot.unlocked || !engineRef.current) return;
    audioEngine.playPhoneBeep();
    if (inv.activeSlot === slot.slotIndex && slot.itemId) {
      const res = engineRef.current.useInventorySlot(slot.slotIndex);
      if (res.openPhysicalMap) {
        onClose();
        onOpenPhysicalMap();
      } else if (res.message) {
        onActionFeedback?.(res.message);
      }
    } else {
      engineRef.current.selectInventorySlot(slot.slotIndex);
      if (slot.slotIndex === 6 && slot.itemId === 'physical_atlas_map') {
        onClose();
        onOpenPhysicalMap();
      }
    }
  };

  const handleUseOrFire = () => {
    if (!engineRef.current) return;
    const res = engineRef.current.useActiveInventorySlotOrFire();
    if (res.openPhysicalMap) {
      onClose();
      onOpenPhysicalMap();
    } else if (res.message) {
      onActionFeedback?.(res.message);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 pointer-events-auto"
      onClick={() => {
        audioEngine.playPhoneBeep();
        onClose();
      }}
    >
      <div
        className="w-full max-w-[780px] bg-zinc-950/95 border border-zinc-700 rounded-2xl shadow-[0_24px_70px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Inventory Modal Header with Explicit Exit Button */}
        <div className="px-4 py-3 bg-zinc-900/95 border-b border-zinc-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-zinc-900 border border-zinc-700 flex items-center justify-center text-[#d4a954] shrink-0">
              <Backpack className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-bold text-zinc-100 tracking-wide">
                  {getInventoryLabel('inventory', language)}
                </h2>
                <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-zinc-800 text-stone-200 border border-zinc-700 tabular-nums">
                  {unlockedCount} {getInventoryLabel('spaces', language)}
                </span>
                {inv.bagUnlocked && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-stone-200 bg-zinc-800 border border-zinc-600 px-2 py-0.5 rounded">
                    <Backpack className="w-3 h-3 text-[#d4a954]" /> +2
                  </span>
                )}
              </div>
              <p className="text-[11px] text-zinc-400 truncate">
                Clique em um espaço para selecionar ou use novamente para equipar/consumir
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              audioEngine.playPhoneBeep();
              onClose();
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-900/90 hover:bg-red-800 text-zinc-100 text-xs font-bold border border-red-700/70 shadow transition active:scale-95 shrink-0"
          >
            <X className="w-4 h-4" />
            <span>{getInventoryLabel('exitInventory', language)} (I)</span>
          </button>
        </div>

        {/* Resource Telemetry + Active Item Quick Action Bar */}
        <div className="w-full flex flex-wrap items-center justify-between gap-2 bg-zinc-900/60 border-b border-zinc-800/80 px-4 py-2 text-xs">
          <div className="flex items-center gap-3 tabular-nums flex-wrap">
            {/* Phone Battery Gauge */}
            <div className="flex items-center gap-1.5" title={getInventoryLabel('battery', language)}>
              {battery <= 15 ? (
                <BatteryLow className="w-4 h-4 text-red-400" />
              ) : (
                <BatteryCharging className={`w-4 h-4 ${battery <= 35 ? 'text-[#d4a954]' : 'text-stone-300'}`} />
              )}
              <span className="text-zinc-400 font-semibold">{getInventoryLabel('battery', language)}:</span>
              <span className={`font-mono font-bold ${battery <= 15 ? 'text-red-400' : battery <= 35 ? 'text-[#d4a954]' : 'text-zinc-100'}`}>
                {battery}%
              </span>
            </div>

            <span className="text-zinc-700">|</span>

            {/* Fuel Gauge */}
            <div className="flex items-center gap-1.5" title={getInventoryLabel('fuel', language)}>
              <Fuel className={`w-4 h-4 ${fuel <= 20 ? 'text-red-400' : 'text-stone-300'}`} />
              <span className="text-zinc-400 font-semibold">{getInventoryLabel('fuel', language)}:</span>
              <span className={`font-mono font-bold ${fuel <= 20 ? 'text-red-400' : 'text-zinc-100'}`}>
                {fuel}%
              </span>
            </div>

            <span className="text-zinc-700">|</span>

            {/* Ammo & Mods */}
            <div className="flex items-center gap-1.5">
              <Crosshair className="w-4 h-4 text-[#d4a954]" />
              <span className="text-zinc-400 font-semibold">{getInventoryLabel('ammo', language)}:</span>
              <span className="font-mono font-bold text-stone-200">{inv.ammoCount}</span>
              {inv.hasSilencer && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-200 border border-zinc-700">SIL</span>}
              {inv.hasScope && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-zinc-800 text-[#d4a954] border border-zinc-700">MIRA</span>}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleUseOrFire}
              className="px-3 py-1.5 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 font-bold text-xs shadow transition active:scale-95"
              title={activeDef ? activeDef.name : getInventoryLabel('useItem', language)}
            >
              {activeDef && (activeDef.slotCategory === 'weapon_primary' || activeDef.slotCategory === 'weapon_secondary')
                ? getInventoryLabel('fireWeapon', language)
                : `${getInventoryLabel('useItem', language)} [V]`}
            </button>

            <button
              type="button"
              onClick={() => {
                audioEngine.playPhoneBeep();
                onClose();
                onOpenPhysicalMap();
              }}
              className="px-3 py-1.5 rounded-lg bg-stone-200 hover:bg-stone-100 text-zinc-950 font-bold text-xs border border-stone-300 transition active:scale-95"
              title={getInventoryLabel('openPhysicalMap', language)}
            >
              {getInventoryLabel('slot6', language)} [N]
            </button>
          </div>
        </div>

        {/* 8-Slot (+2 Bag Expansion) Grid */}
        <div className="p-4 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {inv.slots.map((slot) => {
            const def = slot.itemId ? INVENTORY_ITEMS[slot.itemId] : null;
            const isSelected = inv.activeSlot === slot.slotIndex;
            const slotTitle = getInventoryLabel(SLOT_LABEL_KEYS[slot.slotIndex] ?? 'slot2', language);
            return (
              <button
                key={slot.slotIndex}
                type="button"
                disabled={!slot.unlocked}
                onClick={() => handleSlotClick(slot)}
                title={
                  !slot.unlocked
                    ? getInventoryLabel('bagLocked', language)
                    : def
                    ? `${slotTitle}: ${def.name} (${def.description})`
                    : slotTitle
                }
                className={`relative flex flex-col items-center justify-between p-2.5 rounded-xl border text-left transition min-h-[78px] ${
                  !slot.unlocked
                    ? 'bg-zinc-900/40 border-zinc-800/60 opacity-50 cursor-not-allowed'
                    : isSelected
                    ? 'bg-zinc-900 border-[#b3893b] shadow-[0_0_0_1px_rgba(179,137,59,0.4)]'
                    : 'bg-zinc-900/90 border-zinc-800 hover:border-zinc-600'
                }`}
              >
                <div className="w-full flex items-center justify-between text-[10px] font-mono leading-none">
                  <span className={isSelected ? 'text-[#d4a954] font-bold' : 'text-zinc-500'}>
                    #{slot.slotIndex} · {slotTitle}
                  </span>
                  {slot.quantity > 1 && (
                    <span className="text-stone-200 font-bold tabular-nums">x{slot.quantity}</span>
                  )}
                </div>

                <div className="my-1.5 flex items-center justify-center">
                  {renderItemIcon(slot.itemId, slot.slotIndex, slot.unlocked)}
                </div>

                <span
                  className={`w-full text-center text-[11px] font-semibold truncate leading-tight ${
                    def ? 'text-zinc-100' : 'text-zinc-500'
                  }`}
                >
                  {def ? def.shortName : !slot.unlocked ? 'Bloqueado' : 'Vazio'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Item Detail Footer */}
        <div className="px-4 py-2.5 bg-zinc-900/80 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="min-w-0 flex-1">
            {activeDef ? (
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                <span className="font-bold text-[#d4a954] shrink-0">
                  Slot {inv.activeSlot} — {activeDef.name}:
                </span>
                <span className="text-zinc-300 truncate">{activeDef.description}</span>
              </div>
            ) : (
              <span className="text-zinc-400">
                Slot {inv.activeSlot} ({getInventoryLabel(SLOT_LABEL_KEYS[inv.activeSlot] ?? 'slot2', language)}) — Nenhum item neste espaço.
              </span>
            )}
          </div>
          <span className="text-[11px] text-zinc-500 font-mono shrink-0">
            Atalhos: [I] Fechar · [Q] Trocar Slot · [V] Usar/Atirar
          </span>
        </div>
      </div>
    </div>
  );
};
