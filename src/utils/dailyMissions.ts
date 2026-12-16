import {
  DailyMission,
  DailyMissionDifficulty,
  DailyMissionObjectiveType,
  DailyMissionState,
  GameLanguage,
  MapId,
  PlayerProfile
} from '../types/game';
import { computeRepLevel, getLocalDateKey } from './dailyCheckIn';
import { localizeMapInfo } from '../i18n/translations';

interface MissionTemplate {
  id: string;
  objectiveType: DailyMissionObjectiveType;
  tiers: Record<
    DailyMissionDifficulty,
    {
      target: number;
      baseCash: number;
      baseRep: number;
      recommendedHeat: number;
    }
  >;
  allowedMaps: Array<MapId | 'any'>;
}

const MISSION_TEMPLATES: MissionTemplate[] = [
  {
    id: 'drift_mastery',
    objectiveType: 'drift',
    allowedMaps: ['any', 'the_jounnte', 'the_chamed', 'the_laymed'],
    tiers: {
      standard: { target: 7500, baseCash: 4500, baseRep: 180, recommendedHeat: 1 },
      tactical: { target: 13500, baseCash: 7500, baseRep: 280, recommendedHeat: 2 },
      elite: { target: 20000, baseCash: 11500, baseRep: 420, recommendedHeat: 3 }
    }
  },
  {
    id: 'radar_velocity',
    objectiveType: 'speed',
    allowedMaps: ['any', 'the_jounnte', 'the_laymed'],
    tiers: {
      standard: { target: 165, baseCash: 4000, baseRep: 160, recommendedHeat: 1 },
      tactical: { target: 200, baseCash: 7000, baseRep: 260, recommendedHeat: 2 },
      elite: { target: 235, baseCash: 10500, baseRep: 380, recommendedHeat: 2 }
    }
  },
  {
    id: 'police_evasion',
    objectiveType: 'escape',
    allowedMaps: ['any', 'the_jounnte', 'the_chamed', 'the_laymed'],
    tiers: {
      standard: { target: 1, baseCash: 5500, baseRep: 210, recommendedHeat: 2 },
      tactical: { target: 1, baseCash: 7500, baseRep: 280, recommendedHeat: 3 },
      elite: { target: 2, baseCash: 13000, baseRep: 460, recommendedHeat: 3 }
    }
  },
  {
    id: 'patrol_takedown',
    objectiveType: 'cops',
    allowedMaps: ['any', 'the_jounnte', 'the_laymed'],
    tiers: {
      standard: { target: 1, baseCash: 5000, baseRep: 190, recommendedHeat: 2 },
      tactical: { target: 2, baseCash: 8500, baseRep: 310, recommendedHeat: 3 },
      elite: { target: 3, baseCash: 13500, baseRep: 480, recommendedHeat: 4 }
    }
  },
  {
    id: 'interior_recon',
    objectiveType: 'interiors',
    allowedMaps: ['any', 'the_jounnte', 'the_chamed', 'the_laymed'],
    tiers: {
      standard: { target: 2, baseCash: 4200, baseRep: 170, recommendedHeat: 0 },
      tactical: { target: 3, baseCash: 6800, baseRep: 250, recommendedHeat: 1 },
      elite: { target: 4, baseCash: 9800, baseRep: 360, recommendedHeat: 1 }
    }
  },
  {
    id: 'nitro_burn',
    objectiveType: 'nitro_drift',
    allowedMaps: ['any', 'the_chamed', 'the_laymed'],
    tiers: {
      standard: { target: 8, baseCash: 4400, baseRep: 175, recommendedHeat: 1 },
      tactical: { target: 14, baseCash: 7200, baseRep: 270, recommendedHeat: 2 },
      elite: { target: 20, baseCash: 10800, baseRep: 390, recommendedHeat: 2 }
    }
  },
  {
    id: 'bank_breach',
    objectiveType: 'demolish',
    allowedMaps: ['the_jounnte'],
    tiers: {
      standard: { target: 1, baseCash: 6200, baseRep: 230, recommendedHeat: 2 },
      tactical: { target: 1, baseCash: 8200, baseRep: 300, recommendedHeat: 3 },
      elite: { target: 1, baseCash: 11200, baseRep: 410, recommendedHeat: 3 }
    }
  }
];

const TIER_ORDER: DailyMissionDifficulty[] = ['standard', 'tactical', 'elite'];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createSeededRng(seedStr: string): () => number {
  let state = hashString(seedStr) || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickFrom<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

function computeBonusPool(repLevel: number): { bonusCash: number; bonusRep: number } {
  const safeLevel = Math.max(1, Math.floor(repLevel || 1));
  return {
    bonusCash: 12000 + Math.min(12, safeLevel - 1) * 1500,
    bonusRep: 400 + Math.min(12, safeLevel - 1) * 45
  };
}

function buildMissionFromTemplate(
  template: MissionTemplate,
  tier: DailyMissionDifficulty,
  dateKey: string,
  slotIndex: number,
  repLevel: number,
  rng: () => number
): DailyMission {
  const tierCfg = template.tiers[tier];
  const levelBoost = Math.min(10, Math.max(0, Math.floor(repLevel || 1) - 1));
  const cashMultiplier = 1 + levelBoost * 0.08;
  const repMultiplier = 1 + levelBoost * 0.05;

  let targetValue = tierCfg.target;
  if (template.objectiveType === 'drift') {
    targetValue = Math.round((tierCfg.target * (1 + levelBoost * 0.04)) / 250) * 250;
  } else if (template.objectiveType === 'speed') {
    targetValue = Math.min(275, tierCfg.target + Math.floor(levelBoost * 2.5));
  }

  const chosenMap = pickFrom(template.allowedMaps, rng);

  return {
    id: `${dateKey}_${slotIndex}_${template.id}`,
    templateId: template.id,
    objectiveType: template.objectiveType,
    mapId: chosenMap,
    targetValue,
    progress: 0,
    rewardCash: Math.round((tierCfg.baseCash * cashMultiplier) / 100) * 100,
    rewardRep: Math.round((tierCfg.baseRep * repMultiplier) / 10) * 10,
    completed: false,
    claimed: false,
    difficultyTier: tier,
    recommendedHeat: tierCfg.recommendedHeat
  };
}

export function generateDailyMissionsForDate(
  dateKey: string,
  repLevel: number = 1,
  completedTotalCount: number = 0
): DailyMissionState {
  const rng = createSeededRng(`gpi_daily_${dateKey}`);
  const pool = [...MISSION_TEMPLATES];
  const missions: DailyMission[] = [];

  for (let i = 0; i < 3; i++) {
    const idx = Math.floor(rng() * pool.length) % pool.length;
    const chosenTemplate = pool.splice(idx, 1)[0] ?? MISSION_TEMPLATES[i];
    const tier = TIER_ORDER[i];
    missions.push(buildMissionFromTemplate(chosenTemplate, tier, dateKey, i, repLevel, rng));
  }

  const { bonusCash, bonusRep } = computeBonusPool(repLevel);

  return {
    dateKey,
    missions,
    bonusClaimed: false,
    bonusCash,
    bonusRep,
    rerollsUsed: 0,
    maxRerolls: 2,
    completedTotalCount: Math.max(0, Math.floor(completedTotalCount))
  };
}

function isValidMission(item: unknown): item is DailyMission {
  if (!item || typeof item !== 'object') return false;
  const m = item as Partial<DailyMission>;
  return (
    typeof m.id === 'string' &&
    typeof m.templateId === 'string' &&
    typeof m.objectiveType === 'string' &&
    typeof m.targetValue === 'number' &&
    m.targetValue > 0 &&
    typeof m.rewardCash === 'number' &&
    typeof m.rewardRep === 'number'
  );
}

export function normalizeDailyMissions(
  raw: unknown,
  repLevel: number = 1,
  now: Date = new Date()
): DailyMissionState {
  const todayKey = getLocalDateKey(now);
  if (!raw || typeof raw !== 'object') {
    return generateDailyMissionsForDate(todayKey, repLevel, 0);
  }

  const parsed = raw as Partial<DailyMissionState>;
  const prevTotal =
    typeof parsed.completedTotalCount === 'number' && Number.isFinite(parsed.completedTotalCount)
      ? Math.max(0, Math.floor(parsed.completedTotalCount))
      : 0;

  if (parsed.dateKey !== todayKey || !Array.isArray(parsed.missions) || parsed.missions.length !== 3) {
    return generateDailyMissionsForDate(todayKey, repLevel, prevTotal);
  }

  const validMissions = parsed.missions.filter(isValidMission);
  if (validMissions.length !== 3) {
    return generateDailyMissionsForDate(todayKey, repLevel, prevTotal);
  }

  const { bonusCash, bonusRep } = computeBonusPool(repLevel);

  return {
    dateKey: todayKey,
    missions: validMissions.map((m) => {
      const progress = Math.max(0, Math.min(m.targetValue, Math.floor(m.progress || 0)));
      const completed = Boolean(m.completed || progress >= m.targetValue);
      return {
        ...m,
        progress: completed ? m.targetValue : progress,
        completed,
        claimed: Boolean(m.claimed && completed)
      };
    }),
    bonusClaimed: Boolean(parsed.bonusClaimed),
    bonusCash: typeof parsed.bonusCash === 'number' && parsed.bonusCash > 0 ? parsed.bonusCash : bonusCash,
    bonusRep: typeof parsed.bonusRep === 'number' && parsed.bonusRep > 0 ? parsed.bonusRep : bonusRep,
    rerollsUsed:
      typeof parsed.rerollsUsed === 'number' && Number.isFinite(parsed.rerollsUsed)
        ? Math.max(0, Math.floor(parsed.rerollsUsed))
        : 0,
    maxRerolls: 2,
    completedTotalCount: prevTotal
  };
}

export function ensureDailyMissions(
  state: DailyMissionState | undefined,
  repLevel: number = 1,
  now: Date = new Date()
): DailyMissionState {
  return normalizeDailyMissions(state, repLevel, now);
}

export function rerollDailyMission(
  state: DailyMissionState,
  missionId: string,
  repLevel: number = 1,
  now: Date = new Date()
): { rerolled: boolean; state: DailyMissionState } {
  const current = ensureDailyMissions(state, repLevel, now);
  if (current.rerollsUsed >= current.maxRerolls) {
    return { rerolled: false, state: current };
  }

  const targetIdx = current.missions.findIndex((m) => m.id === missionId);
  if (targetIdx === -1) return { rerolled: false, state: current };

  const targetMission = current.missions[targetIdx];
  if (targetMission.completed || targetMission.claimed) {
    return { rerolled: false, state: current };
  }

  const usedTypes = new Set(current.missions.map((m) => m.objectiveType));
  const candidates = MISSION_TEMPLATES.filter((t) => !usedTypes.has(t.objectiveType));
  const pool = candidates.length > 0 ? candidates : MISSION_TEMPLATES.filter((t) => t.id !== targetMission.templateId);

  const rng = createSeededRng(`reroll_${current.dateKey}_${current.rerollsUsed}_${missionId}`);
  const replacement = pickFrom(pool, rng);
  const newMission = buildMissionFromTemplate(
    replacement,
    targetMission.difficultyTier,
    current.dateKey,
    targetIdx + (current.rerollsUsed + 1) * 10,
    repLevel,
    rng
  );

  const nextMissions = current.missions.map((m, idx) => (idx === targetIdx ? newMission : m));
  return {
    rerolled: true,
    state: {
      ...current,
      missions: nextMissions,
      rerollsUsed: current.rerollsUsed + 1
    }
  };
}

export function applyDailyMissionProgress(
  state: DailyMissionState,
  progressById: Record<string, number>
): { state: DailyMissionState; newlyCompletedIds: string[]; changed: boolean } {
  let changed = false;
  const newlyCompletedIds: string[] = [];

  const nextMissions = state.missions.map((m) => {
    if (m.completed) return m;
    const incoming = progressById[m.id];
    if (typeof incoming !== 'number' || !Number.isFinite(incoming)) return m;
    const clamped = Math.max(m.progress, Math.min(m.targetValue, Math.floor(incoming)));
    if (clamped === m.progress) return m;
    changed = true;
    const completed = clamped >= m.targetValue;
    if (completed) newlyCompletedIds.push(m.id);
    return {
      ...m,
      progress: clamped,
      completed
    };
  });

  if (!changed) {
    return { state, newlyCompletedIds, changed: false };
  }

  return {
    state: {
      ...state,
      missions: nextMissions
    },
    newlyCompletedIds,
    changed: true
  };
}

export function claimDailyMissionReward(
  profile: PlayerProfile,
  missionId: string,
  now: Date = new Date()
): {
  claimed: boolean;
  updatedProfile: PlayerProfile;
  cashAwarded: number;
  repAwarded: number;
  newLevelReached: boolean;
} {
  const safeState = ensureDailyMissions(profile.dailyMissions, profile.repLevel, now);
  const target = safeState.missions.find((m) => m.id === missionId);
  if (!target || !target.completed || target.claimed) {
    return {
      claimed: false,
      updatedProfile: profile,
      cashAwarded: 0,
      repAwarded: 0,
      newLevelReached: false
    };
  }

  const nextMissions = safeState.missions.map((m) =>
    m.id === missionId ? { ...m, claimed: true } : m
  );

  const prevRep = Math.max(0, profile.repPoints || 0);
  const nextRep = prevRep + target.rewardRep;
  const prevLevel = Math.max(1, profile.repLevel || 1);
  const nextLevel = Math.max(prevLevel, computeRepLevel(nextRep));

  const updatedProfile: PlayerProfile = {
    ...profile,
    cash: Math.max(0, profile.cash || 0) + target.rewardCash,
    repPoints: nextRep,
    repLevel: nextLevel,
    dailyMissions: {
      ...safeState,
      missions: nextMissions,
      completedTotalCount: safeState.completedTotalCount + 1
    }
  };

  return {
    claimed: true,
    updatedProfile,
    cashAwarded: target.rewardCash,
    repAwarded: target.rewardRep,
    newLevelReached: nextLevel > prevLevel
  };
}

export function claimDailyMissionBonusReward(
  profile: PlayerProfile,
  now: Date = new Date()
): {
  claimed: boolean;
  updatedProfile: PlayerProfile;
  cashAwarded: number;
  repAwarded: number;
  newLevelReached: boolean;
} {
  const safeState = ensureDailyMissions(profile.dailyMissions, profile.repLevel, now);
  const allCompleted = safeState.missions.every((m) => m.completed);
  if (!allCompleted || safeState.bonusClaimed) {
    return {
      claimed: false,
      updatedProfile: profile,
      cashAwarded: 0,
      repAwarded: 0,
      newLevelReached: false
    };
  }

  const prevRep = Math.max(0, profile.repPoints || 0);
  const nextRep = prevRep + safeState.bonusRep;
  const prevLevel = Math.max(1, profile.repLevel || 1);
  const nextLevel = Math.max(prevLevel, computeRepLevel(nextRep));

  const updatedProfile: PlayerProfile = {
    ...profile,
    cash: Math.max(0, profile.cash || 0) + safeState.bonusCash,
    repPoints: nextRep,
    repLevel: nextLevel,
    dailyMissions: {
      ...safeState,
      bonusClaimed: true
    }
  };

  return {
    claimed: true,
    updatedProfile,
    cashAwarded: safeState.bonusCash,
    repAwarded: safeState.bonusRep,
    newLevelReached: nextLevel > prevLevel
  };
}

export function getDailyMissionResetMs(now: Date = new Date()): number {
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, nextMidnight.getTime() - now.getTime());
}

const TIER_LABELS: Record<DailyMissionDifficulty, Record<GameLanguage, string>> = {
  standard: { pt: 'Padrão', en: 'Standard', es: 'Estándar', ko: '일반', zh: '标准' },
  tactical: { pt: 'Tática', en: 'Tactical', es: 'Táctica', ko: '전술', zh: '战术' },
  elite: { pt: 'Elite', en: 'Elite', es: 'Élite', ko: '엘리트', zh: '精英' }
};

const ANY_MAP_LABEL: Record<GameLanguage, string> = {
  pt: 'Qualquer Território',
  en: 'Any Territory',
  es: 'Cualquier Territorio',
  ko: '모든 지역',
  zh: '任意区域'
};

export function getLocalizedMissionCopy(
  mission: DailyMission,
  lang: GameLanguage
): {
  title: string;
  description: string;
  unitLabel: string;
  tierLabel: string;
  mapLabel: string;
} {
  const mapLabel =
    mission.mapId === 'any' ? ANY_MAP_LABEL[lang] : localizeMapInfo(mission.mapId, lang).name;
  const tierLabel = TIER_LABELS[mission.difficultyTier][lang];
  const val = mission.targetValue.toLocaleString();

  switch (mission.objectiveType) {
    case 'drift': {
      const titles: Record<GameLanguage, string> = {
        pt: 'Domínio de Derrapagem',
        en: 'Drift Mastery',
        es: 'Dominio de Derrape',
        ko: '드리프트 마스터',
        zh: '漂移掌控'
      };
      const descs: Record<GameLanguage, string> = {
        pt: `Acumule ${val} pts de drift em ${mapLabel}.`,
        en: `Score ${val} drift points in ${mapLabel}.`,
        es: `Consigue ${val} pts de drift en ${mapLabel}.`,
        ko: `${mapLabel}에서 드리프트 ${val}점을 기록하세요.`,
        zh: `在 ${mapLabel} 累计达成 ${val} 漂移积分。`
      };
      return { title: titles[lang], description: descs[lang], unitLabel: 'pts', tierLabel, mapLabel };
    }
    case 'speed': {
      const titles: Record<GameLanguage, string> = {
        pt: 'Velocidade de Radar',
        en: 'Speed Trap Blitz',
        es: 'Radar de Velocidad',
        ko: '최고 속도 돌파',
        zh: '极速测速突破'
      };
      const descs: Record<GameLanguage, string> = {
        pt: `Atinja ${val} km/h em ${mapLabel}.`,
        en: `Reach ${val} km/h in ${mapLabel}.`,
        es: `Alcanza ${val} km/h en ${mapLabel}.`,
        ko: `${mapLabel}에서 ${val} km/h에 도달하세요.`,
        zh: `在 ${mapLabel} 达到 ${val} km/h。`
      };
      return { title: titles[lang], description: descs[lang], unitLabel: 'km/h', tierLabel, mapLabel };
    }
    case 'escape': {
      const titles: Record<GameLanguage, string> = {
        pt: 'Fuga Limpa',
        en: 'Clean Evasion',
        es: 'Fuga Limpia',
        ko: '경찰 포위 탈출',
        zh: '完美甩脱追捕'
      };
      const descs: Record<GameLanguage, string> = {
        pt: `Despiste ${val} perseguição(ões) policial(is) em ${mapLabel}.`,
        en: `Escape ${val} police pursuit(s) in ${mapLabel}.`,
        es: `Escapa de ${val} persecución(es) en ${mapLabel}.`,
        ko: `${mapLabel}에서 경찰 추격 ${val}회를 따돌리세요.`,
        zh: `在 ${mapLabel} 摆脱 ${val} 次警方追捕。`
      };
      const unit: Record<GameLanguage, string> = {
        pt: 'fuga(s)',
        en: 'escape(s)',
        es: 'fuga(s)',
        ko: '회',
        zh: '次'
      };
      return { title: titles[lang], description: descs[lang], unitLabel: unit[lang], tierLabel, mapLabel };
    }
    case 'cops': {
      const titles: Record<GameLanguage, string> = {
        pt: 'Neutralização Tática',
        en: 'Cruiser Takedown',
        es: 'Neutralización Táctica',
        ko: '순찰차 무력화',
        zh: '战术拦截警车'
      };
      const descs: Record<GameLanguage, string> = {
        pt: `Desative ${val} viatura(s) policial(is) em ${mapLabel}.`,
        en: `Disable ${val} police cruiser(s) in ${mapLabel}.`,
        es: `Inutiliza ${val} patrulla(s) en ${mapLabel}.`,
        ko: `${mapLabel}에서 순찰차 ${val}대를 제압하세요.`,
        zh: `在 ${mapLabel} 摧毁 ${val} 辆追捕警车。`
      };
      const unit: Record<GameLanguage, string> = {
        pt: 'viatura(s)',
        en: 'unit(s)',
        es: 'patrulla(s)',
        ko: '대',
        zh: '辆'
      };
      return { title: titles[lang], description: descs[lang], unitLabel: unit[lang], tierLabel, mapLabel };
    }
    case 'interiors': {
      const titles: Record<GameLanguage, string> = {
        pt: 'Reconhecimento Urbano',
        en: 'Interior Recon',
        es: 'Exploración Urbana',
        ko: '실내 구역 정찰',
        zh: '室内建筑勘察'
      };
      const descs: Record<GameLanguage, string> = {
        pt: `Entre em ${val} edifícios ou residências em ${mapLabel}.`,
        en: `Enter ${val} accessible buildings or homes in ${mapLabel}.`,
        es: `Entra en ${val} edificios o casas en ${mapLabel}.`,
        ko: `${mapLabel}의 출입 가능 건물 ${val}곳에 들어가세요.`,
        zh: `在 ${mapLabel} 进入 ${val} 处可探索建筑或住宅。`
      };
      const unit: Record<GameLanguage, string> = {
        pt: 'locais',
        en: 'places',
        es: 'sitios',
        ko: '곳',
        zh: '处'
      };
      return { title: titles[lang], description: descs[lang], unitLabel: unit[lang], tierLabel, mapLabel };
    }
    case 'nitro_drift': {
      const titles: Record<GameLanguage, string> = {
        pt: 'Queima de Nitro',
        en: 'Nitro Boost Burn',
        es: 'Descarga de Nitro',
        ko: '니트로 가속',
        zh: '氮气全速燃烧'
      };
      const descs: Record<GameLanguage, string> = {
        pt: `Mantenha o nitro ativo por ${val}s em ${mapLabel}.`,
        en: `Burn nitro boost for ${val}s in ${mapLabel}.`,
        es: `Usa el nitro durante ${val}s en ${mapLabel}.`,
        ko: `${mapLabel}에서 니트로를 ${val}초 동안 사용하세요.`,
        zh: `在 ${mapLabel} 累计开启氮气冲刺 ${val} 秒。`
      };
      return { title: titles[lang], description: descs[lang], unitLabel: 's', tierLabel, mapLabel };
    }
    case 'demolish': {
      const titles: Record<GameLanguage, string> = {
        pt: 'Invasão ao Banco Central',
        en: 'Central Bank Breach',
        es: 'Asalto al Banco Central',
        ko: '중앙은행 돌파',
        zh: '强闯中央银行'
      };
      const descs: Record<GameLanguage, string> = {
        pt: 'Derrube a fachada do Banco Central em The Jounnte.',
        en: 'Smash through the Central Bank wall in The Jounnte.',
        es: 'Derriba la fachada del Banco Central en The Jounnte.',
        ko: 'The Jounnte 중앙은행 외벽을 차량으로 돌파하세요.',
        zh: '驾驶车辆撞破 The Jounnte 中央银行外墙。'
      };
      const unit: Record<GameLanguage, string> = {
        pt: 'estrutura',
        en: 'breach',
        es: 'brecha',
        ko: '회',
        zh: '次'
      };
      return { title: titles[lang], description: descs[lang], unitLabel: unit[lang], tierLabel, mapLabel };
    }
  }
}
