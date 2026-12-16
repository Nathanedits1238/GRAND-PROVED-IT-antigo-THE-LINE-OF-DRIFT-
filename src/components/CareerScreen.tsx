import React, { useState } from 'react';
import {
  ArrowLeft,
  Home,
  Trophy,
  Compass,
  Trees,
  Sun,
  Sunset,
  Moon,
  Clock,
  CloudRain,
  CloudFog,
  Building2,
  Map as MapIcon,
  X,
  Zap,
  Footprints,
  UserCog,
  Shuffle,
  CheckCircle2,
  SlidersHorizontal,
  Film,
  Play,
  Lock,
  ShieldAlert
} from 'lucide-react';
import {
  PlayerProfile,
  MapId,
  CharacterProfileConfig,
  HudStyleId,
  CareerChapterModel,
  GameLanguage
} from '../types/game';
import {
  GAME_MAPS,
  DEFAULT_CHARACTER,
  CHARACTER_OPTIONS,
  DIFFICULTY_PRESETS,
  getDifficultyPreset
} from '../data/gameData';
import { CharacterPreviewSvg } from './CharacterPreviewSvg';
import { HudStyleSelector } from './HudStyleSelector';
import {
  normalizeLanguage,
  t,
  localizeCareerChapter,
  localizeMapInfo,
  localizeDifficulty,
  localizeHudStyle
} from '../i18n/translations';

interface CareerScreenProps {
  profile: PlayerProfile;
  careerChapters: CareerChapterModel[];
  onBack: () => void;
  onSelectMap: (mapId: MapId) => void;
  onUpdateProfile: (updates: Partial<PlayerProfile>) => void;
  onStartFreeRoam: (mapId?: MapId, time?: string, weather?: string) => void;
  onStartCareerChapter: (chapter: CareerChapterModel) => void;
  onWatchCareerCutscene: (chapter: CareerChapterModel) => void;
}

type CareerTab = 'creator' | 'chapters' | 'world';

const CAREER_UI: Record<GameLanguage, {
  tabCreator: string;
  tabChapters: string;
  tabWorld: string;
  savedToast: string;
  studio: string;
  editing: string;
  newProfile: string;
  origin: string;
  random: string;
  defaults: string;
  sec1: string;
  charName: string;
  callsign: string;
  sec2: string;
  skinTone: string;
  bodyBuild: string;
  hairHelmet: string;
  hairColor: string;
  accessory: string;
  sec3: string;
  jacket: string;
  shirt: string;
  pants: string;
  shoes: string;
  saveCharHud: string;
  saveAndEnter: string;
  journeyOf: string;
  chaptersSub: string;
  goOpenWorld: string;
  available: string;
  objective: string;
  activeId: string;
  editCharHud: string;
  statsTitle: string;
  wins: string;
  escapes: string;
  cops: string;
  repLvl: string;
  freeMaps: string;
  viewAtlas: string;
  selected: string;
  enterWorld: string;
}> = {
  pt: {
    tabCreator: 'Personagem & HUD',
    tabChapters: 'Capítulos & Cenas',
    tabWorld: 'Open World',
    savedToast: 'Personagem, nome e HUD salvos na carreira com sucesso.',
    studio: 'Estúdio do Piloto',
    editing: 'EDITANDO',
    newProfile: 'NOVO PERFIL',
    origin: 'Origem',
    random: 'Aleatório',
    defaults: 'Padrão',
    sec1: '1. Identidade & Origem na Carreira',
    charName: 'Nome do Personagem',
    callsign: 'Codinome nas Ruas',
    sec2: '2. Corpo, Rosto, Cabelo & Acessório',
    skinTone: 'Tom de Pele',
    bodyBuild: 'Porte Físico',
    hairHelmet: 'Cabelo / Capacete',
    hairColor: 'Cor do Cabelo',
    accessory: 'Acessório Facial',
    sec3: '3. Vestuário & Cores (Aplicado no 3D)',
    jacket: 'Jaqueta',
    shirt: 'Camisa Interna',
    pants: 'Calça',
    shoes: 'Tênis / Bota',
    saveCharHud: 'Salvar Personagem & HUD',
    saveAndEnter: 'Salvar & Entrar em',
    journeyOf: 'Jornada de',
    chaptersSub: 'Cada capítulo traz uma cena cinematográfica 3D com o seu personagem personalizado.',
    goOpenWorld: 'Ir para Open World',
    available: 'Disponível',
    objective: 'Objetivo',
    activeId: 'Identidade Ativa',
    editCharHud: 'Editar Personagem & HUD',
    statsTitle: 'Estatísticas de Carreira',
    wins: 'Vitórias',
    escapes: 'Fugas',
    cops: 'Viaturas',
    repLvl: 'Nível REP',
    freeMaps: 'Exploração Livre (3 Mapas)',
    viewAtlas: 'Ver Atlas',
    selected: 'SELECIONADO',
    enterWorld: 'Entrar no Open World'
  },
  en: {
    tabCreator: 'Character & HUD',
    tabChapters: 'Chapters & Scenes',
    tabWorld: 'Open World',
    savedToast: 'Character, name, and HUD layout saved successfully.',
    studio: 'Driver Studio',
    editing: 'EDITING',
    newProfile: 'NEW PROFILE',
    origin: 'Origin',
    random: 'Randomize',
    defaults: 'Reset',
    sec1: '1. Identity & Career Origin',
    charName: 'Character Name',
    callsign: 'Street Callsign',
    sec2: '2. Body, Face, Hair & Accessory',
    skinTone: 'Skin Tone',
    bodyBuild: 'Body Build',
    hairHelmet: 'Hair / Helmet',
    hairColor: 'Hair Color',
    accessory: 'Facial Accessory',
    sec3: '3. Outfit & Colors (Applied in 3D)',
    jacket: 'Jacket',
    shirt: 'Undershirt',
    pants: 'Pants',
    shoes: 'Shoes / Boots',
    saveCharHud: 'Save Character & HUD',
    saveAndEnter: 'Save & Enter',
    journeyOf: 'Career of',
    chaptersSub: 'Each chapter features a 3D cinematic scene with your custom driver.',
    goOpenWorld: 'Go to Open World',
    available: 'Available',
    objective: 'Objective',
    activeId: 'Active Identity',
    editCharHud: 'Edit Character & HUD',
    statsTitle: 'Career Statistics',
    wins: 'Wins',
    escapes: 'Escapes',
    cops: 'Units Wrecked',
    repLvl: 'REP Level',
    freeMaps: 'Free Roam (3 Maps)',
    viewAtlas: 'View Atlas',
    selected: 'SELECTED',
    enterWorld: 'Enter Open World'
  },
  es: {
    tabCreator: 'Personaje y HUD',
    tabChapters: 'Capítulos y Escenas',
    tabWorld: 'Mundo Abierto',
    savedToast: 'Personaje, nombre y HUD guardados correctamente.',
    studio: 'Estudio del Piloto',
    editing: 'EDITANDO',
    newProfile: 'NUEVO PERFIL',
    origin: 'Origen',
    random: 'Aleatorio',
    defaults: 'Por Defecto',
    sec1: '1. Identidad y Origen',
    charName: 'Nombre del Personaje',
    callsign: 'Apodo Callejero',
    sec2: '2. Cuerpo, Rostro, Cabello y Accesorio',
    skinTone: 'Tono de Piel',
    bodyBuild: 'Complexión',
    hairHelmet: 'Cabello / Casco',
    hairColor: 'Color de Cabello',
    accessory: 'Accesorio Facial',
    sec3: '3. Vestuario y Colores (Aplicado en 3D)',
    jacket: 'Chaqueta',
    shirt: 'Camiseta',
    pants: 'Pantalón',
    shoes: 'Zapatillas / Botas',
    saveCharHud: 'Guardar Personaje y HUD',
    saveAndEnter: 'Guardar y Entrar a',
    journeyOf: 'Trayectoria de',
    chaptersSub: 'Cada capítulo incluye una cinemática 3D con tu piloto personalizado.',
    goOpenWorld: 'Ir a Mundo Abierto',
    available: 'Disponible',
    objective: 'Objetivo',
    activeId: 'Identidad Activa',
    editCharHud: 'Editar Personaje y HUD',
    statsTitle: 'Estadísticas de Carrera',
    wins: 'Victorias',
    escapes: 'Fugas',
    cops: 'Patrullas',
    repLvl: 'Nivel REP',
    freeMaps: 'Exploración Libre (3 Mapas)',
    viewAtlas: 'Ver Atlas',
    selected: 'SELECCIONADO',
    enterWorld: 'Entrar al Mundo Abierto'
  },
  ko: {
    tabCreator: '캐릭터 및 HUD',
    tabChapters: '챕터 및 컷신',
    tabWorld: '오픈 월드',
    savedToast: '캐릭터, 이름, HUD 설정이 저장되었습니다.',
    studio: '드라이버 스튜디오',
    editing: '편집 중',
    newProfile: '새 프로필',
    origin: '배경',
    random: '무작위',
    defaults: '초기화',
    sec1: '1. 정체성 및 경력 배경',
    charName: '캐릭터 이름',
    callsign: '콜사인',
    sec2: '2. 체형, 헤어 및 액세서리',
    skinTone: '피부 톤',
    bodyBuild: '체형',
    hairHelmet: '헤어 / 헬멧',
    hairColor: '머리 색상',
    accessory: '얼굴 액세서리',
    sec3: '3. 의상 및 색상 (3D 적용)',
    jacket: '재킷',
    shirt: '셔츠',
    pants: '바지',
    shoes: '신발 / 부츠',
    saveCharHud: '캐릭터 및 HUD 저장',
    saveAndEnter: '저장 후 입장:',
    journeyOf: '여정:',
    chaptersSub: '각 챕터마다 커스텀 캐릭터가 등장하는 3D 시네마틱 컷신이 재생됩니다.',
    goOpenWorld: '오픈 월드로 이동',
    available: '진행 가능',
    objective: '목표',
    activeId: '활성 프로필',
    editCharHud: '캐릭터 및 HUD 편집',
    statsTitle: '커리어 통계',
    wins: '승리',
    escapes: '탈출',
    cops: '제압한 순찰차',
    repLvl: 'REP 레벨',
    freeMaps: '자유 탐험 (3개 지역)',
    viewAtlas: '아틀라스 보기',
    selected: '선택됨',
    enterWorld: '오픈 월드 입장'
  },
  zh: {
    tabCreator: '角色与 HUD',
    tabChapters: '章节与剧情',
    tabWorld: '开放世界',
    savedToast: '角色外观、名称与 HUD 配置已保存。',
    studio: '车手工作室',
    editing: '编辑中',
    newProfile: '新建档案',
    origin: '出身背景',
    random: '随机外观',
    defaults: '恢复默认',
    sec1: '1. 身份与生涯出身',
    charName: '角色名称',
    callsign: '街头代号',
    sec2: '2. 体型、发型与配饰',
    skinTone: '肤色',
    bodyBuild: '体型',
    hairHelmet: '发型 / 头盔',
    hairColor: '发色',
    accessory: '面部配饰',
    sec3: '3. 服装与配色（实时应用到 3D）',
    jacket: '夹克',
    shirt: '内搭',
    pants: '长裤',
    shoes: '鞋靴',
    saveCharHud: '保存角色与 HUD',
    saveAndEnter: '保存并进入',
    journeyOf: '生涯历程：',
    chaptersSub: '每一章都包含由你自定义角色出演的 3D 电影级过场动画。',
    goOpenWorld: '前往开放世界',
    available: '可游玩',
    objective: '目标',
    activeId: '当前身份',
    editCharHud: '编辑角色与 HUD',
    statsTitle: '生涯数据统计',
    wins: '胜场',
    escapes: '成功逃脱',
    cops: '摧毁警车',
    repLvl: '声望等级',
    freeMaps: '自由探索（3 座城市）',
    viewAtlas: '查看地图全览',
    selected: '已选定',
    enterWorld: '进入开放世界'
  }
};

export const CareerScreen: React.FC<CareerScreenProps> = ({
  profile,
  careerChapters,
  onBack,
  onSelectMap,
  onUpdateProfile,
  onStartFreeRoam,
  onStartCareerChapter,
  onWatchCareerCutscene
}) => {
  const lang = normalizeLanguage(profile.language);
  const ui = CAREER_UI[lang];

  const [activeTab, setActiveTab] = useState<CareerTab>(
    profile.careerCreated ? 'chapters' : 'creator'
  );
  const [showMapPreview, setShowMapPreview] = useState(false);
  const [worldTime, setWorldTime] = useState<'day' | 'afternoon' | 'night' | 'dawn' | 'dynamic'>('day');
  const [worldWeather, setWorldWeather] = useState<'sunny' | 'rain' | 'fog' | 'dynamic'>('sunny');

  const [nameDraft, setNameDraft] = useState<string>(profile.name);
  const [nicknameDraft, setNicknameDraft] = useState<string>(profile.nickname);
  const [charDraft, setCharDraft] = useState<CharacterProfileConfig>(
    profile.character ?? DEFAULT_CHARACTER
  );
  const [hudDraft, setHudDraft] = useState<HudStyleId>(profile.hudStyle ?? 'tactical');
  const [savedToast, setSavedToast] = useState<boolean>(false);

  const activeMap = GAME_MAPS.find((m) => m.id === profile.selectedTrackId) || GAME_MAPS[0];
  const activeMapInfo = localizeMapInfo(activeMap.id, lang);

  const currentOrigin =
    CHARACTER_OPTIONS.originStories.find((o) => o.id === charDraft.originStory) ??
    CHARACTER_OPTIONS.originStories[0];
  const currentHudLabel = localizeHudStyle(profile.hudStyle ?? hudDraft, lang);

  const updateChar = (patch: Partial<CharacterProfileConfig>) => {
    setCharDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleRandomize = () => {
    const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const prefixes = ['Sombra', 'Vulto', 'Ápice', 'Corvo', 'Vetor', 'Kuro'];
    const num = Math.floor(10 + Math.random() * 89);

    setNicknameDraft(`${pick(prefixes)}_${num}`);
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

  const handleResetCharacter = () => {
    setNameDraft('Piloto Novo');
    setNicknameDraft('Sombra_01');
    setCharDraft(DEFAULT_CHARACTER);
    setHudDraft('tactical');
  };

  const persistCharacterAndHud = (goToWorld: boolean, launchImmediately = false) => {
    const cleanName = nameDraft.trim() || 'Piloto Novo';
    const cleanNick = nicknameDraft.trim() || 'Sombra_01';
    setNameDraft(cleanName);
    setNicknameDraft(cleanNick);

    onUpdateProfile({
      name: cleanName,
      nickname: cleanNick,
      character: charDraft,
      hudStyle: hudDraft,
      careerCreated: true
    });

    if (launchImmediately) {
      onStartFreeRoam(activeMap.id);
      return;
    }

    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2600);
    if (goToWorld) {
      setActiveTab('world');
    }
  };

  const renderBiomeIcon = (biome: 'city' | 'forest' | 'desert', selected: boolean) => {
    const cls = `w-4 h-4 ${selected ? 'text-[#b3893b]' : 'text-zinc-500'}`;
    if (biome === 'forest') return <Trees className={cls} />;
    if (biome === 'desert') return <Sun className={cls} />;
    return <Building2 className={cls} />;
  };

  return (
    <div className="w-full h-full min-h-screen bg-zinc-950 text-zinc-100 flex flex-col p-4 sm:p-6 overflow-y-auto">
      <header className="max-w-5xl mx-auto w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-600 text-zinc-200 hover:text-white transition shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-zinc-50">
              {t(lang, 'career.title')}
            </h1>
            <p className="text-xs text-zinc-400">{t(lang, 'career.subtitle')}</p>
          </div>
        </div>

        {/* Mode Switch Tabs */}
        <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 p-1 rounded-lg self-start sm:self-auto flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('creator')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'creator'
                ? 'bg-stone-200 text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <UserCog className="w-3.5 h-3.5" />
            <span>{ui.tabCreator}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('chapters')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'chapters'
                ? 'bg-stone-200 text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            <span>{ui.tabChapters}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('world')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'world'
                ? 'bg-stone-200 text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>{ui.tabWorld}</span>
          </button>
        </div>
      </header>

      {savedToast && (
        <div className="max-w-5xl mx-auto w-full mt-4 bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-2.5 flex items-center gap-2 text-xs font-semibold text-stone-200">
          <CheckCircle2 className="w-4 h-4 text-[#b3893b] shrink-0" />
          <span>{ui.savedToast}</span>
        </div>
      )}

      {activeTab === 'creator' ? (
        <div key="creator" className="tab-enter max-w-5xl mx-auto w-full my-5 grid grid-cols-1 lg:grid-cols-12 gap-5 pb-8">
          <div className="lg:col-span-4 flex flex-col gap-4">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col items-center gap-4">
              <div className="w-full flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                  {ui.studio}
                </span>
                <span className="text-[10px] font-mono text-zinc-400 uppercase">
                  {profile.careerCreated ? ui.editing : ui.newProfile}
                </span>
              </div>

              <CharacterPreviewSvg
                character={charDraft}
                className="w-44 h-60 rounded-xl border border-zinc-800 shadow-xl"
              />

              <div className="w-full text-center border-t border-zinc-800 pt-3">
                <p className="font-display text-xl font-bold uppercase tracking-wide text-zinc-50 truncate">
                  {nameDraft.trim() || 'Piloto Novo'}
                </p>
                <p className="text-xs font-mono text-amber-400 truncate">
                  @{nicknameDraft.trim() || 'Sombra_01'}
                </p>
                <div className="mt-2.5 bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-left">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
                    {ui.origin}: {currentOrigin.label}
                  </span>
                  <span className="text-[11px] text-zinc-300 leading-snug block mt-0.5">
                    {currentOrigin.summary}
                  </span>
                </div>
              </div>

              <div className="w-full grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleRandomize}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 hover:border-amber-500/60 text-xs font-bold text-zinc-200 transition whitespace-nowrap"
                >
                  <Shuffle className="w-3.5 h-3.5 text-amber-400" />
                  <span>{ui.random}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetCharacter}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-400 hover:text-zinc-200 transition whitespace-nowrap"
                >
                  <span>{ui.defaults}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 flex flex-col gap-4">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                {ui.sec1}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-zinc-300">{ui.charName}</span>
                  <input
                    type="text"
                    maxLength={24}
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    placeholder="Rafael Duarte"
                    className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-zinc-300">{ui.callsign}</span>
                  <input
                    type="text"
                    maxLength={20}
                    value={nicknameDraft}
                    onChange={(e) => setNicknameDraft(e.target.value)}
                    placeholder="Apex_77"
                    className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs font-mono text-amber-300 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CHARACTER_OPTIONS.originStories.map((orig) => {
                  const selected = charDraft.originStory === orig.id;
                  return (
                    <button
                      key={orig.id}
                      type="button"
                      onClick={() => updateChar({ originStory: orig.id })}
                      className={`text-left p-3 rounded-lg border transition ${
                        selected
                          ? 'bg-zinc-950 border-amber-500'
                          : 'bg-zinc-950/60 border-zinc-800 hover:border-zinc-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-bold ${selected ? 'text-amber-400' : 'text-zinc-100'}`}>
                          {orig.label}
                        </span>
                        <span className="text-[10px] font-mono text-zinc-500">{orig.bonus}</span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-1 leading-snug">{orig.summary}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                {ui.sec2}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-semibold text-zinc-300">{ui.skinTone}</span>
                  <div className="flex items-center gap-2 flex-wrap">
                    {CHARACTER_OPTIONS.skinTones.map((tone) => {
                      const active = charDraft.skinTone === tone.hex;
                      return (
                        <button
                          key={tone.id}
                          type="button"
                          onClick={() => updateChar({ skinTone: tone.hex })}
                          title={tone.label}
                          className={`w-8 h-8 rounded-lg border-2 transition ${
                            active ? 'border-amber-400 scale-105' : 'border-zinc-700 hover:border-zinc-500'
                          }`}
                          style={{ backgroundColor: tone.hex }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-semibold text-zinc-300">{ui.bodyBuild}</span>
                  <div className="grid grid-cols-3 gap-2">
                    {CHARACTER_OPTIONS.builds.map((b) => {
                      const active = charDraft.build === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => updateChar({ build: b.id })}
                          className={`py-2 px-2 rounded-lg border text-xs font-bold transition ${
                            active
                              ? 'bg-zinc-950 border-amber-500 text-amber-400'
                              : 'bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                          }`}
                        >
                          {b.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-semibold text-zinc-300">{ui.hairHelmet}</span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {CHARACTER_OPTIONS.hairStyles.map((hs) => {
                    const active = charDraft.hairStyle === hs.id;
                    return (
                      <button
                        key={hs.id}
                        type="button"
                        onClick={() => updateChar({ hairStyle: hs.id })}
                        className={`py-2 px-2.5 rounded-lg border text-xs font-semibold transition ${
                          active
                            ? 'bg-zinc-950 border-amber-500 text-amber-400'
                            : 'bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        {hs.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-semibold text-zinc-300">{ui.hairColor}</span>
                  <div className="flex items-center gap-2 flex-wrap">
                    {CHARACTER_OPTIONS.hairColors.map((hc) => {
                      const active = charDraft.hairColor === hc.hex;
                      return (
                        <button
                          key={hc.id}
                          type="button"
                          onClick={() => updateChar({ hairColor: hc.hex })}
                          title={hc.label}
                          className={`w-7 h-7 rounded-lg border-2 transition ${
                            active ? 'border-amber-400 scale-105' : 'border-zinc-700 hover:border-zinc-500'
                          }`}
                          style={{ backgroundColor: hc.hex }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-semibold text-zinc-300">{ui.accessory}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {CHARACTER_OPTIONS.accessories.map((acc) => {
                      const active = charDraft.accessory === acc.id;
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => updateChar({ accessory: acc.id })}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition ${
                            active
                              ? 'bg-zinc-950 border-amber-500 text-amber-400'
                              : 'bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                          }`}
                        >
                          {acc.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                {ui.sec3}
              </h2>

              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-semibold text-zinc-300">Estilo do Traje / Jaqueta</span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {CHARACTER_OPTIONS.jacketStyles.map((js) => {
                    const active = (charDraft.jacketStyle ?? 'bomber') === js.id;
                    return (
                      <button
                        key={js.id}
                        type="button"
                        onClick={() => updateChar({ jacketStyle: js.id })}
                        className={`py-2 px-2 rounded-lg border text-[11px] font-semibold transition truncate whitespace-nowrap ${
                          active
                            ? 'bg-zinc-950 border-amber-500 text-amber-400'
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
                  <span className="text-[11px] font-semibold text-zinc-300">Acabamento do Traje</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {CHARACTER_OPTIONS.jacketFinishes.map((jf) => {
                      const active = (charDraft.jacketFinish ?? 'leather') === jf.id;
                      return (
                        <button
                          key={jf.id}
                          type="button"
                          onClick={() => updateChar({ jacketFinish: jf.id })}
                          className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold transition truncate ${
                            active
                              ? 'bg-zinc-950 border-amber-500 text-amber-400'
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
                          className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold transition truncate ${
                            active
                              ? 'bg-zinc-950 border-amber-500 text-amber-400'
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
                  <span className="text-[11px] font-semibold text-zinc-300">Brasão / Decalque do Traje</span>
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
                              ? 'bg-zinc-950 border-amber-500 text-amber-400'
                              : 'bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                          }`}
                        >
                          {em.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-zinc-300">Cor de Detalhe / Viseira</span>
                  <div className="flex items-center gap-2 flex-wrap">
                    {CHARACTER_OPTIONS.accentColors.map((ac) => (
                      <button
                        key={ac.hex}
                        type="button"
                        onClick={() => updateChar({ accentColor: ac.hex })}
                        title={ac.label}
                        className={`w-7 h-7 rounded-lg border-2 transition ${
                          (charDraft.accentColor ?? '#b3893b') === ac.hex
                            ? 'border-amber-400 scale-105'
                            : 'border-zinc-700 hover:border-zinc-500'
                        }`}
                        style={{ backgroundColor: ac.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-zinc-800/80">
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-zinc-300">{ui.jacket}</span>
                  <div className="flex items-center gap-2 flex-wrap">
                    {CHARACTER_OPTIONS.jacketColors.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => updateChar({ jacketColor: c.hex })}
                        title={c.label}
                        className={`w-7 h-7 rounded-lg border-2 transition ${
                          charDraft.jacketColor === c.hex
                            ? 'border-amber-400 scale-105'
                            : 'border-zinc-700 hover:border-zinc-500'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-zinc-300">{ui.shirt}</span>
                  <div className="flex items-center gap-2 flex-wrap">
                    {CHARACTER_OPTIONS.shirtColors.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => updateChar({ shirtColor: c.hex })}
                        title={c.label}
                        className={`w-7 h-7 rounded-lg border-2 transition ${
                          charDraft.shirtColor === c.hex
                            ? 'border-amber-400 scale-105'
                            : 'border-zinc-700 hover:border-zinc-500'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-zinc-300">{ui.pants}</span>
                  <div className="flex items-center gap-2 flex-wrap">
                    {CHARACTER_OPTIONS.pantsColors.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => updateChar({ pantsColor: c.hex })}
                        title={c.label}
                        className={`w-7 h-7 rounded-lg border-2 transition ${
                          charDraft.pantsColor === c.hex
                            ? 'border-amber-400 scale-105'
                            : 'border-zinc-700 hover:border-zinc-500'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-zinc-300">{ui.shoes}</span>
                  <div className="flex items-center gap-2 flex-wrap">
                    {CHARACTER_OPTIONS.shoeColors.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => updateChar({ shoeColor: c.hex })}
                        title={c.label}
                        className={`w-7 h-7 rounded-lg border-2 transition ${
                          charDraft.shoeColor === c.hex
                            ? 'border-amber-400 scale-105'
                            : 'border-zinc-700 hover:border-zinc-500'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-4">
              <HudStyleSelector selectedHud={hudDraft} onSelect={setHudDraft} compact language={lang} />
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => persistCharacterAndHud(true, false)}
                className="flex-1 h-12 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-stone-200 font-bold text-sm transition whitespace-nowrap"
              >
                {ui.saveCharHud}
              </button>
              <button
                type="button"
                onClick={() => persistCharacterAndHud(false, true)}
                className="flex-1 h-12 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 font-bold text-sm transition flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Home className="w-4 h-4" />
                <span>{ui.saveAndEnter} {activeMapInfo.name}</span>
              </button>
            </div>
          </div>
        </div>
      ) : activeTab === 'chapters' ? (
        <div key="chapters" className="tab-enter max-w-4xl mx-auto w-full flex flex-col gap-4 my-6 pb-8">
          <div className="bg-zinc-900/80 border border-zinc-800 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
                {ui.journeyOf} {profile.name} (@{profile.nickname})
              </span>
              <p className="text-xs text-zinc-300 mt-0.5 leading-relaxed">
                {ui.chaptersSub}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('world')}
              className="px-3.5 py-2 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-zinc-200 transition whitespace-nowrap shrink-0"
            >
              {ui.goOpenWorld}
            </button>
          </div>

          {careerChapters.map((chapter) => {
            const loc = localizeCareerChapter(chapter.id, chapter, lang);
            return (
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
                        {loc.title}
                      </span>
                      {chapter.completed ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-400 font-bold uppercase">
                          <CheckCircle2 className="w-3 h-3" /> {t(lang, 'common.completed')}
                        </span>
                      ) : chapter.unlocked ? (
                        <span className="text-[10px] font-mono text-zinc-300 font-bold uppercase">
                          · {ui.available}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-zinc-500 font-bold uppercase">
                          <Lock className="w-3 h-3" /> {t(lang, 'common.locked')}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-zinc-100 mt-1">{loc.subtitle}</h3>
                  </div>
                </div>

                <p className="text-xs text-zinc-400 mt-3 leading-relaxed">{loc.briefing}</p>

                <div className="mt-3 bg-zinc-950 border border-zinc-800 px-3 py-2 rounded-lg text-xs font-medium text-zinc-200 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>{ui.objective}: {loc.objectiveText}</span>
                </div>

                <div className="mt-4 pt-3 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-zinc-500 block">{t(lang, 'story.reward')}</span>
                    <span className="text-xs font-mono font-bold text-amber-400 tabular-nums">
                      ${chapter.rewardCash.toLocaleString()} + {chapter.rewardRep} {t(lang, 'common.rep')}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!chapter.unlocked}
                      onClick={() => onWatchCareerCutscene(chapter)}
                      className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border font-bold text-xs transition whitespace-nowrap ${
                        chapter.unlocked
                          ? 'bg-zinc-950 hover:bg-zinc-800 border-zinc-700 hover:border-amber-500/70 text-amber-300 cursor-pointer'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-600 cursor-not-allowed'
                      }`}
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>{t(lang, 'story.watchCutscene')}</span>
                    </button>
                    <button
                      type="button"
                      disabled={!chapter.unlocked}
                      onClick={() => onStartCareerChapter(chapter)}
                      className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-bold text-xs transition whitespace-nowrap ${
                        chapter.unlocked
                          ? 'bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 cursor-pointer'
                          : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
                      }`}
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>{t(lang, 'career.startStage')}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div key="world" className="tab-enter max-w-4xl mx-auto w-full flex flex-col gap-5 my-6 pb-8">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <CharacterPreviewSvg
                character={profile.character ?? DEFAULT_CHARACTER}
                className="w-16 h-22 rounded-lg border border-zinc-800 shrink-0"
              />
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
                  {ui.activeId} · HUD {currentHudLabel}
                </span>
                <h2 className="font-display text-xl font-bold uppercase text-zinc-50">
                  {profile.name}{' '}
                  <span className="text-sm font-mono text-zinc-400 lowercase">@{profile.nickname}</span>
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">{currentOrigin.label} · {currentOrigin.summary}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('creator')}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 hover:border-amber-500/60 text-xs font-bold text-amber-400 transition whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{ui.editCharHud}</span>
            </button>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <h2 className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" /> {ui.statsTitle}
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div className="bg-zinc-950 border border-zinc-800 p-3.5 rounded-lg text-center">
                <span className="text-2xl font-mono font-bold text-zinc-100 tabular-nums">
                  {profile.careerWins}
                </span>
                <span className="text-[11px] text-zinc-500 font-semibold block mt-1">{ui.wins}</span>
              </div>

              <div className="bg-zinc-950 border border-zinc-800 p-3.5 rounded-lg text-center">
                <span className="text-2xl font-mono font-bold text-zinc-100 tabular-nums">
                  {profile.totalEscapes}
                </span>
                <span className="text-[11px] text-zinc-500 font-semibold block mt-1">{ui.escapes}</span>
              </div>

              <div className="bg-zinc-950 border border-zinc-800 p-3.5 rounded-lg text-center">
                <span className="text-2xl font-mono font-bold text-zinc-100 tabular-nums">
                  {profile.copsDestroyed}
                </span>
                <span className="text-[11px] text-zinc-500 font-semibold block mt-1">{ui.cops}</span>
              </div>

              <div className="bg-zinc-950 border border-zinc-800 p-3.5 rounded-lg text-center">
                <span className="text-2xl font-mono font-bold text-amber-400 tabular-nums">
                  {profile.repLevel}
                </span>
                <span className="text-[11px] text-zinc-500 font-semibold block mt-1">{ui.repLvl}</span>
              </div>
            </div>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-400" />
                <div>
                  <h2 className="text-sm font-bold text-zinc-100 uppercase tracking-wider">
                    Modo Mundo Aberto · Estilo GTA (Free Roam)
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Liberdade total para explorar os 3 territórios, entrar em todas as casas e prédios, interagir com pedestres e fugir da polícia!
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMapPreview(true)}
                className="flex items-center gap-1.5 text-xs font-semibold text-amber-400 bg-zinc-950 border border-zinc-800 hover:border-zinc-600 px-3.5 py-2 rounded-lg transition shrink-0"
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>{ui.viewAtlas}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {GAME_MAPS.map((map) => {
                const selected = map.id === activeMap.id;
                const mapInfo = localizeMapInfo(map.id, lang);
                return (
                  <button
                    key={map.id}
                    type="button"
                    onClick={() => onSelectMap(map.id)}
                    className={`text-left p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                      selected
                        ? 'bg-zinc-950 border-amber-500 ring-1 ring-amber-500/40'
                        : 'bg-zinc-950/60 border-zinc-800 hover:border-zinc-600'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        {renderBiomeIcon(map.biome, selected)}
                        <span
                          className={`text-[10px] font-mono font-bold uppercase ${
                            selected ? 'text-amber-400' : 'text-zinc-500'
                          }`}
                        >
                          {selected ? ui.selected : map.biome.toUpperCase()}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-zinc-100 mt-2">{mapInfo.name}</h3>
                      <p className="text-[11px] text-amber-400 font-medium">{mapInfo.subtitle}</p>
                      <p className="text-[11px] text-zinc-400 mt-1.5 leading-relaxed">{mapInfo.description}</p>
                    </div>
                    <p className="text-[10px] text-zinc-500 pt-1 leading-snug font-mono">
                      {mapInfo.districts.join(' · ')}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-zinc-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block mb-2">
                  Horário do Dia
                </span>
                <div className="grid grid-cols-5 gap-1.5">
                  {[
                    { id: 'day', label: 'Dia', Icon: Sun },
                    { id: 'afternoon', label: 'Tarde', Icon: Sunset },
                    { id: 'night', label: 'Noite', Icon: Moon },
                    { id: 'dawn', label: 'Madrug.', Icon: Moon },
                    { id: 'dynamic', label: 'Dinâm.', Icon: Clock }
                  ].map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setWorldTime(id as any)}
                      className={`py-2 px-1 rounded-lg border text-xs font-bold transition flex flex-col items-center gap-1 ${
                        worldTime === id
                          ? 'bg-zinc-950 border-[#b3893b] text-stone-100'
                          : 'bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 ${worldTime === id ? 'text-[#b3893b]' : 'text-zinc-500'}`} />
                      <span className="text-[10px]">{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block mb-2">
                  Condição Climática
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { id: 'sunny', label: 'Sol', Icon: Sun },
                    { id: 'rain', label: 'Chuva', Icon: CloudRain },
                    { id: 'fog', label: 'Neblina', Icon: CloudFog },
                    { id: 'dynamic', label: 'Dinâm.', Icon: Zap }
                  ].map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setWorldWeather(id as any)}
                      className={`py-2 px-1 rounded-lg border text-xs font-bold transition flex flex-col items-center gap-1 ${
                        worldWeather === id
                          ? 'bg-zinc-950 border-[#b3893b] text-stone-100'
                          : 'bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 ${worldWeather === id ? 'text-[#b3893b]' : 'text-zinc-500'}`} />
                      <span className="text-[10px]">{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-zinc-800">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  {t(lang, 'title.difficultyLabel')} & Nível de Perseguição Policial
                </span>
                <span className="text-[11px] font-mono text-stone-300">
                  {localizeDifficulty(getDifficultyPreset(profile.difficulty).id, lang).policeLabel} ·{' '}
                  {localizeDifficulty(getDifficultyPreset(profile.difficulty).id, lang).npcLabel}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {DIFFICULTY_PRESETS.map((preset) => {
                  const selected = getDifficultyPreset(profile.difficulty).id === preset.id;
                  const diffInfo = localizeDifficulty(preset.id, lang);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onUpdateProfile({ difficulty: preset.id })}
                      className={`py-2 px-2 rounded-lg border text-xs font-bold whitespace-nowrap transition ${
                        selected
                          ? 'bg-zinc-950 border-[#b3893b] text-stone-100'
                          : 'bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:border-zinc-600'
                      }`}
                    >
                      {diffInfo.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={() => onStartFreeRoam(activeMap.id, worldTime, worldWeather)}
              className="mt-1 flex items-center justify-center gap-2 w-full h-13 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 font-display font-bold text-sm tracking-wide uppercase transition active:scale-[0.99]"
            >
              <Footprints className="w-4 h-4" />
              <span>
                {ui.enterWorld} · Mansão L&M (A Pé)
              </span>
            </button>
          </div>
        </div>
      )}

      {showMapPreview && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setShowMapPreview(false)}
        >
          <div
            className="relative max-w-3xl w-full bg-zinc-900 border border-zinc-700 rounded-xl p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800 mb-3">
              <span className="text-sm font-bold text-zinc-100">
                Atlas Oficial: The Jounnte · The Chamed · The Laymed
              </span>
              <button
                onClick={() => setShowMapPreview(false)}
                className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src="/assets/aistudio/1795733062242_b5391972.jpg"
              alt="Mapa Oficial Grand Proved It"
              className="w-full max-h-[75vh] object-contain rounded-lg bg-[#ebeae6]"
            />
          </div>
        </div>
      )}
    </div>
  );
};
