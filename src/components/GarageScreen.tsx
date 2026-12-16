import React, { useState, useMemo, useEffect } from 'react';
import {
  ArrowLeft,
  Check,
  Lock,
  Wrench,
  Palette,
  Zap,
  Layers,
  Sparkles,
  UserCog,
  Car,
  Shuffle,
  CheckCircle2
} from 'lucide-react';
import {
  Vehicle,
  PlayerProfile,
  GameLanguage,
  VehicleCategory,
  PaintFinishId,
  VinylPatternId,
  DecalId,
  SpoilerStyleId,
  WheelFinishId,
  CharacterProfileConfig
} from '../types/game';
import {
  CHARACTER_OPTIONS,
  DEFAULT_CHARACTER,
  GARAGE_CUSTOMIZATION_OPTIONS
} from '../data/gameData';
import { normalizeLanguage, t } from '../i18n/translations';
import { GarageVehiclePreview3D } from './GarageVehiclePreview3D';
import { CharacterPreviewSvg } from './CharacterPreviewSvg';

interface GarageScreenProps {
  vehicles: Vehicle[];
  profile: PlayerProfile;
  onBack: () => void;
  onSelectCar: (carId: string) => void;
  onUnlockCar: (carId: string) => void;
  onUpgradeCar: (carId: string, upgradeType: 'engine' | 'handling' | 'nitro' | 'armor') => void;
  onUpdateColors: (carId: string, color: string, neonColor: string, neonEnabled: boolean) => void;
  onUpdateVehicleCustomization?: (carId: string, patch: Partial<Vehicle>) => void;
  onUpdateProfile?: (updates: Partial<PlayerProfile>) => void;
}

type GarageFilter = 'all' | 'cars' | 'motorcycle' | 'bicycle' | 'skateboard';
type WorkshopMode = 'vehicles' | 'pilot';
type VehicleTuningTab = 'paint' | 'livery' | 'aero' | 'mechanics';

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
    categories: Partial<Record<VehicleCategory, string>> & Record<string, string>;
    modeVehicles: string;
    modePilot: string;
    tabPaint: string;
    tabLivery: string;
    tabAero: string;
    tabMechanics: string;
    paintFinish: string;
    vinylPattern: string;
    vinylColor: string;
    decalLabel: string;
    decalColor: string;
    customTagLabel: string;
    spoilerLabel: string;
    wheelFinishLabel: string;
  }
> = {
  pt: {
    fleet: 'Frota Disponível',
    topSpeed: 'Velocidade Máx',
    accel: 'Aceleração',
    braking: 'Frenagem',
    chassisPaint: 'Cor Base do Chassi',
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
      skateboard: 'Skate',
      classic_90s: 'Clássico 90s',
      modern_2010s: 'Moderno 2010+',
      suv_lifted: 'SUV Suspensão Alta',
      monster_truck: 'Monster Truck',
      garbage_truck: 'Coletor de Lixo',
      fire_truck: 'Bombeiros',
      ambulance: 'Ambulância',
      moving_truck: 'Caminhão Mudança',
      heavy_cargo: 'Carga Pesada'
    },
    modeVehicles: 'Veículos',
    modePilot: 'Piloto (Carreira)',
    tabPaint: 'Pintura',
    tabLivery: 'Vinis & Decalques',
    tabAero: 'Aerofólio & Rodas',
    tabMechanics: 'Mecânica',
    paintFinish: 'Acabamento de Pintura',
    vinylPattern: 'Padrão de Vinil',
    vinylColor: 'Cor do Vinil',
    decalLabel: 'Decalque / Brasão',
    decalColor: 'Cor do Decalque',
    customTagLabel: 'Número / Tag na Lataria (máx. 6)',
    spoilerLabel: 'Aerofólio Customizado',
    wheelFinishLabel: 'Acabamento das Rodas'
  },
  en: {
    fleet: 'Available Fleet',
    topSpeed: 'Top Speed',
    accel: 'Acceleration',
    braking: 'Braking',
    chassisPaint: 'Base Chassis Paint',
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
      skateboard: 'Skateboard',
      classic_90s: '90s Classic',
      modern_2010s: '2010+ Modern',
      suv_lifted: 'Lifted SUV',
      monster_truck: 'Monster Truck',
      garbage_truck: 'Garbage Truck',
      fire_truck: 'Fire Truck',
      ambulance: 'Ambulance',
      moving_truck: 'Moving Truck',
      heavy_cargo: 'Heavy Cargo'
    },
    modeVehicles: 'Vehicles',
    modePilot: 'Driver (Career)',
    tabPaint: 'Paint & Finish',
    tabLivery: 'Vinyls & Decals',
    tabAero: 'Spoilers & Wheels',
    tabMechanics: 'Mechanics',
    paintFinish: 'Paint Finish',
    vinylPattern: 'Vinyl Pattern',
    vinylColor: 'Vinyl Color',
    decalLabel: 'Decal / Crest',
    decalColor: 'Decal Color',
    customTagLabel: 'Body Number / Tag (max 6)',
    spoilerLabel: 'Custom Spoiler',
    wheelFinishLabel: 'Wheel Finish'
  },
  es: {
    fleet: 'Flota Disponible',
    topSpeed: 'Velocidad Máx',
    accel: 'Aceleración',
    braking: 'Frenado',
    chassisPaint: 'Color Base del Chasis',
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
      skateboard: 'Skate',
      classic_90s: 'Clásico 90s',
      modern_2010s: 'Moderno 2010+',
      suv_lifted: 'SUV Suspensión Alta',
      monster_truck: 'Monster Truck',
      garbage_truck: 'Camión Basura',
      fire_truck: 'Bomberos',
      ambulance: 'Ambulancia',
      moving_truck: 'Camión Mudanza',
      heavy_cargo: 'Carga Pesada'
    },
    modeVehicles: 'Vehículos',
    modePilot: 'Piloto (Carrera)',
    tabPaint: 'Pintura',
    tabLivery: 'Vinilos y Calcomanías',
    tabAero: 'Alerón y Ruedas',
    tabMechanics: 'Mecánica',
    paintFinish: 'Acabado de Pintura',
    vinylPattern: 'Diseño de Vinilo',
    vinylColor: 'Color de Vinilo',
    decalLabel: 'Calcomanía / Emblema',
    decalColor: 'Color de Calcomanía',
    customTagLabel: 'Número / Etiqueta (máx. 6)',
    spoilerLabel: 'Alerón Personalizado',
    wheelFinishLabel: 'Acabado de Llantas'
  },
  ko: {
    fleet: '보유 가능 차량',
    topSpeed: '최고 속도',
    accel: '가속력',
    braking: '제동력',
    chassisPaint: '차체 기본 색상',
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
    },
    modeVehicles: '차량',
    modePilot: '드라이버 (커리어)',
    tabPaint: '도색 / 마감',
    tabLivery: '비닐 / 데칼',
    tabAero: '스포일러 / 휠',
    tabMechanics: '기계 개조',
    paintFinish: '도색 질감',
    vinylPattern: '비닐 패턴',
    vinylColor: '비닐 색상',
    decalLabel: '데칼 / 엠블럼',
    decalColor: '데칼 색상',
    customTagLabel: '차체 번호 / 태그 (최대 6자)',
    spoilerLabel: '커스텀 리어 스포일러',
    wheelFinishLabel: '휠 마감'
  },
  zh: {
    fleet: '可用载具',
    topSpeed: '最高时速',
    accel: '加速性能',
    braking: '制动性能',
    chassisPaint: '车身基础颜色',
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
    },
    modeVehicles: '载具',
    modePilot: '车手（生涯）',
    tabPaint: '漆面与质感',
    tabLivery: '拉花与贴纸',
    tabAero: '尾翼与轮毂',
    tabMechanics: '机械升级',
    paintFinish: '漆面质感',
    vinylPattern: '拉花图案',
    vinylColor: '拉花配色',
    decalLabel: '贴纸 / 徽章',
    decalColor: '贴纸配色',
    customTagLabel: '车身编号 / 标签（最多6位）',
    spoilerLabel: '定制尾翼',
    wheelFinishLabel: '轮毂涂装'
  }
};

function matchesFilter(cat: VehicleCategory, filter: GarageFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'cars') {
    return cat === 'jdm' || cat === 'muscle' || cat === 'super' || cat === 'police';
  }
  return cat === filter;
}

function isCarCategory(cat: VehicleCategory): boolean {
  return cat === 'jdm' || cat === 'muscle' || cat === 'super' || cat === 'police';
}

export const GarageScreen: React.FC<GarageScreenProps> = ({
  vehicles,
  profile,
  onBack,
  onSelectCar,
  onUnlockCar,
  onUpgradeCar,
  onUpdateColors,
  onUpdateVehicleCustomization,
  onUpdateProfile
}) => {
  const [workshopMode, setWorkshopMode] = useState<WorkshopMode>('vehicles');
  const [tuningTab, setTuningTab] = useState<VehicleTuningTab>('paint');
  const [selectedTabCarId, setSelectedTabCarId] = useState(profile.selectedCarId);
  const [activeFilter, setActiveFilter] = useState<GarageFilter>('all');
  const lang = normalizeLanguage(profile.language);
  const ui = GARAGE_UI[lang];

  // Pilot / Career character customization drafts inside Garage
  const [pilotNameDraft, setPilotNameDraft] = useState(profile.name);
  const [pilotNickDraft, setPilotNickDraft] = useState(profile.nickname);
  const [charDraft, setCharDraft] = useState<CharacterProfileConfig>(
    profile.character ?? DEFAULT_CHARACTER
  );
  const [pilotSaved, setPilotSaved] = useState(false);

  useEffect(() => {
    setPilotNameDraft(profile.name);
    setPilotNickDraft(profile.nickname);
    setCharDraft(profile.character ?? DEFAULT_CHARACTER);
  }, [profile.name, profile.nickname, profile.character]);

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

  const patchVehicle = (patch: Partial<Vehicle>) => {
    if (onUpdateVehicleCustomization) {
      onUpdateVehicleCustomization(activeCar.id, patch);
    } else if (
      patch.color !== undefined ||
      patch.neonColor !== undefined ||
      patch.neonEnabled !== undefined
    ) {
      onUpdateColors(
        activeCar.id,
        patch.color ?? activeCar.color,
        patch.neonColor ?? activeCar.neonColor,
        patch.neonEnabled ?? activeCar.neonEnabled
      );
    }
  };

  const updateChar = (patch: Partial<CharacterProfileConfig>) => {
    setCharDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleRandomizePilot = () => {
    const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const prefixes = ['Sombra', 'Vulto', 'Ápice', 'Corvo', 'Vetor', 'Kuro'];
    const num = Math.floor(10 + Math.random() * 89);
    setPilotNickDraft(`${pick(prefixes)}_${num}`);
    setCharDraft({
      skinTone: pick(CHARACTER_OPTIONS.skinTones).hex,
      hairStyle: pick(CHARACTER_OPTIONS.hairStyles).id,
      hairColor: pick(CHARACTER_OPTIONS.hairColors).hex,
      jacketColor: pick(CHARACTER_OPTIONS.jacketColors).hex,
      shirtColor: pick(CHARACTER_OPTIONS.shirtColors).hex,
      pantsColor: pick(CHARACTER_OPTIONS.pantsColors).hex,
      shoeColor: pick(CHARACTER_OPTIONS.shoeColors).hex,
      accessory: pick(CHARACTER_OPTIONS.accessories).id,
      build: pick(CHARACTER_OPTIONS.builds).id,
      originStory: pick(CHARACTER_OPTIONS.originStories).id,
      jacketStyle: pick(CHARACTER_OPTIONS.jacketStyles).id,
      jacketFinish: pick(CHARACTER_OPTIONS.jacketFinishes).id,
      accentColor: pick(CHARACTER_OPTIONS.accentColors).hex,
      gloves: pick(CHARACTER_OPTIONS.gloves).id,
      emblem: pick(CHARACTER_OPTIONS.emblems).id
    });
  };

  const handleSavePilot = () => {
    const cleanName = pilotNameDraft.trim() || 'Piloto L&M';
    const cleanNick = pilotNickDraft.trim() || 'Sombra_01';
    setPilotNameDraft(cleanName);
    setPilotNickDraft(cleanNick);
    onUpdateProfile?.({
      name: cleanName,
      nickname: cleanNick,
      character: charDraft,
      careerCreated: true
    });
    setPilotSaved(true);
    window.setTimeout(() => setPilotSaved(false), 2400);
  };

  const currentPaintFinish: PaintFinishId = activeCar.paintFinish ?? 'gloss';
  const currentVinyl: VinylPatternId = activeCar.vinylPattern ?? 'none';
  const currentDecal: DecalId = activeCar.decalId ?? 'none';
  const currentSpoiler: SpoilerStyleId = activeCar.spoilerStyle ?? 'street';
  const currentWheelFinish: WheelFinishId = activeCar.wheelFinish ?? 'gold';
  const activePaintMeta = GARAGE_CUSTOMIZATION_OPTIONS.paintFinishes.find(
    (pf) => pf.id === currentPaintFinish
  );

  return (
    <div className="w-full h-full min-h-screen bg-zinc-950 text-zinc-100 flex flex-col p-4 sm:p-6 overflow-y-auto">
      <header className="max-w-6xl mx-auto w-full flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-[#b3893b] text-zinc-200 hover:text-[#b3893b] transition shrink-0"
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

        <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 p-1 rounded-lg">
          <button
            type="button"
            onClick={() => setWorkshopMode('vehicles')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition whitespace-nowrap shrink-0 ${
              workshopMode === 'vehicles'
                ? 'bg-stone-200 text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Car className="w-3.5 h-3.5" />
            <span>{ui.modeVehicles}</span>
          </button>
          <button
            type="button"
            onClick={() => setWorkshopMode('pilot')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition whitespace-nowrap shrink-0 ${
              workshopMode === 'pilot'
                ? 'bg-stone-200 text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <UserCog className="w-3.5 h-3.5" />
            <span>{ui.modePilot}</span>
          </button>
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

      {workshopMode === 'vehicles' ? (
        <div className="max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-6 my-5 pb-6">
          <div className="lg:col-span-5 flex flex-col gap-3">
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
                    className={`py-2 px-1 rounded-lg border text-[11px] font-bold truncate transition whitespace-nowrap ${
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

            <div className="flex flex-col gap-2 max-h-[640px] overflow-y-auto pr-1">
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

          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* Live Interactive 3D Showroom Preview */}
            <GarageVehiclePreview3D vehicle={activeCar} className="w-full h-56 sm:h-64" />

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#b3893b] uppercase tracking-widest">
                      {ui.categories[activeCar.category] || activeCar.category}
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
                  <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-zinc-50 mt-0.5">
                    {activeCar.name}
                  </h2>
                </div>

                {activeCar.unlocked ? (
                  activeCar.id === profile.selectedCarId ? (
                    <span className="flex items-center gap-1.5 text-xs font-bold text-[#b3893b] bg-zinc-950 px-3 py-1.5 rounded-lg border border-[#b3893b]/50 whitespace-nowrap">
                      <Check className="w-4 h-4" /> {t(lang, 'garage.selected')}
                    </span>
                  ) : (
                    <button
                      onClick={() => onSelectCar(activeCar.id)}
                      className="bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 font-bold text-xs px-4 py-2 rounded-lg transition whitespace-nowrap"
                    >
                      {t(lang, 'garage.select')}
                    </button>
                  )
                ) : (
                  <div className="flex flex-col items-end gap-1">
                    <button
                      onClick={() => onUnlockCar(activeCar.id)}
                      disabled={!canPurchase}
                      className={`font-bold text-xs px-5 py-2.5 rounded-lg transition font-mono tabular-nums flex items-center gap-1.5 whitespace-nowrap ${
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

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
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
                  {/* Tuning Category Tabs */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
                    <button
                      type="button"
                      onClick={() => setTuningTab('paint')}
                      className={`py-2 px-2.5 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                        tuningTab === 'paint'
                          ? 'bg-zinc-800 text-[#b3893b] border border-[#b3893b]/50'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <Palette className="w-3.5 h-3.5" />
                      <span>{ui.tabPaint}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTuningTab('livery')}
                      className={`py-2 px-2.5 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                        tuningTab === 'livery'
                          ? 'bg-zinc-800 text-[#b3893b] border border-[#b3893b]/50'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>{ui.tabLivery}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTuningTab('aero')}
                      className={`py-2 px-2.5 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                        tuningTab === 'aero'
                          ? 'bg-zinc-800 text-[#b3893b] border border-[#b3893b]/50'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{ui.tabAero}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTuningTab('mechanics')}
                      className={`py-2 px-2.5 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                        tuningTab === 'mechanics'
                          ? 'bg-zinc-800 text-[#b3893b] border border-[#b3893b]/50'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>{ui.tabMechanics}</span>
                    </button>
                  </div>

                  {/* TAB 1: PAINT & FINISH */}
                  {tuningTab === 'paint' && (
                    <div className="flex flex-col gap-4">
                      <div>
                        <span className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider block mb-2">
                          {ui.chassisPaint}
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          {GARAGE_CUSTOMIZATION_OPTIONS.bodyColors.map((c) => (
                            <button
                              key={c.hex}
                              type="button"
                              title={c.label}
                              onClick={() => patchVehicle({ color: c.hex })}
                              className={`w-8 h-8 rounded-md border-2 transition ${
                                activeCar.color.toLowerCase() === c.hex.toLowerCase()
                                  ? 'border-[#b3893b] scale-105'
                                  : 'border-zinc-700 hover:border-zinc-500'
                              }`}
                              style={{ backgroundColor: c.hex }}
                            />
                          ))}
                          <label
                            title="Cor personalizada"
                            className="flex items-center gap-1.5 px-2.5 h-8 rounded-md bg-zinc-950 border border-zinc-700 text-[11px] font-mono text-zinc-300 cursor-pointer hover:border-[#b3893b]"
                          >
                            <input
                              type="color"
                              value={activeCar.color}
                              onChange={(e) => patchVehicle({ color: e.target.value })}
                              className="w-4 h-4 bg-transparent border-0 cursor-pointer p-0"
                            />
                            <span>Custom</span>
                          </label>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider">
                            {ui.paintFinish}
                          </span>
                          {activePaintMeta && (
                            <span className="text-[11px] text-zinc-400">{activePaintMeta.desc}</span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {GARAGE_CUSTOMIZATION_OPTIONS.paintFinishes.map((pf) => {
                            const selected = currentPaintFinish === pf.id;
                            return (
                              <button
                                key={pf.id}
                                type="button"
                                onClick={() => patchVehicle({ paintFinish: pf.id as PaintFinishId })}
                                className={`py-2 px-3 rounded-lg border text-xs font-bold transition text-left whitespace-nowrap ${
                                  selected
                                    ? 'bg-zinc-950 border-[#b3893b] text-[#b3893b]'
                                    : 'bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                                }`}
                              >
                                {pf.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: VINYLS & DECALS */}
                  {tuningTab === 'livery' && (
                    <div className="flex flex-col gap-4">
                      <div>
                        <span className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider block mb-2">
                          {ui.vinylPattern}
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {GARAGE_CUSTOMIZATION_OPTIONS.vinylPatterns.map((vp) => {
                            const selected = currentVinyl === vp.id;
                            return (
                              <button
                                key={vp.id}
                                type="button"
                                onClick={() => patchVehicle({ vinylPattern: vp.id as VinylPatternId })}
                                className={`py-2 px-2.5 rounded-lg border text-xs font-semibold transition truncate whitespace-nowrap ${
                                  selected
                                    ? 'bg-zinc-950 border-[#b3893b] text-[#b3893b]'
                                    : 'bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                                }`}
                              >
                                {vp.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <span className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider block mb-2">
                            {ui.vinylColor}
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            {GARAGE_CUSTOMIZATION_OPTIONS.accentColors.map((ac) => (
                              <button
                                key={ac.hex}
                                type="button"
                                title={ac.label}
                                onClick={() => patchVehicle({ vinylColor: ac.hex })}
                                className={`w-7 h-7 rounded-md border-2 transition ${
                                  (activeCar.vinylColor ?? '#f8fafc').toLowerCase() === ac.hex.toLowerCase()
                                    ? 'border-[#b3893b] scale-105'
                                    : 'border-zinc-700'
                                }`}
                                style={{ backgroundColor: ac.hex }}
                              />
                            ))}
                            <input
                              type="color"
                              value={activeCar.vinylColor ?? '#f8fafc'}
                              onChange={(e) => patchVehicle({ vinylColor: e.target.value })}
                              className="w-7 h-7 bg-zinc-950 border border-zinc-700 rounded-md cursor-pointer p-0.5"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="flex flex-col gap-1.5">
                            <span className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider">
                              {ui.customTagLabel}
                            </span>
                            <input
                              type="text"
                              maxLength={6}
                              value={activeCar.customTag ?? ''}
                              onChange={(e) =>
                                patchVehicle({
                                  customTag: e.target.value.toUpperCase().replace(/[^A-Z0-9&-]/g, '')
                                })
                              }
                              placeholder="07, LM..."
                              className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs font-mono font-bold text-[#b3893b] uppercase focus:outline-none focus:border-[#b3893b]"
                            />
                          </label>
                        </div>
                      </div>

                      <div>
                        <span className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider block mb-2">
                          {ui.decalLabel}
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {GARAGE_CUSTOMIZATION_OPTIONS.decals.map((dec) => {
                            const selected = currentDecal === dec.id;
                            return (
                              <button
                                key={dec.id}
                                type="button"
                                onClick={() => patchVehicle({ decalId: dec.id as DecalId })}
                                className={`py-2 px-2.5 rounded-lg border text-xs font-semibold transition truncate whitespace-nowrap ${
                                  selected
                                    ? 'bg-zinc-950 border-[#b3893b] text-[#b3893b]'
                                    : 'bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                                }`}
                              >
                                {dec.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <span className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider block mb-2">
                          {ui.decalColor}
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          {GARAGE_CUSTOMIZATION_OPTIONS.accentColors.map((ac) => (
                            <button
                              key={ac.hex}
                              type="button"
                              title={ac.label}
                              onClick={() => patchVehicle({ decalColor: ac.hex })}
                              className={`w-7 h-7 rounded-md border-2 transition ${
                                (activeCar.decalColor ?? '#f8fafc').toLowerCase() === ac.hex.toLowerCase()
                                  ? 'border-[#b3893b] scale-105'
                                  : 'border-zinc-700'
                              }`}
                              style={{ backgroundColor: ac.hex }}
                            />
                          ))}
                          <input
                            type="color"
                            value={activeCar.decalColor ?? '#f8fafc'}
                            onChange={(e) => patchVehicle({ decalColor: e.target.value })}
                            className="w-7 h-7 bg-zinc-950 border border-zinc-700 rounded-md cursor-pointer p-0.5"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: SPOILERS, WHEELS & UNDERGLOW */}
                  {tuningTab === 'aero' && (
                    <div className="flex flex-col gap-4">
                      {isCarCategory(activeCar.category) && (
                        <div>
                          <span className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider block mb-2">
                            {ui.spoilerLabel}
                          </span>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {GARAGE_CUSTOMIZATION_OPTIONS.spoilerStyles.map((sp) => {
                              const selected = currentSpoiler === sp.id;
                              return (
                                <button
                                  key={sp.id}
                                  type="button"
                                  onClick={() => patchVehicle({ spoilerStyle: sp.id as SpoilerStyleId })}
                                  className={`py-2 px-3 rounded-lg border text-xs font-bold transition whitespace-nowrap ${
                                    selected
                                      ? 'bg-zinc-950 border-[#b3893b] text-[#b3893b]'
                                      : 'bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                                  }`}
                                >
                                  {sp.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div>
                        <span className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider block mb-2">
                          {ui.wheelFinishLabel}
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {GARAGE_CUSTOMIZATION_OPTIONS.wheelFinishes.map((wf) => {
                            const selected = currentWheelFinish === wf.id;
                            return (
                              <button
                                key={wf.id}
                                type="button"
                                onClick={() => patchVehicle({ wheelFinish: wf.id as WheelFinishId })}
                                className={`py-2 px-3 rounded-lg border text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
                                  selected
                                    ? 'bg-zinc-950 border-[#b3893b] text-[#b3893b]'
                                    : 'bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                                }`}
                              >
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-zinc-600 shrink-0"
                                  style={{ backgroundColor: wf.hex }}
                                />
                                <span className="truncate">{wf.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <span className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider block mb-2">
                          Altura da Suspensão (Chassi)
                        </span>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { id: 'low', label: 'Baixa (Stance)' },
                            { id: 'medium', label: 'Média (Original)' },
                            { id: 'high', label: 'Alta (Off-Road)' }
                          ].map((sh) => {
                            const selected = (activeCar.suspensionHeight ?? 'medium') === sh.id;
                            return (
                              <button
                                key={sh.id}
                                type="button"
                                onClick={() => patchVehicle({ suspensionHeight: sh.id as 'low' | 'medium' | 'high' })}
                                className={`py-2 px-2.5 rounded-lg border text-xs font-bold transition whitespace-nowrap ${
                                  selected
                                    ? 'bg-zinc-950 border-[#b3893b] text-[#b3893b]'
                                    : 'bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                                }`}
                              >
                                {sh.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-zinc-800 flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                            <Zap className="w-4 h-4 text-[#b3893b]" /> {ui.underglow}
                          </span>
                          <button
                            type="button"
                            onClick={() => patchVehicle({ neonEnabled: !activeCar.neonEnabled })}
                            className={`text-xs font-bold px-3 py-1 rounded-md border transition whitespace-nowrap ${
                              activeCar.neonEnabled
                                ? 'bg-zinc-950 text-[#b3893b] border-[#b3893b]'
                                : 'bg-zinc-950 text-zinc-500 border-zinc-800'
                            }`}
                          >
                            {activeCar.neonEnabled
                              ? t(lang, 'common.on').toUpperCase()
                              : t(lang, 'common.off').toUpperCase()}
                          </button>
                        </div>

                        {activeCar.neonEnabled && (
                          <div className="flex flex-wrap gap-2.5">
                            {NEON_OPTIONS.map((nc) => (
                              <button
                                key={nc}
                                type="button"
                                onClick={() => patchVehicle({ neonColor: nc, neonEnabled: true })}
                                className={`w-7 h-7 rounded-md border-2 transition ${
                                  activeCar.neonColor === nc ? 'border-[#b3893b] scale-105' : 'border-zinc-800'
                                }`}
                                style={{ backgroundColor: nc }}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 4: MECHANICAL UPGRADES */}
                  {tuningTab === 'mechanics' && (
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
                          <span className="text-[10px] font-mono font-bold text-[#b3893b]">
                            {t(lang, 'garage.maxed')}
                          </span>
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
                          <span className="text-[10px] font-mono font-bold text-[#b3893b]">
                            {t(lang, 'garage.maxed')}
                          </span>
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
                          <span className="text-[10px] font-mono font-bold text-[#b3893b]">
                            {t(lang, 'garage.maxed')}
                          </span>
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
                          <span className="text-[10px] font-mono font-bold text-[#b3893b]">
                            {t(lang, 'garage.maxed')}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* PILOT / CAREER CHARACTER STUDIO INSIDE GARAGE */
        <div className="max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-6 my-5 pb-8">
          <div className="lg:col-span-4 flex flex-col gap-4">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col items-center gap-4">
              <div className="w-full flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#b3893b]">
                  Piloto · Carreira
                </span>
                <span className="text-[11px] font-mono text-zinc-400">3D & CUTSCENES</span>
              </div>

              <CharacterPreviewSvg
                character={charDraft}
                className="w-44 h-60 rounded-xl border border-zinc-800"
              />

              <div className="w-full text-center border-t border-zinc-800 pt-3">
                <p className="font-display text-xl font-bold uppercase text-zinc-50 truncate">
                  {pilotNameDraft.trim() || 'Piloto L&M'}
                </p>
                <p className="text-xs font-mono text-[#b3893b] truncate">
                  @{pilotNickDraft.trim() || 'Sombra_01'}
                </p>
              </div>

              <div className="w-full grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleRandomizePilot}
                  className="py-2 px-3 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-[#b3893b] text-xs font-bold text-zinc-200 flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Shuffle className="w-3.5 h-3.5 text-[#b3893b]" />
                  <span>Aleatório</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCharDraft(DEFAULT_CHARACTER)}
                  className="py-2 px-3 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-semibold text-zinc-400 hover:text-zinc-200 whitespace-nowrap"
                >
                  Padrão
                </button>
              </div>

              <button
                type="button"
                onClick={handleSavePilot}
                className="w-full py-2.5 px-4 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 font-bold text-xs uppercase tracking-wider transition whitespace-nowrap"
              >
                Salvar Piloto na Carreira
              </button>

              {pilotSaved && (
                <div className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 flex items-center gap-2 text-xs text-zinc-200">
                  <CheckCircle2 className="w-4 h-4 text-[#b3893b] shrink-0" />
                  <span>Visual do piloto atualizado na carreira.</span>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-8 flex flex-col gap-4">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#b3893b]">
                Identidade & Origem
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-zinc-300">Nome do Piloto</span>
                  <input
                    type="text"
                    maxLength={24}
                    value={pilotNameDraft}
                    onChange={(e) => setPilotNameDraft(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-[#b3893b]"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-zinc-300">Codinome</span>
                  <input
                    type="text"
                    maxLength={20}
                    value={pilotNickDraft}
                    onChange={(e) => setPilotNickDraft(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs font-mono text-[#b3893b] focus:outline-none focus:border-[#b3893b]"
                  />
                </label>
              </div>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#b3893b]">
                Traje, Material & Insígnias
              </h2>

              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-semibold text-zinc-300">Estilo de Jaqueta / Macacão</span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {CHARACTER_OPTIONS.jacketStyles.map((js) => {
                    const active = (charDraft.jacketStyle ?? 'bomber') === js.id;
                    return (
                      <button
                        key={js.id}
                        type="button"
                        onClick={() => updateChar({ jacketStyle: js.id })}
                        className={`py-2 px-2 rounded-lg border text-[11px] font-bold transition truncate whitespace-nowrap ${
                          active
                            ? 'bg-zinc-950 border-[#b3893b] text-[#b3893b]'
                            : 'bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {js.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-semibold text-zinc-300">Acabamento do Tecido</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {CHARACTER_OPTIONS.jacketFinishes.map((jf) => {
                      const active = (charDraft.jacketFinish ?? 'leather') === jf.id;
                      return (
                        <button
                          key={jf.id}
                          type="button"
                          onClick={() => updateChar({ jacketFinish: jf.id })}
                          className={`py-2 px-2 rounded-lg border text-[11px] font-semibold transition truncate ${
                            active
                              ? 'bg-zinc-950 border-[#b3893b] text-[#b3893b]'
                              : 'bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                          }`}
                        >
                          {jf.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-semibold text-zinc-300">Luvas</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {CHARACTER_OPTIONS.gloves.map((gl) => {
                      const active = (charDraft.gloves ?? 'racing') === gl.id;
                      return (
                        <button
                          key={gl.id}
                          type="button"
                          onClick={() => updateChar({ gloves: gl.id })}
                          className={`py-2 px-2 rounded-lg border text-[11px] font-semibold transition truncate ${
                            active
                              ? 'bg-zinc-950 border-[#b3893b] text-[#b3893b]'
                              : 'bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                          }`}
                        >
                          {gl.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-semibold text-zinc-300">Brasão / Decalque no Traje</span>
                  <div className="flex flex-wrap gap-1.5">
                    {CHARACTER_OPTIONS.emblems.map((em) => {
                      const active = (charDraft.emblem ?? 'lm_crest') === em.id;
                      return (
                        <button
                          key={em.id}
                          type="button"
                          onClick={() => updateChar({ emblem: em.id })}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition whitespace-nowrap ${
                            active
                              ? 'bg-zinc-950 border-[#b3893b] text-[#b3893b]'
                              : 'bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                          }`}
                        >
                          {em.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-semibold text-zinc-300">Cor de Detalhe / Viseira</span>
                  <div className="flex items-center gap-2 flex-wrap">
                    {CHARACTER_OPTIONS.accentColors.map((ac) => (
                      <button
                        key={ac.hex}
                        type="button"
                        title={ac.label}
                        onClick={() => updateChar({ accentColor: ac.hex })}
                        className={`w-7 h-7 rounded-lg border-2 transition ${
                          (charDraft.accentColor ?? '#b3893b') === ac.hex
                            ? 'border-[#b3893b] scale-105'
                            : 'border-zinc-700'
                        }`}
                        style={{ backgroundColor: ac.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#b3893b]">
                Aparência, Cabeça & Cores
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-semibold text-zinc-300">Cabelo / Capacete</span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {CHARACTER_OPTIONS.hairStyles.map((hs) => (
                      <button
                        key={hs.id}
                        type="button"
                        onClick={() => updateChar({ hairStyle: hs.id })}
                        className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold transition truncate ${
                          charDraft.hairStyle === hs.id
                            ? 'bg-zinc-950 border-[#b3893b] text-[#b3893b]'
                            : 'bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {hs.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-semibold text-zinc-300">Acessório Facial</span>
                  <div className="flex flex-wrap gap-1.5">
                    {CHARACTER_OPTIONS.accessories.map((acc) => (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => updateChar({ accessory: acc.id })}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition whitespace-nowrap ${
                          charDraft.accessory === acc.id
                            ? 'bg-zinc-950 border-[#b3893b] text-[#b3893b]'
                            : 'bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {acc.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-zinc-300">Jaqueta</span>
                  <div className="flex flex-wrap gap-1.5">
                    {CHARACTER_OPTIONS.jacketColors.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => updateChar({ jacketColor: c.hex })}
                        className={`w-6 h-6 rounded-md border-2 ${
                          charDraft.jacketColor === c.hex ? 'border-[#b3893b]' : 'border-zinc-700'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-zinc-300">Camisa</span>
                  <div className="flex flex-wrap gap-1.5">
                    {CHARACTER_OPTIONS.shirtColors.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => updateChar({ shirtColor: c.hex })}
                        className={`w-6 h-6 rounded-md border-2 ${
                          charDraft.shirtColor === c.hex ? 'border-[#b3893b]' : 'border-zinc-700'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-zinc-300">Calça</span>
                  <div className="flex flex-wrap gap-1.5">
                    {CHARACTER_OPTIONS.pantsColors.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => updateChar({ pantsColor: c.hex })}
                        className={`w-6 h-6 rounded-md border-2 ${
                          charDraft.pantsColor === c.hex ? 'border-[#b3893b]' : 'border-zinc-700'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-zinc-300">Calçado</span>
                  <div className="flex flex-wrap gap-1.5">
                    {CHARACTER_OPTIONS.shoeColors.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => updateChar({ shoeColor: c.hex })}
                        className={`w-6 h-6 rounded-md border-2 ${
                          charDraft.shoeColor === c.hex ? 'border-[#b3893b]' : 'border-zinc-700'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
