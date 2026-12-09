import React, { useState, useMemo } from 'react';
import { ArrowLeft, Check, Lock, Wrench, Palette, Zap } from 'lucide-react';
import { Vehicle, PlayerProfile, GameLanguage, VehicleCategory } from '../types/game';
import { normalizeLanguage, t } from '../i18n/translations';

interface GarageScreenProps {
  vehicles: Vehicle[];
  profile: PlayerProfile;
  onBack: () => void;
  onSelectCar: (carId: string) => void;
  onUnlockCar: (carId: string) => void;
  onUpgradeCar: (carId: string, upgradeType: 'engine' | 'handling' | 'nitro' | 'armor') => void;
  onUpdateColors: (carId: string, color: string, neonColor: string, neonEnabled: boolean) => void;
}

type GarageFilter = 'all' | 'cars' | 'motorcycle' | 'bicycle' | 'skateboard';

const COLOR_OPTIONS = ['#E5A93C', '#991B1B', '#3F3F46', '#1E3A5F', '#14532D', '#D97706', '#09090B', '#E4E4E7'];
const NEON_OPTIONS = ['#E5A93C', '#FFFFFF', '#D4D4D8', '#38BDF8', '#EF4444', '#10B981'];

const GARAGE_UI: Record<
  GameLanguage,
  {
    fleet: string;
    topSpeed: string;
    accel: string;
    braking: string;
    chassisPaint: string;
    underglow: string;
    mechUpgrades: string;
    turboEngine: string;
    driftSusp: string;
    nitroKit: string;
    chassisArmor: string;
    level: string;
    repLevelLabel: string;
    reqLevelShort: string;
    reqLevelFull: (req: number, cur: number) => string;
    insufficientCash: string;
    filters: Record<GarageFilter, string>;
    categories: Record<VehicleCategory, string>;
  }
> = {
  pt: {
    fleet: 'Frota Disponível',
    topSpeed: 'Velocidade Máx',
    accel: 'Aceleração',
    braking: 'Frenagem',
    chassisPaint: 'Pintura do Chassi',
    underglow: 'Iluminação Sob Chassi',
    mechUpgrades: 'Melhorias Mecânicas',
    turboEngine: 'Motor / Impulso',
    driftSusp: 'Suspensão & Controle',
    nitroKit: 'Kit Nitro / Fôlego',
    chassisArmor: 'Estrutura / Blindagem',
    level: 'Nível',
    repLevelLabel: 'Seu Nível REP',
    reqLevelShort: 'NV',
    reqLevelFull: (req, cur) => `Requer Nível ${req} (Atual: ${cur})`,
    insufficientCash: 'Saldo insuficiente',
    filters: {
      all: 'Todos',
      cars: 'Carros',
      motorcycle: 'Motos',
      bicycle: 'Bikes',
      skateboard: 'Skates'
    },
    categories: {
      jdm: 'Carro · JDM',
      muscle: 'Carro · Muscle',
      super: 'Carro · Super',
      police: 'Carro · Tático',
      motorcycle: 'Motocicleta',
      bicycle: 'Bicicleta',
      skateboard: 'Skate'
    }
  },
  en: {
    fleet: 'Available Fleet',
    topSpeed: 'Top Speed',
    accel: 'Acceleration',
    braking: 'Braking',
    chassisPaint: 'Chassis Paint',
    underglow: 'Underglow Lighting',
    mechUpgrades: 'Mechanical Upgrades',
    turboEngine: 'Engine / Drive',
    driftSusp: 'Suspension & Grip',
    nitroKit: 'Boost / Nitro Kit',
    chassisArmor: 'Frame / Armor',
    level: 'Level',
    repLevelLabel: 'Your REP Level',
    reqLevelShort: 'LVL',
    reqLevelFull: (req, cur) => `Requires Level ${req} (Current: ${cur})`,
    insufficientCash: 'Insufficient cash',
    filters: {
      all: 'All',
      cars: 'Cars',
      motorcycle: 'Motorcycles',
      bicycle: 'Bicycles',
      skateboard: 'Skateboards'
    },
    categories: {
      jdm: 'Car · JDM',
      muscle: 'Car · Muscle',
      super: 'Car · Super',
      police: 'Car · Interceptor',
      motorcycle: 'Motorcycle',
      bicycle: 'Bicycle',
      skateboard: 'Skateboard'
    }
  },
  es: {
    fleet: 'Flota Disponible',
    topSpeed: 'Velocidad Máx',
    accel: 'Aceleración',
    braking: 'Frenado',
    chassisPaint: 'Pintura del Chasis',
    underglow: 'Luz Bajo Chasis',
    mechUpgrades: 'Mejoras Mecánicas',
    turboEngine: 'Motor / Tracción',
    driftSusp: 'Suspensión y Agarre',
    nitroKit: 'Kit Nitro / Impulso',
    chassisArmor: 'Estructura / Blindaje',
    level: 'Nivel',
    repLevelLabel: 'Tu Nivel REP',
    reqLevelShort: 'NV',
    reqLevelFull: (req, cur) => `Requiere Nivel ${req} (Actual: ${cur})`,
    insufficientCash: 'Saldo insuficiente',
    filters: {
      all: 'Todos',
      cars: 'Coches',
      motorcycle: 'Motos',
      bicycle: 'Bicis',
      skateboard: 'Skates'
    },
    categories: {
      jdm: 'Coche · JDM',
      muscle: 'Coche · Muscle',
      super: 'Coche · Super',
      police: 'Coche · Táctico',
      motorcycle: 'Motocicleta',
      bicycle: 'Bicicleta',
      skateboard: 'Skate'
    }
  },
  ko: {
    fleet: '보유 가능 차량',
    topSpeed: '최고 속도',
    accel: '가속력',
    braking: '제동력',
    chassisPaint: '차체 도색',
    underglow: '하부 네온 조명',
    mechUpgrades: '기계 업그레이드',
    turboEngine: '엔진 / 구동',
    driftSusp: '서스펜션 / 접지력',
    nitroKit: '부스트 / 니트로',
    chassisArmor: '프레임 / 장갑',
    level: '레벨',
    repLevelLabel: '내 REP 레벨',
    reqLevelShort: 'LV',
    reqLevelFull: (req, cur) => `레벨 ${req} 필요 (현재: ${cur})`,
    insufficientCash: '자금 부족',
    filters: {
      all: '전체',
      cars: '자동차',
      motorcycle: '오토바이',
      bicycle: '자전거',
      skateboard: '스케이트'
    },
    categories: {
      jdm: '자동차 · JDM',
      muscle: '자동차 · 머슬',
      super: '자동차 · 슈퍼카',
      police: '자동차 · 경찰차',
      motorcycle: '오토바이',
      bicycle: '자전거',
      skateboard: '스케이트보드'
    }
  },
  zh: {
    fleet: '可用载具',
    topSpeed: '最高时速',
    accel: '加速性能',
    braking: '制动性能',
    chassisPaint: '车身涂装',
    underglow: '底盘灯光',
    mechUpgrades: '机械改装',
    turboEngine: '引擎 / 驱动',
    driftSusp: '悬挂与抓地力',
    nitroKit: '氮气 / 推进套件',
    chassisArmor: '车架 / 装甲',
    level: '等级',
    repLevelLabel: '当前声望等级',
    reqLevelShort: 'LV',
    reqLevelFull: (req, cur) => `需要等级 ${req}（当前：${cur}）`,
    insufficientCash: '资金不足',
    filters: {
      all: '全部',
      cars: '汽车',
      motorcycle: '摩托',
      bicycle: '自行车',
      skateboard: '滑板'
    },
    categories: {
      jdm: '汽车 · JDM',
      muscle: '汽车 · 肌肉车',
      super: '汽车 · 超跑',
      police: '汽车 · 战术警车',
      motorcycle: '摩托车',
      bicycle: '自行车',
      skateboard: '滑板'
    }
  }
};

function matchesFilter(cat: VehicleCategory, filter: GarageFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'cars') {
    return cat === 'jdm' || cat === 'muscle' || cat === 'super' || cat === 'police';
  }
  return cat === filter;
}

export const GarageScreen: React.FC<GarageScreenProps> = ({
  vehicles,
  profile,
  onBack,
  onSelectCar,
  onUnlockCar,
  onUpgradeCar,
  onUpdateColors
}) => {
  const [selectedTabCarId, setSelectedTabCarId] = useState(profile.selectedCarId);
  const [activeFilter, setActiveFilter] = useState<GarageFilter>('all');
  const lang = normalizeLanguage(profile.language);
  const ui = GARAGE_UI[lang];

  const filteredVehicles = useMemo(
    () => vehicles.filter((v) => matchesFilter(v.category, activeFilter)),
    [vehicles, activeFilter]
  );

  const activeCar =
    vehicles.find((v) => v.id === selectedTabCarId) ||
    filteredVehicles[0] ||
    vehicles[0];

  const requiredLevel = activeCar.requiredLevel ?? 1;
  const hasRequiredLevel = profile.repLevel >= requiredLevel;
  const hasEnoughCash = profile.cash >= activeCar.price;
  const canPurchase = !activeCar.unlocked && hasRequiredLevel && hasEnoughCash;

  const filterKeys: GarageFilter[] = ['all', 'cars', 'motorcycle', 'bicycle', 'skateboard'];

  return (
    <div className="w-full h-full min-h-screen bg-zinc-950 text-zinc-100 flex flex-col p-4 sm:p-6 overflow-y-auto">
      <header className="max-w-5xl mx-auto w-full flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-[#b3893b] text-zinc-200 hover:text-[#b3893b] transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-zinc-50">
              {t(lang, 'garage.title')}
            </h1>
            <p className="text-xs text-zinc-400">{t(lang, 'garage.subtitle')}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="bg-zinc-900 border border-zinc-800 px-3.5 py-1.5 rounded-lg text-right">
            <span className="text-[10px] text-zinc-500 block font-bold uppercase tracking-wider">
              {ui.repLevelLabel}
            </span>
            <span className="text-sm font-mono font-bold text-zinc-100 tabular-nums">
              {ui.reqLevelShort} {profile.repLevel}
            </span>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 px-4 py-1.5 rounded-lg text-right">
            <span className="text-[10px] text-zinc-500 block font-bold uppercase tracking-wider">
              {t(lang, 'common.cash')}
            </span>
            <span className="text-sm font-mono font-bold text-[#b3893b] tabular-nums">
              ${profile.cash.toLocaleString()}
            </span>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto w-full grid grid-cols-1 md:grid-cols-12 gap-6 my-6">
        <div className="md:col-span-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold text-[#b3893b] uppercase tracking-wider">{ui.fleet}</h2>
            <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
              {filteredVehicles.filter((v) => v.unlocked).length}/{filteredVehicles.length}
            </span>
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {filterKeys.map((fk) => {
              const active = activeFilter === fk;
              return (
                <button
                  key={fk}
                  onClick={() => {
                    setActiveFilter(fk);
                    const first = vehicles.find((v) => matchesFilter(v.category, fk));
                    if (first && !matchesFilter(activeCar.category, fk)) {
                      setSelectedTabCarId(first.id);
                    }
                  }}
                  className={`py-2 px-1 rounded-lg border text-[11px] font-bold truncate transition ${
                    active
                      ? 'bg-zinc-900 border-[#b3893b] text-[#b3893b]'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                  }`}
                >
                  {ui.filters[fk]}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 max-h-[540px] overflow-y-auto pr-1">
            {filteredVehicles.map((car) => {
              const isEquipped = car.id === profile.selectedCarId;
              const isViewing = car.id === activeCar.id;
              const carReqLevel = car.requiredLevel ?? 1;
              const levelMet = profile.repLevel >= carReqLevel;
              return (
                <button
                  key={car.id}
                  onClick={() => setSelectedTabCarId(car.id)}
                  className={`p-3.5 rounded-lg border text-left transition flex items-center justify-between gap-2 ${
                    isViewing
                      ? 'bg-zinc-900 border-[#b3893b]'
                      : 'bg-zinc-950 border-zinc-800 hover:border-zinc-600'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-zinc-100 truncate">{car.name}</span>
                      {isEquipped && (
                        <span className="text-[10px] font-mono text-[#b3893b] font-bold uppercase shrink-0">
                          · {t(lang, 'garage.selected')}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono tabular-nums mt-0.5">
                      <span>{ui.categories[car.category]}</span>
                      <span>·</span>
                      <span>
                        {car.topSpeed} {t(lang, 'hud.speedUnit')}
                      </span>
                      {!car.unlocked && (
                        <>
                          <span>·</span>
                          <span className={levelMet ? 'text-zinc-300' : 'text-red-400 font-semibold'}>
                            {ui.reqLevelShort} {carReqLevel}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!car.unlocked && (
                      <span className="text-[11px] font-mono text-zinc-400 flex items-center gap-1">
                        {!levelMet && <Lock className="w-3.5 h-3.5 text-red-400" />}
                        ${car.price.toLocaleString()}
                      </span>
                    )}
                    <div
                      className="w-4 h-4 rounded-sm border border-zinc-700"
                      style={{ backgroundColor: car.color }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="md:col-span-7 flex flex-col gap-5">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#b3893b] uppercase tracking-widest">
                    {ui.categories[activeCar.category]}
                  </span>
                  <span className="text-zinc-600">·</span>
                  <span
                    className={`text-xs font-mono font-bold flex items-center gap-1 ${
                      hasRequiredLevel ? 'text-zinc-300' : 'text-red-400'
                    }`}
                  >
                    {!activeCar.unlocked && !hasRequiredLevel && <Lock className="w-3.5 h-3.5" />}
                    {ui.reqLevelShort} {requiredLevel}
                  </span>
                </div>
                <h2 className="font-display text-3xl font-bold uppercase text-zinc-50 mt-0.5">
                  {activeCar.name}
                </h2>
              </div>

              {activeCar.unlocked ? (
                activeCar.id === profile.selectedCarId ? (
                  <span className="flex items-center gap-1.5 text-xs font-bold text-[#b3893b] bg-zinc-950 px-3 py-1.5 rounded-lg border border-[#b3893b]/50">
                    <Check className="w-4 h-4" /> {t(lang, 'garage.selected')}
                  </span>
                ) : (
                  <button
                    onClick={() => onSelectCar(activeCar.id)}
                    className="bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 font-bold text-xs px-4 py-2 rounded-lg transition"
                  >
                    {t(lang, 'garage.select')}
                  </button>
                )
              ) : (
                <div className="flex flex-col items-end gap-1">
                  <button
                    onClick={() => onUnlockCar(activeCar.id)}
                    disabled={!canPurchase}
                    className={`font-bold text-xs px-5 py-2.5 rounded-lg transition font-mono tabular-nums flex items-center gap-1.5 ${
                      canPurchase
                        ? 'bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 cursor-pointer'
                        : 'bg-zinc-800 text-zinc-500 cursor-not-allowed border border-zinc-700'
                    }`}
                  >
                    {!hasRequiredLevel && <Lock className="w-3.5 h-3.5 text-red-400" />}
                    {t(lang, 'garage.buy')} · ${activeCar.price.toLocaleString()}
                  </button>
                  {!hasRequiredLevel && (
                    <span className="text-[11px] font-mono text-red-400 font-semibold">
                      {ui.reqLevelFull(requiredLevel, profile.repLevel)}
                    </span>
                  )}
                  {hasRequiredLevel && !hasEnoughCash && (
                    <span className="text-[11px] font-mono text-zinc-400">
                      {ui.insufficientCash}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-4 gap-3 my-5">
              <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800">
                <span className="text-[10px] text-zinc-500 uppercase font-semibold block">{ui.topSpeed}</span>
                <span className="text-base font-mono font-bold text-zinc-100 tabular-nums">
                  {activeCar.topSpeed} KM/H
                </span>
              </div>
              <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800">
                <span className="text-[10px] text-zinc-500 uppercase font-semibold block">{ui.accel}</span>
                <span className="text-base font-mono font-bold text-zinc-100 tabular-nums">
                  {activeCar.acceleration}%
                </span>
              </div>
              <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800">
                <span className="text-[10px] text-zinc-500 uppercase font-semibold block">
                  {t(lang, 'garage.handling')}
                </span>
                <span className="text-base font-mono font-bold text-[#b3893b] tabular-nums">
                  {activeCar.handling}%
                </span>
              </div>
              <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800">
                <span className="text-[10px] text-zinc-500 uppercase font-semibold block">{ui.braking}</span>
                <span className="text-base font-mono font-bold text-zinc-100 tabular-nums">
                  {activeCar.braking}%
                </span>
              </div>
            </div>

            {activeCar.unlocked && (
              <div className="flex flex-col gap-4 pt-4 border-t border-zinc-800">
                <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                  <Palette className="w-4 h-4 text-[#b3893b]" /> {ui.chassisPaint}
                </h3>
                <div className="flex flex-wrap gap-2.5">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      key={c}
                      onClick={() => onUpdateColors(activeCar.id, c, activeCar.neonColor, activeCar.neonEnabled)}
                      className={`w-8 h-8 rounded-md border-2 transition ${
                        activeCar.color === c ? 'border-[#b3893b] scale-105' : 'border-zinc-700'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between mt-1">
                  <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                    <Zap className="w-4 h-4 text-[#b3893b]" /> {ui.underglow}
                  </h3>
                  <button
                    onClick={() =>
                      onUpdateColors(activeCar.id, activeCar.color, activeCar.neonColor, !activeCar.neonEnabled)
                    }
                    className={`text-xs font-bold px-3 py-1 rounded-md border transition ${
                      activeCar.neonEnabled
                        ? 'bg-zinc-950 text-[#b3893b] border-[#b3893b]'
                        : 'bg-zinc-950 text-zinc-500 border-zinc-800'
                    }`}
                  >
                    {activeCar.neonEnabled ? t(lang, 'common.on').toUpperCase() : t(lang, 'common.off').toUpperCase()}
                  </button>
                </div>

                {activeCar.neonEnabled && (
                  <div className="flex flex-wrap gap-2.5">
                    {NEON_OPTIONS.map((nc) => (
                      <button
                        key={nc}
                        onClick={() => onUpdateColors(activeCar.id, activeCar.color, nc, true)}
                        className={`w-7 h-7 rounded-md border-2 transition ${
                          activeCar.neonColor === nc ? 'border-[#b3893b] scale-105' : 'border-zinc-800'
                        }`}
                        style={{ backgroundColor: nc }}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeCar.unlocked && (
              <div className="flex flex-col gap-3 mt-6 pt-4 border-t border-zinc-800">
                <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-[#b3893b]" /> {ui.mechUpgrades}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-zinc-100 block">{ui.turboEngine}</span>
                      <span className="text-[10px] font-mono text-[#b3893b] tabular-nums">
                        {ui.level} {activeCar.levelEngine} / 5
                      </span>
                    </div>
                    {activeCar.levelEngine < 5 ? (
                      <button
                        onClick={() => onUpgradeCar(activeCar.id, 'engine')}
                        disabled={profile.cash < activeCar.levelEngine * 8000}
                        className="text-[11px] font-mono font-bold px-3 py-1.5 rounded-md bg-stone-200 hover:bg-white text-zinc-950 disabled:bg-zinc-800 disabled:text-zinc-600 transition tabular-nums"
                      >
                        ${(activeCar.levelEngine * 8000).toLocaleString()}
                      </button>
                    ) : (
                      <span className="text-[10px] font-mono font-bold text-[#b3893b]">{t(lang, 'garage.maxed')}</span>
                    )}
                  </div>

                  <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-zinc-100 block">{ui.driftSusp}</span>
                      <span className="text-[10px] font-mono text-[#b3893b] tabular-nums">
                        {ui.level} {activeCar.levelHandling} / 5
                      </span>
                    </div>
                    {activeCar.levelHandling < 5 ? (
                      <button
                        onClick={() => onUpgradeCar(activeCar.id, 'handling')}
                        disabled={profile.cash < activeCar.levelHandling * 6000}
                        className="text-[11px] font-mono font-bold px-3 py-1.5 rounded-md bg-stone-200 hover:bg-white text-zinc-950 disabled:bg-zinc-800 disabled:text-zinc-600 transition tabular-nums"
                      >
                        ${(activeCar.levelHandling * 6000).toLocaleString()}
                      </button>
                    ) : (
                      <span className="text-[10px] font-mono font-bold text-[#b3893b]">{t(lang, 'garage.maxed')}</span>
                    )}
                  </div>

                  <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-zinc-100 block">{ui.nitroKit}</span>
                      <span className="text-[10px] font-mono text-zinc-400 tabular-nums">
                        {ui.level} {activeCar.levelNitro} / 5
                      </span>
                    </div>
                    {activeCar.levelNitro < 5 ? (
                      <button
                        onClick={() => onUpgradeCar(activeCar.id, 'nitro')}
                        disabled={profile.cash < activeCar.levelNitro * 7000}
                        className="text-[11px] font-mono font-bold px-3 py-1.5 rounded-md bg-zinc-100 hover:bg-white text-zinc-950 disabled:bg-zinc-800 disabled:text-zinc-600 transition tabular-nums"
                      >
                        ${(activeCar.levelNitro * 7000).toLocaleString()}
                      </button>
                    ) : (
                      <span className="text-[10px] font-mono font-bold text-[#b3893b]">{t(lang, 'garage.maxed')}</span>
                    )}
                  </div>

                  <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-zinc-100 block">{ui.chassisArmor}</span>
                      <span className="text-[10px] font-mono text-zinc-400 tabular-nums">
                        {ui.level} {activeCar.levelArmor} / 5
                      </span>
                    </div>
                    {activeCar.levelArmor < 5 ? (
                      <button
                        onClick={() => onUpgradeCar(activeCar.id, 'armor')}
                        disabled={profile.cash < activeCar.levelArmor * 9000}
                        className="text-[11px] font-mono font-bold px-3 py-1.5 rounded-md bg-zinc-100 hover:bg-white text-zinc-950 disabled:bg-zinc-800 disabled:text-zinc-600 transition tabular-nums"
                      >
                        ${(activeCar.levelArmor * 9000).toLocaleString()}
                      </button>
                    ) : (
                      <span className="text-[10px] font-mono font-bold text-[#b3893b]">{t(lang, 'garage.maxed')}</span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
