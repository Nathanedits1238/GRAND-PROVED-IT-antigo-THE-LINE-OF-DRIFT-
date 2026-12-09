import React, { useEffect, useState } from 'react';
import { DriftEngine } from '../game/threeEngine';
import {
  DialogueTone,
  GameLanguage,
  NearbyPedestrianInfo,
  PedestrianBodyType,
  PedestrianDisposition,
  PedestrianMemoryRecord,
  SavedCustomDialogue
} from '../types/game';
import {
  localizeDialogueTone,
  localizePedBody,
  localizePedDisposition,
  normalizeLanguage,
  t
} from '../i18n/translations';
import { audioEngine } from '../audio/audioEngine';
import {
  BookmarkPlus,
  MessageSquarePlus,
  RefreshCw,
  Send,
  Trash2,
  UserRound,
  X
} from 'lucide-react';

const SAVED_DIALOGUES_STORAGE_KEY = 'lod_saved_pedestrian_dialogues';

export const BODY_TYPE_LABELS: Record<PedestrianBodyType, string> = {
  magro: 'Magro',
  medio: 'Médio',
  gordo: 'Gordo',
  musculoso: 'Musculoso',
  atletico: 'Atlético',
  robusto: 'Robusto'
};

export const DISPOSITION_META: Record<
  PedestrianDisposition,
  { label: string; textClass: string; borderClass: string }
> = {
  neutral: {
    label: 'Neutro',
    textClass: 'text-zinc-300',
    borderClass: 'border-zinc-700 bg-zinc-900'
  },
  friendly: {
    label: 'Amigável',
    textClass: 'text-stone-200',
    borderClass: 'border-zinc-600 bg-zinc-900'
  },
  curious: {
    label: 'Curioso',
    textClass: 'text-zinc-300',
    borderClass: 'border-zinc-700 bg-zinc-900'
  },
  hostile: {
    label: 'Hostil',
    textClass: 'text-[#d4a954]',
    borderClass: 'border-[#b3893b]/60 bg-zinc-900'
  },
  scared: {
    label: 'Assustado',
    textClass: 'text-red-300',
    borderClass: 'border-red-700/80 bg-red-950/60'
  }
};

const TONE_OPTIONS: Array<{ id: DialogueTone; label: string }> = [
  { id: 'amigavel', label: 'Amigável' },
  { id: 'brincalhao', label: 'Brincalhão' },
  { id: 'pergunta', label: 'Pergunta' },
  { id: 'desculpa', label: 'Desculpa' },
  { id: 'grosseiro', label: 'Grosseiro' },
  { id: 'ameaca', label: 'Ameaça' }
];

interface PedestrianDialogueModalProps {
  isOpen: boolean;
  onClose: () => void;
  engineRef: React.MutableRefObject<DriftEngine | null>;
  nearbyPedestrian: NearbyPedestrianInfo | null;
  language?: GameLanguage;
}

export const PedestrianDialogueModal: React.FC<PedestrianDialogueModalProps> = ({
  isOpen,
  onClose,
  engineRef,
  nearbyPedestrian,
  language
}) => {
  const lang = normalizeLanguage(language);
  const [activeTab, setActiveTab] = useState<'create' | 'memories'>('create');
  const [titleInput, setTitleInput] = useState('');
  const [playerLineInput, setPlayerLineInput] = useState('');
  const [customReplyInput, setCustomReplyInput] = useState('');
  const [selectedTone, setSelectedTone] = useState<DialogueTone>('amigavel');
  const [savedDialogues, setSavedDialogues] = useState<SavedCustomDialogue[]>([]);
  const [memories, setMemories] = useState<PedestrianMemoryRecord[]>([]);
  const [manualTarget, setManualTarget] = useState<NearbyPedestrianInfo | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  const activeTarget: NearbyPedestrianInfo | null =
    manualTarget && (!nearbyPedestrian || manualTarget.npcId === nearbyPedestrian.npcId)
      ? manualTarget
      : nearbyPedestrian ?? manualTarget;

  useEffect(() => {
    if (!isOpen) {
      setManualTarget(null);
      return;
    }
    try {
      const raw = localStorage.getItem(SAVED_DIALOGUES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedCustomDialogue[];
        if (Array.isArray(parsed)) {
          setSavedDialogues(parsed);
        }
      }
    } catch {
      setSavedDialogues([]);
    }
    if (engineRef.current) {
      setMemories(engineRef.current.getPedestrianMemories());
    }
    setStatusFeedback(null);
  }, [isOpen, engineRef]);

  if (!isOpen) return null;

  const persistDialogues = (list: SavedCustomDialogue[]) => {
    setSavedDialogues(list);
    try {
      localStorage.setItem(SAVED_DIALOGUES_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // Ignore storage quota errors
    }
  };

  const refreshMemories = () => {
    if (engineRef.current) {
      setMemories(engineRef.current.getPedestrianMemories());
    }
  };

  const handleSavePreset = (silentIfEmpty = false): SavedCustomDialogue | null => {
    const cleanLine = playerLineInput.trim();
    if (!cleanLine) {
      if (!silentIfEmpty) {
        setStatusFeedback('Digite uma fala para o pedestre antes de salvar.');
      }
      return null;
    }
    const cleanTitle =
      titleInput.trim() || (cleanLine.length > 28 ? `${cleanLine.slice(0, 28)}...` : cleanLine);
    const newEntry: SavedCustomDialogue = {
      id: `dlg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      playerLine: cleanLine,
      tone: selectedTone,
      customNpcReply: customReplyInput.trim() || undefined,
      createdAt: Date.now()
    };
    const nextList = [newEntry, ...savedDialogues];
    persistDialogues(nextList);
    audioEngine.playPhoneBeep();
    setStatusFeedback(`Diálogo "${cleanTitle}" salvo.`);
    return newEntry;
  };

  const handleSpeakNow = (line: string, tone: DialogueTone, customReply?: string, alsoSave = false) => {
    const cleanLine = line.trim();
    if (!cleanLine) {
      setStatusFeedback('Escreva o que você quer dizer ao pedestre.');
      return;
    }
    if (alsoSave) {
      handleSavePreset(true);
    }

    let targetId = activeTarget?.npcId;
    if (!targetId && engineRef.current) {
      const spawned = engineRef.current.respawnPedestrian();
      if (spawned) {
        targetId = spawned.npcId;
        setManualTarget(spawned);
      }
    }
    if (!targetId || !engineRef.current) {
      setStatusFeedback('Nenhum pedestre disponível no momento.');
      return;
    }

    const updated = engineRef.current.speakToPedestrian(targetId, cleanLine, tone, customReply);
    if (updated) {
      setManualTarget(updated);
      refreshMemories();
      audioEngine.playPhoneBeep();
      setStatusFeedback(
        `${updated.name} (${BODY_TYPE_LABELS[updated.bodyType]}) respondeu e memorizou sua fala.`
      );
    }
  };

  const handleRespawnTarget = (npcId?: string) => {
    if (!engineRef.current) return;
    const respawned = engineRef.current.respawnPedestrian(npcId ?? activeTarget?.npcId);
    if (respawned) {
      setManualTarget(respawned);
      refreshMemories();
      audioEngine.playPhoneBeep();
      setStatusFeedback(
        respawned.interactionCount > 0
          ? `${respawned.name} respawnou na sua frente, lembrou do diálogo anterior e reagiu!`
          : `${respawned.name} (${BODY_TYPE_LABELS[respawned.bodyType]}) apareceu na sua frente.`
      );
    }
  };

  const handleDeleteDialogue = (id: string) => {
    const next = savedDialogues.filter((d) => d.id !== id);
    persistDialogues(next);
    audioEngine.playPhoneBeep();
  };

  const handleForgetMemory = (npcId: string) => {
    engineRef.current?.forgetPedestrianMemory(npcId);
    refreshMemories();
    if (activeTarget?.npcId === npcId) {
      setManualTarget({
        ...activeTarget,
        disposition: 'neutral',
        expression: 'neutral',
        interactionCount: 0,
        lastPlayerLine: undefined,
        lastNpcReply: undefined
      });
    }
    audioEngine.playPhoneBeep();
  };

  const targetDispMeta = activeTarget
    ? DISPOSITION_META[activeTarget.disposition]
    : DISPOSITION_META.neutral;

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/90 flex items-center justify-center p-3 sm:p-5 pointer-events-auto">
      <div className="w-full max-w-2xl max-h-[90vh] bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-zinc-100">
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-zinc-900 border border-zinc-700 flex items-center justify-center text-amber-400 shrink-0">
              <MessageSquarePlus className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-zinc-50 tracking-tight truncate">
                {t(lang, 'dialogue.title')}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-300 transition shrink-0"
            title={t(lang, 'common.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 pb-2 border-b border-zinc-800/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('create')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition border ${
                activeTab === 'create'
                  ? 'bg-stone-200 text-zinc-950 border-stone-300'
                  : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-700'
              }`}
            >
              Criar & Diálogos Salvos ({savedDialogues.length})
            </button>
            <button
              type="button"
              onClick={() => {
                refreshMemories();
                setActiveTab('memories');
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition border ${
                activeTab === 'memories'
                  ? 'bg-stone-200 text-zinc-950 border-stone-300'
                  : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-700'
              }`}
            >
              Memória dos Cidadãos ({memories.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleRespawnTarget(activeTarget?.npcId)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-amber-300 transition"
            title="Respawnar pedestre na sua frente para testar memória"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Respawnar Pedestre</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          {statusFeedback && (
            <div className="px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-amber-500/50 text-xs font-medium text-amber-200">
              {statusFeedback}
            </div>
          )}

          {/* Active Target Summary */}
          <div className="p-3.5 rounded-xl bg-zinc-900/90 border border-zinc-800 flex flex-wrap items-center justify-between gap-3">
            {activeTarget ? (
              <>
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-zinc-950 border border-zinc-700 flex items-center justify-center text-zinc-200 shrink-0">
                    <UserRound className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-zinc-50">{activeTarget.name}</span>
                      <span className="text-xs text-zinc-400">
                        {t(lang, 'dialogue.body')}: {localizePedBody(activeTarget.bodyType, lang)}
                        {activeTarget.heightCm
                          ? ` · ${t(lang, 'dialogue.height')}: ${(activeTarget.heightCm / 100).toFixed(2)}m`
                          : ''}{' '}
                        · {activeTarget.distance}m
                      </span>
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5 truncate">
                      {activeTarget.lastPlayerLine
                        ? `"${activeTarget.lastPlayerLine}"`
                        : '—'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold ${targetDispMeta.borderClass} ${targetDispMeta.textClass}`}
                  >
                    {localizePedDisposition(activeTarget.disposition, lang)} · Respawns: {activeTarget.respawnCount}
                  </span>
                </div>
              </>
            ) : (
              <div className="w-full flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-zinc-400">
                  —
                </span>
                <button
                  type="button"
                  onClick={() => handleRespawnTarget()}
                  className="px-3 py-1.5 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 text-xs font-bold transition"
                >
                  Respawn NPC
                </button>
              </div>
            )}
          </div>

          {activeTab === 'create' ? (
            <>
              <div className="p-4 rounded-xl bg-zinc-900/70 border border-zinc-800 flex flex-col gap-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <input
                      type="text"
                      value={titleInput}
                      onChange={(e) => setTitleInput(e.target.value)}
                      placeholder="..."
                      maxLength={48}
                      className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-700 focus:border-[#b3893b] outline-none text-xs text-zinc-100 placeholder:text-zinc-600"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="grid grid-cols-3 gap-1">
                      {TONE_OPTIONS.map((toneOpt) => (
                        <button
                          key={toneOpt.id}
                          type="button"
                          onClick={() => setSelectedTone(toneOpt.id)}
                          className={`px-2 py-1.5 rounded-md text-[11px] font-semibold border transition ${
                            selectedTone === toneOpt.id
                              ? 'bg-stone-200 text-zinc-950 border-stone-300'
                              : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                          }`}
                        >
                          {localizeDialogueTone(toneOpt.id, lang)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <textarea
                    rows={2}
                    value={playerLineInput}
                    onChange={(e) => setPlayerLineInput(e.target.value)}
                    placeholder={t(lang, 'dialogue.placeholder')}
                    maxLength={180}
                    className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-700 focus:border-[#b3893b] outline-none text-xs text-zinc-100 placeholder:text-zinc-600 resize-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleSavePreset(false)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-semibold text-zinc-100 transition"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5 text-[#d4a954]" />
                    <span>{t(lang, 'common.save')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleSpeakNow(playerLineInput, selectedTone, customReplyInput, true)
                    }
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 text-xs font-bold transition"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{t(lang, 'dialogue.send')}</span>
                  </button>
                </div>
              </div>

              {/* Saved Dialogues List */}
              <div className="flex flex-col gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Diálogos Salvos ({savedDialogues.length})
                </h3>
                {savedDialogues.length === 0 ? (
                  <div className="p-4 rounded-xl bg-zinc-900/50 border border-zinc-800/80 text-xs text-zinc-500 text-center">
                    Nenhum diálogo salvo ainda. Crie um diálogo acima para reutilizar com qualquer pedestre.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {savedDialogues.map((dlg) => (
                      <div
                        key={dlg.id}
                        className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-bold text-zinc-100 truncate">{dlg.title}</span>
                            <span className="text-zinc-500">·</span>
                            <span className="text-amber-400 font-medium capitalize">{dlg.tone}</span>
                          </div>
                          <p className="text-xs text-zinc-300 mt-0.5 line-clamp-2">
                            "{dlg.playerLine}"
                          </p>
                          {dlg.customNpcReply && (
                            <p className="text-[11px] text-zinc-500 mt-0.5 truncate">
                              Resposta NPC: "{dlg.customNpcReply}"
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setTitleInput(dlg.title);
                              setPlayerLineInput(dlg.playerLine);
                              setSelectedTone(dlg.tone);
                              setCustomReplyInput(dlg.customNpcReply ?? '');
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-medium text-zinc-300 transition"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleSpeakNow(dlg.playerLine, dlg.tone, dlg.customNpcReply, false)
                            }
                            className="px-3 py-1.5 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 text-[11px] font-bold transition"
                          >
                            Falar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDialogue(dlg.id)}
                            className="p-1.5 rounded-lg bg-zinc-950 hover:bg-red-950/70 border border-zinc-800 hover:border-red-700 text-zinc-400 hover:text-red-300 transition"
                            title="Excluir diálogo salvo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Memories Tab */
            <div className="flex flex-col gap-2.5">
              {memories.length === 0 ? (
                <div className="p-6 rounded-xl bg-zinc-900/50 border border-zinc-800 text-xs text-zinc-400 text-center">
                  Você ainda não conversou com nenhum pedestre. Quando falar com alguém, a memória ficará registrada aqui e persistirá após respawns.
                </div>
              ) : (
                memories.map((mem) => {
                  const meta = DISPOSITION_META[mem.disposition];
                  return (
                    <div
                      key={mem.npcId}
                      className="p-3.5 rounded-xl bg-zinc-900 border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-zinc-100">{mem.name}</span>
                          <span className="text-xs text-zinc-400">
                            Corpo {BODY_TYPE_LABELS[mem.bodyType]}
                            {mem.heightCm
                              ? ` · ${(mem.heightCm / 100).toFixed(2).replace('.', ',')}m`
                              : ''}{' '}
                            · Respawns {mem.respawnCount}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${meta.borderClass} ${meta.textClass}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-300 mt-1">
                          Você disse: <span className="text-[#d4a954]">"{mem.lastPlayerLine}"</span>
                        </p>
                        <p className="text-[11px] text-zinc-400 mt-0.5">
                          Reação: "{mem.lastNpcReply}"
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleRespawnTarget(mem.npcId)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 text-xs font-bold transition"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Respawnar na Frente</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleForgetMemory(mem.npcId)}
                          className="p-1.5 rounded-lg bg-zinc-950 hover:bg-red-950/70 border border-zinc-800 hover:border-red-700 text-zinc-400 hover:text-red-300 transition"
                          title="Apagar memória deste pedestre"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-800 bg-zinc-950 flex items-center justify-between text-xs text-zinc-400">
          <span>Dica: Ao respawnar um pedestre, ele lembra sua última fala e muda rosto, gestos e atitude.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-semibold transition"
          >
            Voltar ao Jogo
          </button>
        </div>
      </div>
    </div>
  );
};
