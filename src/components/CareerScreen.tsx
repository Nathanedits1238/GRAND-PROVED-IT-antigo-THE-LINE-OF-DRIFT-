import React, { useState } from 'react';
import {
  ArrowLeft,
  Home,
  Trophy,
  Compass,
  Trees,
  Sun,
  Building2,
  Map as MapIcon,
  X,
  Car,
  Zap,
  Bike,
  Wind,
  Footprints,
  UserCog,
  Shuffle,
  CheckCircle2,
  SlidersHorizontal
} from 'lucide-react';
import {
  PlayerProfile,
  MapId,
  LocomotionMode,
  CharacterProfileConfig,
  HudStyleId
} from '../types/game';
import {
  GAME_MAPS,
  LOCOMOTION_MODES,
  DEFAULT_CHARACTER,
  CHARACTER_OPTIONS,
  HUD_STYLES,
  DIFFICULTY_PRESETS,
  getDifficultyPreset
} from '../data/gameData';
import { CharacterPreviewSvg } from './CharacterPreviewSvg';
import { HudStyleSelector } from './HudStyleSelector';

interface CareerScreenProps {
  profile: PlayerProfile;
  onBack: () => void;
  onSelectMap: (mapId: MapId) => void;
  onSelectLocomotion: (mode: LocomotionMode) => void;
  onUpdateProfile: (updates: Partial<PlayerProfile>) => void;
  onStartFreeRoam: (mapId?: MapId) => void;
}

type CareerTab = 'creator' | 'world';

export const CareerScreen: React.FC<CareerScreenProps> = ({
  profile,
  onBack,
  onSelectMap,
  onSelectLocomotion,
  onUpdateProfile,
  onStartFreeRoam
}) => {
  const [activeTab, setActiveTab] = useState<CareerTab>(
    profile.careerCreated ? 'world' : 'creator'
  );
  const [showMapPreview, setShowMapPreview] = useState(false);

  const [nameDraft, setNameDraft] = useState<string>(profile.name);
  const [nicknameDraft, setNicknameDraft] = useState<string>(profile.nickname);
  const [charDraft, setCharDraft] = useState<CharacterProfileConfig>(
    profile.character ?? DEFAULT_CHARACTER
  );
  const [hudDraft, setHudDraft] = useState<HudStyleId>(profile.hudStyle ?? 'tactical');
  const [savedToast, setSavedToast] = useState<boolean>(false);

  const activeMap = GAME_MAPS.find((m) => m.id === profile.selectedTrackId) || GAME_MAPS[0];
  const activeLocomotion =
    LOCOMOTION_MODES.find((m) => m.id === (profile.selectedLocomotion ?? 'car')) ||
    LOCOMOTION_MODES[0];

  const currentOrigin =
    CHARACTER_OPTIONS.originStories.find((o) => o.id === charDraft.originStory) ??
    CHARACTER_OPTIONS.originStories[0];
  const currentHudInfo =
    HUD_STYLES.find((h) => h.id === (profile.hudStyle ?? hudDraft)) ?? HUD_STYLES[0];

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
      originStory: pick(CHARACTER_OPTIONS.originStories).id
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
    const cls = `w-4 h-4 ${selected ? 'text-amber-400' : 'text-zinc-400'}`;
    if (biome === 'forest') return <Trees className={cls} />;
    if (biome === 'desert') return <Sun className={cls} />;
    return <Building2 className={cls} />;
  };

  const renderModeIcon = (m: LocomotionMode) => {
    if (m === 'car') return <Car className="w-4 h-4" />;
    if (m === 'motorcycle') return <Zap className="w-4 h-4" />;
    if (m === 'bicycle') return <Bike className="w-4 h-4" />;
    if (m === 'skateboard') return <Wind className="w-4 h-4" />;
    return <Footprints className="w-4 h-4" />;
  };

  return (
    <div className="w-full h-full min-h-screen bg-zinc-950 text-zinc-100 flex flex-col p-4 sm:p-6 overflow-y-auto">
      <header className="max-w-5xl mx-auto w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-amber-500/70 text-zinc-200 hover:text-amber-400 transition shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-zinc-50">
              Carreira & Criação de Personagem
            </h1>
            <p className="text-xs text-zinc-400">
              Crie seu piloto do zero, defina nome, visual, estilo de HUD e explore os 3 territórios
            </p>
          </div>
        </div>

        {/* Mode Switch Tabs */}
        <div className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 p-1 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('creator')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'creator'
                ? 'bg-amber-500 text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <UserCog className="w-3.5 h-3.5" />
            <span>Personagem & HUD</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('world')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition whitespace-nowrap ${
              activeTab === 'world'
                ? 'bg-amber-500 text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Open World</span>
          </button>
        </div>
      </header>

      {savedToast && (
        <div className="max-w-5xl mx-auto w-full mt-4 bg-zinc-900 border border-amber-500/70 rounded-xl px-4 py-2.5 flex items-center gap-2 text-xs font-semibold text-amber-300">
          <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
          <span>Personagem, nome e HUD salvos na carreira com sucesso.</span>
        </div>
      )}

      {activeTab === 'creator' ? (
        <div className="max-w-5xl mx-auto w-full my-5 grid grid-cols-1 lg:grid-cols-12 gap-5 pb-8">
          {/* Left Column: Live Preview & Identity Summary */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col items-center gap-4">
              <div className="w-full flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                  Estúdio do Piloto
                </span>
                <span className="text-[10px] font-mono text-zinc-400 uppercase">
                  {profile.careerCreated ? 'EDITANDO' : 'NOVO PERFIL'}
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
                    Origem: {currentOrigin.label}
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
                  <span>Aleatório</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetCharacter}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-400 hover:text-zinc-200 transition whitespace-nowrap"
                >
                  <span>Padrão</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: From-Scratch Customization Controls + HUD Picker */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            {/* Section 1: Name, Codename & Origin */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                1. Identidade & Origem na Carreira
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-zinc-300">Nome do Personagem</span>
                  <input
                    type="text"
                    maxLength={24}
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    placeholder="Ex: Rafael Duarte"
                    className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-zinc-300">Codinome nas Ruas</span>
                  <input
                    type="text"
                    maxLength={20}
                    value={nicknameDraft}
                    onChange={(e) => setNicknameDraft(e.target.value)}
                    placeholder="Ex: Apex_77"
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

            {/* Section 2: Physical Features, Hair & Accessory */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                2. Corpo, Rosto, Cabelo & Acessório
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Skin Tone */}
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-semibold text-zinc-300">Tom de Pele</span>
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

                {/* Body Build */}
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-semibold text-zinc-300">Porte Físico</span>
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

              {/* Hair Style */}
              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-semibold text-zinc-300">Cabelo / Capacete</span>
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
                {/* Hair Color */}
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-semibold text-zinc-300">Cor do Cabelo</span>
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

                {/* Accessories */}
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-semibold text-zinc-300">Acessório Facial</span>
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

            {/* Section 3: Full Outfit Colors */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                3. Vestuário & Cores (Aplicado no 3D)
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-zinc-300">Jaqueta</span>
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
                  <span className="text-[11px] font-semibold text-zinc-300">Camisa Interna</span>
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
                  <span className="text-[11px] font-semibold text-zinc-300">Calça</span>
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
                  <span className="text-[11px] font-semibold text-zinc-300">Tênis / Bota</span>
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

            {/* Section 4: HUD Selection */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-4">
              <HudStyleSelector selectedHud={hudDraft} onSelect={setHudDraft} compact />
            </div>

            {/* Save & Launch Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => persistCharacterAndHud(true, false)}
                className="flex-1 h-12 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-amber-500/70 text-amber-400 font-bold text-sm transition whitespace-nowrap"
              >
                Salvar Personagem & HUD
              </button>
              <button
                type="button"
                onClick={() => persistCharacterAndHud(false, true)}
                className="flex-1 h-12 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-sm transition flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Home className="w-4 h-4" />
                <span>Salvar & Entrar em {activeMap.name}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="max-w-4xl mx-auto w-full flex flex-col gap-5 my-6 pb-8">
          {/* Pilot Identity Summary Card */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <CharacterPreviewSvg
                character={profile.character ?? DEFAULT_CHARACTER}
                className="w-16 h-22 rounded-lg border border-zinc-800 shrink-0"
              />
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
                  Identidade Ativa · HUD {currentHudInfo.label}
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
              <span>Editar Personagem & HUD</span>
            </button>
          </div>

          {/* Career Stats Grid */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <h2 className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" /> Estatísticas de Carreira
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div className="bg-zinc-950 border border-zinc-800 p-3.5 rounded-lg text-center">
                <span className="text-2xl font-mono font-bold text-zinc-100 tabular-nums">
                  {profile.careerWins}
                </span>
                <span className="text-[11px] text-zinc-500 font-semibold block mt-1">Vitórias</span>
              </div>

              <div className="bg-zinc-950 border border-zinc-800 p-3.5 rounded-lg text-center">
                <span className="text-2xl font-mono font-bold text-zinc-100 tabular-nums">
                  {profile.totalEscapes}
                </span>
                <span className="text-[11px] text-zinc-500 font-semibold block mt-1">Fugas</span>
              </div>

              <div className="bg-zinc-950 border border-zinc-800 p-3.5 rounded-lg text-center">
                <span className="text-2xl font-mono font-bold text-zinc-100 tabular-nums">
                  {profile.copsDestroyed}
                </span>
                <span className="text-[11px] text-zinc-500 font-semibold block mt-1">Viaturas</span>
              </div>

              <div className="bg-zinc-950 border border-zinc-800 p-3.5 rounded-lg text-center">
                <span className="text-2xl font-mono font-bold text-amber-400 tabular-nums">
                  NV {profile.repLevel}
                </span>
                <span className="text-[11px] text-zinc-500 font-semibold block mt-1">Nível REP</span>
              </div>
            </div>
          </div>

          {/* 3-Region Map Selector */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-amber-400" />
                <h2 className="text-sm font-bold text-zinc-100 uppercase tracking-wider">
                  Exploração Livre (3 Mapas)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowMapPreview(true)}
                className="flex items-center gap-1.5 text-xs font-semibold text-amber-400 bg-zinc-950 border border-zinc-800 hover:border-zinc-600 px-3 py-1.5 rounded-lg transition"
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>Ver Atlas</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {GAME_MAPS.map((map) => {
                const selected = map.id === activeMap.id;
                return (
                  <button
                    key={map.id}
                    type="button"
                    onClick={() => onSelectMap(map.id)}
                    className={`text-left p-3.5 rounded-lg border transition-all flex flex-col justify-between gap-2 ${
                      selected
                        ? 'bg-zinc-950 border-amber-500'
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
                          {selected ? 'SELECIONADO' : map.biome.toUpperCase()}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-zinc-100 mt-2">{map.name}</h3>
                      <p className="text-[11px] text-amber-400 font-medium">{map.subtitle}</p>
                      <p className="text-[11px] text-zinc-400 mt-1.5 leading-snug">{map.description}</p>
                    </div>
                    <p className="text-[10px] text-zinc-500 pt-1 leading-snug">
                      {map.districts.join(' · ')}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Locomotion Mode Selector */}
            <div className="pt-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block mb-2">
                Locomoção Inicial ({activeLocomotion.label})
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {LOCOMOTION_MODES.map((opt) => {
                  const selected = opt.id === activeLocomotion.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectLocomotion(opt.id)}
                      className={`flex flex-col items-center justify-center gap-1 p-2.5 rounded-lg border text-xs font-bold transition ${
                        selected
                          ? 'bg-zinc-950 border-amber-500 text-amber-400'
                          : 'bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                      }`}
                    >
                      {renderModeIcon(opt.id)}
                      <span>{opt.shortLabel}</span>
                      <span className="text-[10px] font-mono text-zinc-500">{opt.topSpeedText}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Difficulty Selector (Police & NPCs) */}
            <div className="pt-1">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  Dificuldade (Polícia &amp; NPCs)
                </span>
                <span className="text-[11px] font-mono text-amber-400">
                  {getDifficultyPreset(profile.difficulty).policeLabel} · {getDifficultyPreset(profile.difficulty).npcLabel}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {DIFFICULTY_PRESETS.map((preset) => {
                  const selected = getDifficultyPreset(profile.difficulty).id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onUpdateProfile({ difficulty: preset.id })}
                      className={`py-2 px-2 rounded-lg border text-xs font-bold whitespace-nowrap transition ${
                        selected
                          ? 'bg-zinc-950 border-amber-500 text-amber-400'
                          : 'bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-600'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={() => onStartFreeRoam(activeMap.id)}
              className="mt-1 flex items-center justify-center gap-2 w-full h-12 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-sm transition active:scale-[0.99]"
            >
              <Home className="w-4 h-4" />
              <span>Entrar no Open World · {activeMap.name} ({activeLocomotion.shortLabel})</span>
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
