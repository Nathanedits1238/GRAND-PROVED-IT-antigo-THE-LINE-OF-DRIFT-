import React, { useEffect, useState } from 'react';
import {
  X,
  MessageSquare,
  ShoppingBag,
  Navigation,
  Send,
  Volume2,
  Wifi,
  BatteryCharging,
  ChevronLeft,
  CheckCircle2,
  MapPin,
  PackageCheck,
  Music,
  Pause,
  Play,
  Sparkles
} from 'lucide-react';
import {
  GameTelemetry,
  DriftEngine,
  getMapBlocks,
  getAtlasZones,
  getAtlasBorderGates,
  CITY_WORLD_LIMIT
} from '../game/threeEngine';
import { GPS_WAYPOINTS, PHONE_SHOP_ITEMS, TUTORIAL_AUDIO, THEME_MUSIC_URL } from '../data/gameData';
import { GpsWaypoint, PhoneShopItem, PlayerProfile } from '../types/game';
import { audioEngine } from '../audio/audioEngine';

export type PhoneAppView = 'home' | 'chat' | 'shop' | 'gps';

interface ChatMessage {
  id: string;
  sender: 'them' | 'me';
  text: string;
  time: string;
  audioUrl?: string;
}

interface ChatContact {
  id: string;
  name: string;
  role: string;
  avatarBg: string;
  initials: string;
  messages: ChatMessage[];
}

interface InGamePhoneProps {
  isOpen: boolean;
  initialApp?: PhoneAppView;
  onClose: () => void;
  telemetry: GameTelemetry;
  profile: PlayerProfile;
  engineRef: React.MutableRefObject<DriftEngine | null>;
  onPurchaseItem: (item: PhoneShopItem) => boolean;
  onTutorialEvent?: (event: 'chat' | 'shop' | 'gps') => void;
}

const INITIAL_CONTACTS: ChatContact[] = [
  {
    id: 'alan',
    name: 'Alan (Instrutor)',
    role: 'Tutor Oficial GPI',
    avatarBg: 'bg-amber-500 text-slate-950',
    initials: 'AL',
    messages: [
      {
        id: 'm1',
        sender: 'them',
        text: 'Fala jogador! Eu me chamo Alan, e vou te ensinar a jogar o Grand Proved It.',
        time: 'Agora',
        audioUrl: TUTORIAL_AUDIO.intro
      },
      {
        id: 'm2',
        sender: 'them',
        text: 'Siga os passos do tutorial e teste o DriftMarket e o GPI Maps aqui no celular!',
        time: 'Agora',
        audioUrl: TUTORIAL_AUDIO.followSteps
      }
    ]
  },
  {
    id: 'miguel',
    name: 'Miguel Torres',
    role: 'Parceiro de Drift',
    avatarBg: 'bg-emerald-500 text-slate-950',
    initials: 'MT',
    messages: [
      {
        id: 'm3',
        sender: 'them',
        text: 'A polícia tá patrulhando o Bairro Comercial. Se precisar, corta pelos becos ou pega uma Moto na tecla 2!',
        time: '2m'
      }
    ]
  },
  {
    id: 'luca',
    name: 'Luca Silva',
    role: 'Equipe DriftKing',
    avatarBg: 'bg-cyan-500 text-slate-950',
    initials: 'LS',
    messages: [
      {
        id: 'm4',
        sender: 'them',
        text: 'Mandei meu setup novo na DriftMarket. Compra um Nitro X-Pro se for correr na Praia!',
        time: '5m'
      }
    ]
  },
  {
    id: 'police_radio',
    name: 'Central GPI (Scanner)',
    role: 'Frequência Aberta',
    avatarBg: 'bg-red-500 text-white',
    initials: '911',
    messages: [
      {
        id: 'm5',
        sender: 'them',
        text: 'Todas as viaturas: mantenham perseguição pela retaguarda nos cruzamentos de The Jounnte.',
        time: '1m'
      }
    ]
  }
];

function generateReply(contactId: string, userMsg: string): string {
  const lower = userMsg.toLowerCase();
  if (contactId === 'alan') {
    if (lower.includes('rota') || lower.includes('gps') || lower.includes('onde')) {
      return 'Abra o app GPI Maps aqui no celular e toque em "Traçar Rota" para ver o feixe azul na pista!';
    }
    if (lower.includes('nitro') || lower.includes('compr') || lower.includes('loja')) {
      return 'Entre no DriftMarket! O drone entrega Nitro X-Pro e Kit Reparo direto no seu veículo.';
    }
    if (lower.includes('salvar') || lower.includes('conta') || lower.includes('drive')) {
      return 'Vá em Configurações para exportar/salvar seu progresso e não perder nada!';
    }
    return 'Boa! Continue testando os controles (1 a 5 para trocar entre Carro, Moto, Bike, Skate e À Pé).';
  }
  if (contactId === 'miguel') {
    return 'Fechado! Te encontro perto da Praia ou no Bairro Industrial quando você despistar as viaturas.';
  }
  if (contactId === 'luca') {
    return 'Demais! Puxa o freio de mão no Espaço e segura o ângulo nas curvas!';
  }
  return 'Sinal interceptado pela rede criptografada GPI.';
}

export const InGamePhone: React.FC<InGamePhoneProps> = ({
  isOpen,
  initialApp = 'home',
  onClose,
  telemetry,
  profile,
  engineRef,
  onPurchaseItem,
  onTutorialEvent
}) => {
  const [activeApp, setActiveApp] = useState<PhoneAppView>(initialApp);
  const [contacts, setContacts] = useState<ChatContact[]>(INITIAL_CONTACTS);
  const [selectedContactId, setSelectedContactId] = useState<string>('alan');
  const [draftMsg, setDraftMsg] = useState('');
  const [shopTab, setShopTab] = useState<'all' | 'boost' | 'gear' | 'orders'>('all');
  const [shopFeedback, setShopFeedback] = useState<string | null>(null);
  const [musicOn, setMusicOn] = useState<boolean>(audioEngine.isMusicEnabled());

  useEffect(() => {
    if (isOpen) {
      setActiveApp(initialApp);
      setMusicOn(audioEngine.isMusicEnabled());
    }
  }, [isOpen, initialApp]);

  if (!isOpen) return null;

  const currentContact = contacts.find((c) => c.id === selectedContactId) || contacts[0];
  const mapWaypoints = [...GPS_WAYPOINTS].sort((a, b) => {
    if (a.mapId === telemetry.mapId && b.mapId !== telemetry.mapId) return -1;
    if (b.mapId === telemetry.mapId && a.mapId !== telemetry.mapId) return 1;
    return 0;
  });
  const purchasedIds = profile.purchasedItems ?? [];

  const openApp = (app: PhoneAppView) => {
    audioEngine.playPhoneBeep();
    setActiveApp(app);
  };

  const handleSendMessage = (customText?: string) => {
    const text = (customText ?? draftMsg).trim();
    if (!text) return;

    audioEngine.playPhoneBeep();
    const myMsg: ChatMessage = {
      id: `me_${Date.now()}`,
      sender: 'me',
      text,
      time: 'Agora'
    };

    const targetId = currentContact.id;
    const replyText = generateReply(targetId, text);

    setContacts((prev) =>
      prev.map((c) =>
        c.id === targetId
          ? {
              ...c,
              messages: [
                ...c.messages,
                myMsg,
                {
                  id: `reply_${Date.now() + 1}`,
                  sender: 'them',
                  text: replyText,
                  time: 'Agora'
                }
              ]
            }
          : c
      )
    );

    if (!customText) setDraftMsg('');
    onTutorialEvent?.('chat');
  };

  const handleBuy = (item: PhoneShopItem) => {
    const ok = onPurchaseItem(item);
    audioEngine.playPhoneBeep();
    if (!ok) {
      setShopFeedback('Saldo insuficiente!');
      setTimeout(() => setShopFeedback(null), 2500);
      return;
    }

    if (item.effect === 'nitro') {
      engineRef.current?.refillNitroAndBoost();
    } else if (item.effect === 'repair') {
      engineRef.current?.repairVehicle();
    } else if (item.effect === 'radar') {
      engineRef.current?.activateRadarJammer();
    }

    setShopFeedback(`Drone entregou: ${item.name}!`);
    setTimeout(() => setShopFeedback(null), 2800);
    onTutorialEvent?.('shop');
  };

  const handleSelectWaypoint = (wp: GpsWaypoint) => {
    audioEngine.playPhoneBeep();
    const isSame = telemetry.activeGps?.name === wp.name;
    if (isSame) {
      engineRef.current?.setGpsDestination(null);
    } else {
      engineRef.current?.setGpsDestination({ name: wp.name, x: wp.x, z: wp.z });
      onTutorialEvent?.('gps');
    }
  };

  const toggleMusic = () => {
    const next = !musicOn;
    setMusicOn(next);
    audioEngine.setMusicEnabled(next, THEME_MUSIC_URL);
  };

  // GPS map coordinate helper
  const mapSpan = CITY_WORLD_LIMIT * 2;
  const toMapCoord = (val: number) => ((val + CITY_WORLD_LIMIT) / mapSpan) * 100;
  const toRadarX = (wx: number) => 100 - toMapCoord(wx);
  const toRadarY = (wz: number) => 100 - toMapCoord(wz);
  const atlasZones = getAtlasZones();
  const atlasGates = getAtlasBorderGates();
  const gpsBlocks = getMapBlocks(telemetry.mapId);
  const headingDeg = (-telemetry.playerHeading * 180) / Math.PI;

  const filteredShopItems = PHONE_SHOP_ITEMS.filter((it) => {
    if (shopTab === 'boost') return it.category === 'boost';
    if (shopTab === 'gear') return it.category === 'gear';
    if (shopTab === 'orders') return purchasedIds.includes(it.id);
    return true;
  });

  return (
    <div className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-40 pointer-events-auto">
      {/* Realistic Smartphone Hardware Frame */}
      <div className="w-[305px] sm:w-[330px] h-[545px] bg-zinc-950 rounded-[34px] border-[4px] border-zinc-700 shadow-[0_24px_65px_rgba(0,0,0,0.88)] flex flex-col overflow-hidden relative">
        {/* Top Notch & Status Bar */}
        <div className="bg-zinc-900 px-5 pt-2.5 pb-1.5 flex items-center justify-between text-[10px] font-bold text-zinc-200 border-b border-zinc-800 shrink-0">
          <span className="font-mono">22:15 · GPI 5G</span>
          <div className="w-16 h-3.5 bg-black rounded-full border border-zinc-800" />
          <div className="flex items-center gap-1.5">
            <Wifi className="w-3 h-3 text-amber-400" />
            <BatteryCharging className="w-3.5 h-3.5 text-zinc-200" />
          </div>
        </div>

        {/* App Header Bar (when inside an app) */}
        {activeApp !== 'home' ? (
          <div className="bg-slate-900 px-3 py-2 flex items-center justify-between border-b border-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => openApp('home')}
              className="flex items-center gap-1 text-xs font-bold text-amber-400 hover:text-amber-300"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Início</span>
            </button>
            <span className="text-xs font-black text-white tracking-wide">
              {activeApp === 'chat'
                ? 'GPI Zap • Comunicação'
                : activeApp === 'shop'
                ? 'DriftMarket • Online'
                : 'GPI Maps • Atlas GPS'}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-md bg-slate-800 text-slate-300 hover:text-white"
              title="Guardar Celular"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="px-4 py-1.5 flex items-center justify-between bg-slate-900/60 border-b border-slate-800/60 shrink-0">
            <span className="text-[11px] font-black text-amber-400 tracking-wider">GPI PHONE OS</span>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-200 hover:bg-slate-700"
            >
              <X className="w-3 h-3" /> Fechar
            </button>
          </div>
        )}

        {/* Screen Body */}
        <div className="flex-1 overflow-y-auto relative bg-zinc-950">
          {/* HOME SCREEN */}
          {activeApp === 'home' && (
            <div className="relative h-full flex flex-col justify-between p-4">
              <img
                src="/assets/aistudio/1795732406388_015ad713.jpg"
                alt=""
                className="absolute inset-0 w-full h-full object-cover opacity-15 grayscale-[35%] pointer-events-none"
              />
              <div className="relative z-10 flex flex-col gap-3">
                {/* Active GPS / Cash Status Widget */}
                <div className="bg-zinc-900/95 border border-zinc-800 rounded-xl p-3 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-zinc-400 uppercase font-bold block">Saldo DriftMarket</span>
                    <span className="text-base font-mono font-bold text-amber-400 tabular-nums">
                      ${profile.cash.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-zinc-400 uppercase font-bold block">Localização</span>
                    <span className="text-[11px] font-semibold text-zinc-100">{telemetry.zoneName}</span>
                  </div>
                </div>

                {/* 3 Core Fictional Apps */}
                <div className="grid grid-cols-3 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => openApp('chat')}
                    className="flex flex-col items-center gap-1.5 group"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-emerald-500 flex items-center justify-center shadow-lg group-hover:scale-105 transition relative">
                      <MessageSquare className="w-7 h-7 text-slate-950" />
                      <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center">
                        2
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-white">GPI Zap</span>
                    <span className="text-[9px] text-slate-400 -mt-1">Mensagens</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openApp('shop')}
                    className="flex flex-col items-center gap-1.5 group"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-amber-500 flex items-center justify-center shadow-lg group-hover:scale-105 transition">
                      <ShoppingBag className="w-7 h-7 text-slate-950" />
                    </div>
                    <span className="text-[11px] font-bold text-white">DriftMarket</span>
                    <span className="text-[9px] text-slate-400 -mt-1">Compra Online</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openApp('gps')}
                    className="flex flex-col items-center gap-1.5 group"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-cyan-500 flex items-center justify-center shadow-lg group-hover:scale-105 transition">
                      <Navigation className="w-7 h-7 text-slate-950" />
                    </div>
                    <span className="text-[11px] font-bold text-white">GPI Maps</span>
                    <span className="text-[9px] text-slate-400 -mt-1">GPS ao Vivo</span>
                  </button>
                </div>

                {/* Alan Voice Tip Quick Card */}
                <button
                  type="button"
                  onClick={() => audioEngine.playVoiceLine(TUTORIAL_AUDIO.intro)}
                  className="mt-1 bg-slate-900/90 border border-amber-500/40 rounded-2xl p-3 flex items-center gap-3 text-left hover:border-amber-400 transition"
                >
                  <div className="w-9 h-9 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                    <Volume2 className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-black text-amber-400 block">Áudio do Alan (Tutor)</span>
                    <span className="text-[10px] text-slate-300">Toque para ouvir as instruções do tutorial</span>
                  </div>
                </button>
              </div>

              {/* Mini Music Player Widget */}
              <div className="relative z-10 bg-zinc-900 border border-zinc-800 rounded-xl p-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center shrink-0">
                    <Music className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="truncate">
                    <span className="text-[11px] font-bold text-zinc-100 block truncate">Overdrive (Tema GPI)</span>
                    <span className="text-[9px] font-mono text-zinc-400 block">Rádio Drift 122 BPM</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={toggleMusic}
                  className="p-2 rounded-lg bg-amber-500 text-zinc-950 hover:bg-amber-400 shrink-0"
                >
                  {musicOn ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          )}

          {/* APP 1: GPI ZAP (COMUNICAÇÃO) */}
          {activeApp === 'chat' && (
            <div className="h-full flex flex-col">
              {/* Contact Pills */}
              <div className="flex gap-1.5 p-2 bg-slate-900/70 border-b border-slate-800 overflow-x-auto shrink-0">
                {contacts.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedContactId(c.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 border transition ${
                      c.id === currentContact.id
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    <span className={`w-4 h-4 rounded-full text-[9px] font-black flex items-center justify-center ${c.avatarBg}`}>
                      {c.initials}
                    </span>
                    <span>{c.name.split(' ')[0]}</span>
                  </button>
                ))}
              </div>

              {/* Active Contact Subheader */}
              <div className="px-3 py-1.5 bg-slate-900/40 border-b border-slate-800/60 flex items-center justify-between shrink-0">
                <span className="text-[11px] font-bold text-white">{currentContact.name}</span>
                <span className="text-[10px] text-emerald-400">{currentContact.role}</span>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
                {currentContact.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-snug ${
                      m.sender === 'me'
                        ? 'self-end bg-emerald-600 text-white rounded-br-xs'
                        : 'self-start bg-slate-800 text-slate-100 rounded-bl-xs'
                    }`}
                  >
                    <p>{m.text}</p>
                    {m.audioUrl && (
                      <button
                        type="button"
                        onClick={() => audioEngine.playVoiceLine(m.audioUrl!)}
                        className="mt-1.5 inline-flex items-center gap-1 bg-amber-500 text-slate-950 font-bold text-[10px] px-2 py-0.5 rounded-md"
                      >
                        <Volume2 className="w-3 h-3" /> Ouvir Voz
                      </button>
                    )}
                    <span className="block text-[9px] opacity-65 mt-1 text-right">{m.time}</span>
                  </div>
                ))}
              </div>

              {/* Quick Replies + Input */}
              <div className="p-2 bg-slate-900 border-t border-slate-800 flex flex-col gap-1.5 shrink-0">
                <div className="flex gap-1 overflow-x-auto pb-0.5">
                  {['Qual a melhor rota?', 'Onde compro Nitro?', 'Valeu, tô na pista!'].map((quick) => (
                    <button
                      key={quick}
                      type="button"
                      onClick={() => handleSendMessage(quick)}
                      className="text-[10px] font-semibold bg-slate-800 hover:bg-slate-700 text-emerald-300 px-2 py-1 rounded-lg shrink-0"
                    >
                      {quick}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={draftMsg}
                    onChange={(e) => setDraftMsg(e.target.value)}
                    placeholder="Escreva uma mensagem..."
                    className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-400"
                  />
                  <button
                    type="submit"
                    className="p-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* APP 2: DRIFTMARKET (COMPRA ONLINE) */}
          {activeApp === 'shop' && (
            <div className="h-full flex flex-col">
              <div className="p-3 bg-slate-900/70 border-b border-slate-800 flex items-center justify-between shrink-0">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Seu Saldo</span>
                  <span className="text-sm font-black text-emerald-400">${profile.cash.toLocaleString()}</span>
                </div>
                <div className="flex gap-1">
                  {(['all', 'boost', 'gear', 'orders'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setShopTab(t)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold ${
                        shopTab === t ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {t === 'all' ? 'Tudo' : t === 'boost' ? 'Boosts' : t === 'gear' ? 'Estilo' : 'Pedidos'}
                    </button>
                  ))}
                </div>
              </div>

              {shopFeedback && (
                <div className="mx-3 mt-2 bg-emerald-500/20 border border-emerald-400 text-emerald-300 text-[11px] font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shrink-0">
                  <PackageCheck className="w-4 h-4 shrink-0" />
                  <span>{shopFeedback}</span>
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2.5">
                {filteredShopItems.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-8">
                    Nenhum pedido realizado ainda. Compre um item para receber via Drone GPI!
                  </p>
                ) : (
                  filteredShopItems.map((item) => {
                    const owned = item.effect === 'cosmetic' && purchasedIds.includes(item.id);
                    const canAfford = profile.cash >= item.price;
                    return (
                      <div
                        key={item.id}
                        className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col gap-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                              <span className="text-xs font-black text-white">{item.name}</span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{item.description}</p>
                          </div>
                          <span className="text-xs font-black text-emerald-400 shrink-0">
                            ${item.price.toLocaleString()}
                          </span>
                        </div>

                        <button
                          type="button"
                          disabled={owned || !canAfford}
                          onClick={() => handleBuy(item)}
                          className={`w-full py-1.5 rounded-lg text-[11px] font-black transition ${
                            owned
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : canAfford
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {owned ? 'Adquirido ✓' : canAfford ? 'Comprar Agora (Entrega Drone)' : 'Saldo Insuficiente'}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* APP 3: GPI MAPS (GPS FICTÍCIO) */}
          {activeApp === 'gps' && (
            <div className="h-full flex flex-col">
              {/* Interactive Live Atlas GPS Canvas */}
              <div className="p-2.5 bg-slate-900/70 border-b border-slate-800 shrink-0">
                <svg viewBox="0 0 100 100" className="w-full h-40 bg-sky-950 rounded-xl border border-slate-700 overflow-hidden">
                  {atlasZones.map((z, idx) => {
                    const x1 = toRadarX(z.maxX);
                    const x2 = toRadarX(z.minX);
                    const y1 = toRadarY(z.maxZ);
                    const y2 = toRadarY(z.minZ);
                    return (
                      <rect
                        key={`az-${idx}`}
                        x={x1}
                        y={y1}
                        width={Math.max(1, x2 - x1)}
                        height={Math.max(1, y2 - y1)}
                        fill={
                          z.biome === 'desert'
                            ? '#b45309'
                            : z.biome === 'forest'
                            ? '#166534'
                            : z.biome === 'bridge'
                            ? '#64748b'
                            : z.label === 'Praia'
                            ? '#0284c7'
                            : '#334155'
                        }
                      />
                    );
                  })}

                  {gpsBlocks.map((b, i) => {
                    const x1 = toRadarX(b.maxX);
                    const x2 = toRadarX(b.minX);
                    const y1 = toRadarY(b.maxZ);
                    const y2 = toRadarY(b.minZ);
                    return (
                      <rect
                        key={i}
                        x={x1}
                        y={y1}
                        width={Math.max(0.8, x2 - x1)}
                        height={Math.max(0.8, y2 - y1)}
                        fill={b.biome === 'desert' ? '#92400e' : b.biome === 'forest' ? '#14532d' : '#1e293b'}
                        stroke="#475569"
                        strokeWidth="0.2"
                      />
                    );
                  })}

                  {/* Border Gates Markers */}
                  {atlasGates.map((g) => (
                    <circle
                      key={g.id}
                      cx={toRadarX(g.x)}
                      cy={toRadarY(g.z)}
                      r="1.3"
                      fill="#facc15"
                    />
                  ))}

                  {/* Active Route Line */}
                  {telemetry.activeGps && (
                    <line
                      x1={toRadarX(telemetry.playerX)}
                      y1={toRadarY(telemetry.playerZ)}
                      x2={toRadarX(telemetry.activeGps.x)}
                      y2={toRadarY(telemetry.activeGps.z)}
                      stroke="#22d3ee"
                      strokeWidth="1.6"
                      strokeDasharray="2.5 1.5"
                    />
                  )}

                  {/* Waypoint Pins */}
                  {mapWaypoints.map((wp) => {
                    const isSelected = telemetry.activeGps?.name === wp.name;
                    return (
                      <g key={wp.id} onClick={() => handleSelectWaypoint(wp)} className="cursor-pointer">
                        <circle
                          cx={toRadarX(wp.x)}
                          cy={toRadarY(wp.z)}
                          r={isSelected ? '3.3' : '1.9'}
                          fill={isSelected ? '#22d3ee' : '#f59e0b'}
                          stroke="#0f172a"
                          strokeWidth="0.5"
                        />
                      </g>
                    );
                  })}

                  {/* Player Position */}
                  <g transform={`translate(${toRadarX(telemetry.playerX)}, ${toRadarY(telemetry.playerZ)}) rotate(${headingDeg})`}>
                    <polygon points="0,-4 3,3 0,1.5 -3,3" fill="#ffffff" stroke="#0284c7" strokeWidth="0.7" />
                  </g>
                </svg>

                {telemetry.activeGps ? (
                  <div className="mt-2 bg-cyan-500/15 border border-cyan-500/40 rounded-lg px-2.5 py-1.5 flex items-center justify-between text-[11px]">
                    <span className="font-bold text-cyan-300 truncate">
                      Rota: {telemetry.activeGps.name} ({telemetry.activeGps.distance}m)
                    </span>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.setGpsDestination(null)}
                      className="text-[10px] font-bold text-red-400 hover:underline ml-2 shrink-0"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <p className="text-[10px] text-slate-400 mt-1.5 text-center">
                    Selecione um destino abaixo para traçar a rota no mapa 3D
                  </p>
                )}
              </div>

              {/* Waypoint List */}
              <div className="flex-1 overflow-y-auto p-2.5 flex flex-col gap-2">
                {mapWaypoints.map((wp) => {
                  const dist = Math.round(Math.hypot(wp.x - telemetry.playerX, wp.z - telemetry.playerZ));
                  const isActive = telemetry.activeGps?.name === wp.name;
                  return (
                    <div
                      key={wp.id}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                        isActive ? 'bg-cyan-950/50 border-cyan-400' : 'bg-slate-900 border-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <MapPin className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-cyan-400' : 'text-amber-400'}`} />
                          <span className="text-xs font-bold text-white truncate">{wp.name}</span>
                        </div>
                        <span className="text-[10px] text-slate-400 block truncate">
                          {wp.district} • {dist}m
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectWaypoint(wp)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black shrink-0 ${
                          isActive ? 'bg-red-500/20 text-red-300' : 'bg-cyan-500 text-slate-950'
                        }`}
                      >
                        {isActive ? 'Parar' : 'Ir'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Home Pill Bar */}
        <div className="bg-slate-950 py-2 flex items-center justify-center border-t border-slate-900 shrink-0">
          <button
            type="button"
            onClick={() => openApp('home')}
            className="w-24 h-1.5 rounded-full bg-slate-600 hover:bg-amber-400 transition"
            title="Voltar para Tela Inicial do Celular"
          />
        </div>
      </div>
    </div>
  );
};
