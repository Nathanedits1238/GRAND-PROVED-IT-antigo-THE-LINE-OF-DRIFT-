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
  BatteryLow,
  ChevronLeft,
  CheckCircle2,
  MapPin,
  Map as MapIcon,
  PackageCheck,
  Music,
  Pause,
  Play,
  Package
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
import { GameLanguage, GpsWaypoint, PhoneShopItem, PlayerProfile } from '../types/game';
import { audioEngine } from '../audio/audioEngine';
import { normalizeLanguage, t, getInventoryLabel } from '../i18n/translations';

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
  onOpenPhysicalMap?: () => void;
}

const PHONE_UI: Record<GameLanguage, {
  homeBtn: string;
  closeBtn: string;
  balance: string;
  location: string;
  messagesSub: string;
  shopSub: string;
  gpsSub: string;
  alanTitle: string;
  alanHint: string;
  themeTitle: string;
  now: string;
  listenVoice: string;
  msgPlaceholder: string;
  insufficientCash: string;
  droneDelivered: string;
  all: string;
  boosts: string;
  gear: string;
  orders: string;
  noOrders: string;
  buyDrone: string;
  selectGps: string;
  routePrefix: string;
  go: string;
  stop: string;
  quickMsgs: string[];
}> = {
  pt: {
    homeBtn: 'Início',
    closeBtn: 'Fechar',
    balance: 'Saldo DriftMarket',
    location: 'Localização',
    messagesSub: 'Mensagens',
    shopSub: 'Compra Online',
    gpsSub: 'GPS ao Vivo',
    alanTitle: 'Áudio do Alan (Tutor)',
    alanHint: 'Toque para ouvir instruções do tutorial',
    themeTitle: 'Overdrive (Tema GPI)',
    now: 'Agora',
    listenVoice: 'Ouvir Voz',
    msgPlaceholder: 'Escreva uma mensagem...',
    insufficientCash: 'Saldo insuficiente!',
    droneDelivered: 'Drone entregou:',
    all: 'Tudo',
    boosts: 'Boosts',
    gear: 'Estilo',
    orders: 'Pedidos',
    noOrders: 'Nenhum pedido realizado ainda. Compre um item para receber via Drone GPI!',
    buyDrone: 'Comprar Agora (Entrega Drone)',
    selectGps: 'Selecione um destino abaixo para traçar a rota no mapa 3D',
    routePrefix: 'Rota:',
    go: 'Ir',
    stop: 'Parar',
    quickMsgs: ['Qual a melhor rota?', 'Onde compro Nitro?', 'Valeu, tô na pista!']
  },
  en: {
    homeBtn: 'Home',
    closeBtn: 'Close',
    balance: 'DriftMarket Balance',
    location: 'Location',
    messagesSub: 'Messages',
    shopSub: 'Online Shop',
    gpsSub: 'Live GPS',
    alanTitle: 'Alan Audio Guide',
    alanHint: 'Tap to listen to tutorial voice guide',
    themeTitle: 'Overdrive (GPI Theme)',
    now: 'Now',
    listenVoice: 'Play Voice',
    msgPlaceholder: 'Type a message...',
    insufficientCash: 'Insufficient cash!',
    droneDelivered: 'Drone delivered:',
    all: 'All',
    boosts: 'Boosts',
    gear: 'Style',
    orders: 'Orders',
    noOrders: 'No orders yet. Buy an item to receive instant GPI Drone delivery!',
    buyDrone: 'Buy Now (Drone Drop)',
    selectGps: 'Pick a destination below to trace the 3D route',
    routePrefix: 'Route:',
    go: 'Go',
    stop: 'Stop',
    quickMsgs: ['Best route nearby?', 'Where do I buy Nitro?', 'Got it, hitting the streets!']
  },
  es: {
    homeBtn: 'Inicio',
    closeBtn: 'Cerrar',
    balance: 'Saldo DriftMarket',
    location: 'Ubicación',
    messagesSub: 'Mensajes',
    shopSub: 'Tienda Online',
    gpsSub: 'GPS en Vivo',
    alanTitle: 'Audio de Alan (Tutor)',
    alanHint: 'Toca para escuchar las instrucciones',
    themeTitle: 'Overdrive (Tema GPI)',
    now: 'Ahora',
    listenVoice: 'Escuchar Voz',
    msgPlaceholder: 'Escribe un mensaje...',
    insufficientCash: '¡Saldo insuficiente!',
    droneDelivered: 'Dron entregó:',
    all: 'Todo',
    boosts: 'Boosts',
    gear: 'Estilo',
    orders: 'Pedidos',
    noOrders: 'Sin pedidos aún. ¡Compra un artículo para entrega rápida por dron!',
    buyDrone: 'Comprar Ahora (Entrega Dron)',
    selectGps: 'Elige un destino abajo para trazar la ruta 3D',
    routePrefix: 'Ruta:',
    go: 'Ir',
    stop: 'Parar',
    quickMsgs: ['¿Cuál es la mejor ruta?', '¿Dónde compro Nitro?', '¡Listo, salgo a la pista!']
  },
  ko: {
    homeBtn: '홈',
    closeBtn: '닫기',
    balance: 'DriftMarket 잔액',
    location: '현재 위치',
    messagesSub: '메시지',
    shopSub: '온라인 상점',
    gpsSub: '실시간 GPS',
    alanTitle: '앨런 튜터 음성 안내',
    alanHint: '눌러서 튜토리얼 음성 듣기',
    themeTitle: 'Overdrive (GPI 테마)',
    now: '방금',
    listenVoice: '음성 듣기',
    msgPlaceholder: '메시지를 입력하세요...',
    insufficientCash: '잔액이 부족합니다!',
    droneDelivered: '드론 배송 완료:',
    all: '전체',
    boosts: '부스트',
    gear: '스타일',
    orders: '주문 내역',
    noOrders: '주문 내역이 없습니다. 드론 즉시 배송 아이템을 구매해 보세요!',
    buyDrone: '지금 구매 (드론 배송)',
    selectGps: '아래 목적지를 선택하면 3D 경로가 표시됩니다',
    routePrefix: '경로:',
    go: '안내',
    stop: '중지',
    quickMsgs: ['추천 경로가 어디야?', '니트로는 어디서 사?', '알겠어, 지금 출발할게!']
  },
  zh: {
    homeBtn: '主页',
    closeBtn: '关闭',
    balance: 'DriftMarket 余额',
    location: '当前位置',
    messagesSub: '消息',
    shopSub: '线上商店',
    gpsSub: '实时 GPS',
    alanTitle: '导师艾伦语音指引',
    alanHint: '点击收听教程语音说明',
    themeTitle: 'Overdrive (GPI 主题曲)',
    now: '刚刚',
    listenVoice: '播放语音',
    msgPlaceholder: '输入消息...',
    insufficientCash: '余额不足！',
    droneDelivered: '无人机已送达：',
    all: '全部',
    boosts: '增益',
    gear: '外观',
    orders: '订单',
    noOrders: '暂无订单，购买道具即可呼叫 GPI 无人机空投！',
    buyDrone: '立即购买（无人机空投）',
    selectGps: '选择下方目的地即可在 3D 地图绘制路线',
    routePrefix: '路线：',
    go: '前往',
    stop: '停止',
    quickMsgs: ['哪条路线最好？', '哪里能买氮气？', '明白，我已经上路了！']
  }
};

const INITIAL_CONTACTS: ChatContact[] = [
  {
    id: 'alan',
    name: 'Alan (Tutor)',
    role: 'GPI Guide',
    avatarBg: 'bg-[#b3893b] text-zinc-950',
    initials: 'AL',
    messages: [
      {
        id: 'm1',
        sender: 'them',
        text: 'Fala jogador! Eu me chamo Alan, e vou te ensinar a jogar o Grand Proved It.',
        time: 'Now',
        audioUrl: TUTORIAL_AUDIO.intro
      },
      {
        id: 'm2',
        sender: 'them',
        text: 'Siga os passos do tutorial e teste o DriftMarket e o GPI Maps aqui no celular!',
        time: 'Now',
        audioUrl: TUTORIAL_AUDIO.followSteps
      }
    ]
  },
  {
    id: 'miguel',
    name: 'Miguel Torres',
    role: 'Drift Partner',
    avatarBg: 'bg-stone-300 text-zinc-950',
    initials: 'MT',
    messages: [
      {
        id: 'm3',
        sender: 'them',
        text: 'Patrols are tight downtown. Cut through residential side streets or grab a vehicle outside Mansão L&M.',
        time: '2m'
      }
    ]
  },
  {
    id: 'luca',
    name: 'Luca Silva',
    role: 'DriftKing Crew',
    avatarBg: 'bg-zinc-400 text-zinc-950',
    initials: 'LS',
    messages: [
      {
        id: 'm4',
        sender: 'them',
        text: 'Sent my setup to DriftMarket. Grab Nitro X-Pro before hitting the open canyon roads!',
        time: '5m'
      }
    ]
  },
  {
    id: 'police_radio',
    name: '911 Scanner',
    role: 'Open Channel',
    avatarBg: 'bg-red-900 text-zinc-100',
    initials: '911',
    messages: [
      {
        id: 'm5',
        sender: 'them',
        text: 'All units: maintain perimeter around The Jounnte downtown intersections.',
        time: '1m'
      }
    ]
  }
];

function generateReply(contactId: string, userMsg: string, lang: GameLanguage): string {
  const lower = userMsg.toLowerCase();
  if (contactId === 'alan') {
    if (lower.includes('rota') || lower.includes('gps') || lower.includes('route') || lower.includes('ruta') || lower.includes('경로') || lower.includes('路线')) {
      return lang === 'pt'
        ? 'Abra o app GPI Maps aqui no celular e toque em "Ir" para ver a rota azul na pista!'
        : lang === 'es'
        ? 'Abre GPI Maps y pulsa "Ir" para ver la ruta azul en 3D.'
        : lang === 'ko'
        ? 'GPI Maps 앱을 열고 목적지를 선택하면 3D 경로가 표시됩니다!'
        : lang === 'zh'
        ? '打开 GPI Maps 应用并选择目的地，即可在 3D 赛道上看到指引光柱！'
        : 'Open GPI Maps on this phone and tap "Go" to project the 3D route beam!';
    }
    if (lower.includes('nitro') || lower.includes('shop') || lower.includes('compr') || lower.includes('니트로') || lower.includes('氮气')) {
      return lang === 'pt'
        ? 'Entre no DriftMarket! O drone entrega Nitro X-Pro e Kit Reparo direto no seu veículo.'
        : lang === 'es'
        ? 'Entra en DriftMarket: el dron entrega Nitro y Kit de Reparación al instante.'
        : lang === 'ko'
        ? 'DriftMarket에서 구매하면 드론이 차량으로 즉시 배달해 줍니다.'
        : lang === 'zh'
        ? '在 DriftMarket 下单后，无人机将直接空投氮气与维修包到你身边。'
        : 'Open DriftMarket—our drone drops Nitro X-Pro and Repair Kits straight to your ride.';
    }
    return lang === 'pt'
      ? 'Boa! Aproxime-se de um veículo e aperte [F] para dirigir, ou [I] para abrir o inventário.'
      : lang === 'es'
      ? '¡Bien! Acércate a un vehículo y pulsa [F] para conducir, o [I] para abrir el inventario.'
      : lang === 'ko'
      ? '좋습니다! 차량 가까이에서 [F] 키를 눌러 탑승하거나 [I] 키로 인벤토리를 여세요.'
      : lang === 'zh'
      ? '干得好！靠近载具按 [F] 驾驶，或按 [I] 打开背包。'
      : 'Nice! Walk up to any vehicle and press [F] to drive, or press [I] to open your inventory.';
  }
  if (contactId === 'miguel') {
    return lang === 'pt'
      ? 'Fechado! Te encontro perto das casas do bairro ou no centro quando despistar a polícia.'
      : 'Copy that! Meet me by the residential houses or downtown once you shake the heat.';
  }
  if (contactId === 'luca') {
    return lang === 'pt'
      ? 'Demais! Puxa o freio de mão no Espaço e segura o ângulo nas curvas!'
      : 'Awesome! Tap Spacebar handbrake and hold the drift angle through the apex!';
  }
  return 'GPI Network · Signal verified.';
}

export const InGamePhone: React.FC<InGamePhoneProps> = ({
  isOpen,
  initialApp = 'home',
  onClose,
  telemetry,
  profile,
  engineRef,
  onPurchaseItem,
  onTutorialEvent,
  onOpenPhysicalMap
}) => {
  const lang = normalizeLanguage(profile.language);
  const ui = PHONE_UI[lang];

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
      time: ui.now
    };

    const targetId = currentContact.id;
    const replyText = generateReply(targetId, text, lang);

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
                  time: ui.now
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
      setShopFeedback(ui.insufficientCash);
      setTimeout(() => setShopFeedback(null), 2500);
      return;
    }

    if (item.effect === 'nitro') {
      engineRef.current?.refillNitroAndBoost();
    } else if (item.effect === 'repair') {
      engineRef.current?.repairVehicle();
    } else if (item.effect === 'radar') {
      engineRef.current?.activateRadarJammer();
    } else if (item.effect === 'inventory_item' && item.grantItemId) {
      engineRef.current?.grantInventoryItem(item.grantItemId);
    }

    setShopFeedback(`${ui.droneDelivered} ${item.name}!`);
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

  const batteryPct = Math.round(telemetry.phoneBattery ?? 100);
  const powerBankSlot = telemetry.inventory?.slots.find((s) => s.itemId === 'power_bank');

  return (
    <div className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-40 pointer-events-auto">
      {/* Realistic Smartphone Hardware Frame */}
      <div className="w-[305px] sm:w-[330px] h-[545px] bg-zinc-950 rounded-[34px] border-[4px] border-zinc-700 shadow-[0_24px_65px_rgba(0,0,0,0.88)] flex flex-col overflow-hidden relative">
        {/* Top Notch & Status Bar */}
        <div className="bg-zinc-900 px-5 pt-2.5 pb-1.5 flex items-center justify-between text-[10px] font-bold text-zinc-200 border-b border-zinc-800 shrink-0">
          <span className="font-mono">22:15 · GPI 5G</span>
          <div className="w-16 h-3.5 bg-black rounded-full border border-zinc-800" />
          <div className="flex items-center gap-1 tabular-nums">
            <Wifi className={`w-3 h-3 ${batteryPct <= 0 ? 'text-zinc-600' : 'text-[#d4a954]'}`} />
            {batteryPct <= 15 ? (
              <BatteryLow className="w-3.5 h-3.5 text-red-400" />
            ) : (
              <BatteryCharging className="w-3.5 h-3.5 text-stone-300" />
            )}
            <span className={batteryPct <= 15 ? 'text-red-400' : 'text-zinc-200'}>{batteryPct}%</span>
          </div>
        </div>

        {/* App Header Bar (when inside an app) */}
        {batteryPct > 0 && activeApp !== 'home' ? (
          <div className="bg-zinc-900 px-3 py-2 flex items-center justify-between border-b border-zinc-800 shrink-0">
            <button
              type="button"
              onClick={() => openApp('home')}
              className="flex items-center gap-1 text-xs font-bold text-[#d4a954] hover:text-stone-200"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{ui.homeBtn}</span>
            </button>
            <span className="text-xs font-bold text-zinc-100 tracking-wide">
              {activeApp === 'chat'
                ? 'GPI Zap'
                : activeApp === 'shop'
                ? `DriftMarket · ${t(lang, 'phone.shopTab')}`
                : `GPI Maps · ${t(lang, 'phone.gpsTab')}`}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-md bg-zinc-800 text-zinc-300 hover:text-zinc-100"
              title={ui.closeBtn}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="px-4 py-1.5 flex items-center justify-between bg-zinc-900/80 border-b border-zinc-800 shrink-0">
            <span className="text-[11px] font-bold text-[#d4a954] tracking-wider">GPI PHONE OS</span>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
            >
              <X className="w-3 h-3" /> {ui.closeBtn}
            </button>
          </div>
        )}

        {/* Screen Body */}
        <div className="flex-1 overflow-y-auto relative bg-zinc-950">
          {batteryPct <= 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center gap-4 bg-zinc-950">
              <div className="w-16 h-16 rounded-2xl bg-red-950/60 border border-red-800/70 flex items-center justify-center">
                <BatteryLow className="w-9 h-9 text-red-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-red-400">{getInventoryLabel('deadPhoneTitle', lang)}</h3>
                <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">{getInventoryLabel('deadPhoneDesc', lang)}</p>
              </div>
              <div className="w-full flex flex-col gap-2 pt-2">
                {powerBankSlot && (
                  <button
                    type="button"
                    onClick={() => engineRef.current?.useInventorySlot(powerBankSlot.slotIndex)}
                    className="w-full py-2.5 px-3 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 font-bold text-xs flex items-center justify-center gap-2 transition"
                  >
                    <BatteryCharging className="w-4 h-4" />
                    <span>Recarregar c/ Bateria Portátil (Slot {powerBankSlot.slotIndex})</span>
                  </button>
                )}
                {onOpenPhysicalMap && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenPhysicalMap();
                    }}
                    className="w-full py-2.5 px-3 rounded-lg bg-[#ebe0c5] hover:bg-[#f5edd8] text-stone-900 font-bold text-xs flex items-center justify-center gap-2 border border-stone-500 transition"
                  >
                    <MapIcon className="w-4 h-4" />
                    <span>{getInventoryLabel('openPhysicalMap', lang)}</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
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
                    <span className="text-[10px] text-zinc-400 uppercase font-bold block">{ui.balance}</span>
                    <span className="text-base font-mono font-bold text-[#d4a954] tabular-nums">
                      ${profile.cash.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-zinc-400 uppercase font-bold block">{ui.location}</span>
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
                    <div className="w-14 h-14 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center shadow-lg group-hover:border-zinc-500 transition relative">
                      <MessageSquare className="w-6 h-6 text-zinc-100" />
                      <span className="absolute -top-1 -right-1 bg-red-800 text-zinc-100 text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                        2
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-zinc-100">GPI Zap</span>
                    <span className="text-[9px] text-zinc-400 -mt-1">{ui.messagesSub}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openApp('shop')}
                    className="flex flex-col items-center gap-1.5 group"
                  >
                    <div className="w-14 h-14 rounded-xl bg-zinc-800 border border-[#b3893b]/60 flex items-center justify-center shadow-lg group-hover:border-[#b3893b] transition">
                      <ShoppingBag className="w-6 h-6 text-[#d4a954]" />
                    </div>
                    <span className="text-[11px] font-bold text-zinc-100">DriftMarket</span>
                    <span className="text-[9px] text-zinc-400 -mt-1">{ui.shopSub}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openApp('gps')}
                    className="flex flex-col items-center gap-1.5 group"
                  >
                    <div className="w-14 h-14 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center shadow-lg group-hover:border-zinc-500 transition">
                      <Navigation className="w-6 h-6 text-stone-200" />
                    </div>
                    <span className="text-[11px] font-bold text-zinc-100">GPI Maps</span>
                    <span className="text-[9px] text-zinc-400 -mt-1">{ui.gpsSub}</span>
                  </button>
                </div>

                {/* Alan Voice Tip Quick Card */}
                <button
                  type="button"
                  onClick={() => audioEngine.playVoiceLine(TUTORIAL_AUDIO.intro)}
                  className="mt-1 bg-zinc-900/95 border border-zinc-700 rounded-xl p-3 flex items-center gap-3 text-left hover:border-[#b3893b] transition"
                >
                  <div className="w-9 h-9 rounded-full bg-[#b3893b] text-zinc-950 flex items-center justify-center shrink-0">
                    <Volume2 className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-[#d4a954] block">{ui.alanTitle}</span>
                    <span className="text-[10px] text-zinc-400">{ui.alanHint}</span>
                  </div>
                </button>
              </div>

              {/* Mini Music Player Widget */}
              <div className="relative z-10 bg-zinc-900 border border-zinc-800 rounded-xl p-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center shrink-0">
                    <Music className="w-4 h-4 text-[#d4a954]" />
                  </div>
                  <div className="truncate">
                    <span className="text-[11px] font-bold text-zinc-100 block truncate">{ui.themeTitle}</span>
                    <span className="text-[9px] font-mono text-zinc-400 block">{t(lang, 'phone.radioTab')} 122 BPM</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={toggleMusic}
                  className="p-2 rounded-lg bg-[#b3893b] text-zinc-950 hover:bg-[#c29747] shrink-0"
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
              <div className="flex gap-1.5 p-2 bg-zinc-900/80 border-b border-zinc-800 overflow-x-auto shrink-0">
                {contacts.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedContactId(c.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 border transition ${
                      c.id === currentContact.id
                        ? 'bg-stone-200 border-stone-300 text-zinc-950'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    <span className={`w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center ${c.avatarBg}`}>
                      {c.initials}
                    </span>
                    <span>{c.name.split(' ')[0]}</span>
                  </button>
                ))}
              </div>

              {/* Active Contact Subheader */}
              <div className="px-3 py-1.5 bg-zinc-900/50 border-b border-zinc-800/80 flex items-center justify-between shrink-0">
                <span className="text-[11px] font-bold text-zinc-100">{currentContact.name}</span>
                <span className="text-[10px] text-[#d4a954]">{currentContact.role}</span>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
                {currentContact.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-snug ${
                      m.sender === 'me'
                        ? 'self-end bg-stone-200 text-zinc-950 rounded-br-xs'
                        : 'self-start bg-zinc-800 text-zinc-100 rounded-bl-xs'
                    }`}
                  >
                    <p>{m.text}</p>
                    {m.audioUrl && (
                      <button
                        type="button"
                        onClick={() => audioEngine.playVoiceLine(m.audioUrl!)}
                        className="mt-1.5 inline-flex items-center gap-1 bg-[#b3893b] text-zinc-950 font-bold text-[10px] px-2 py-0.5 rounded-md"
                      >
                        <Volume2 className="w-3 h-3" /> {ui.listenVoice}
                      </button>
                    )}
                    <span className="block text-[9px] opacity-65 mt-1 text-right">{m.time}</span>
                  </div>
                ))}
              </div>

              <div className="p-2 bg-zinc-900 border-t border-zinc-800 flex flex-col gap-1.5 shrink-0">
                <div className="flex gap-1 overflow-x-auto pb-0.5">
                  {ui.quickMsgs.map((quick) => (
                    <button
                      key={quick}
                      type="button"
                      onClick={() => handleSendMessage(quick)}
                      className="text-[10px] font-semibold bg-zinc-800 hover:bg-zinc-700 text-stone-200 px-2 py-1 rounded-lg shrink-0"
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
                    placeholder={ui.msgPlaceholder}
                    className="flex-1 bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-[#b3893b]"
                  />
                  <button
                    type="submit"
                    className="p-2 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* APP 2: DRIFTMARKET (SHOP) */}
          {activeApp === 'shop' && (
            <div className="h-full flex flex-col">
              <div className="p-3 bg-zinc-900/80 border-b border-zinc-800 flex items-center justify-between shrink-0">
                <div>
                  <span className="text-[10px] text-zinc-400 uppercase font-bold block">{t(lang, 'common.cash')}</span>
                  <span className="text-sm font-mono font-bold text-[#d4a954] tabular-nums">${profile.cash.toLocaleString()}</span>
                </div>
                <div className="flex gap-1">
                  {(['all', 'boost', 'gear', 'orders'] as const).map((tabId) => (
                    <button
                      key={tabId}
                      type="button"
                      onClick={() => setShopTab(tabId)}
                      className={`px-2 py-1 rounded-md text-[10px] font-bold ${
                        shopTab === tabId ? 'bg-stone-200 text-zinc-950' : 'bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      {tabId === 'all' ? ui.all : tabId === 'boost' ? ui.boosts : tabId === 'gear' ? ui.gear : ui.orders}
                    </button>
                  ))}
                </div>
              </div>

              {shopFeedback && (
                <div className="mx-3 mt-2 bg-zinc-900 border border-[#b3893b] text-stone-200 text-[11px] font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shrink-0">
                  <PackageCheck className="w-4 h-4 shrink-0 text-[#d4a954]" />
                  <span>{shopFeedback}</span>
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2.5">
                {filteredShopItems.length === 0 ? (
                  <p className="text-xs text-zinc-400 text-center py-8">{ui.noOrders}</p>
                ) : (
                  filteredShopItems.map((item) => {
                    const owned = item.effect === 'cosmetic' && purchasedIds.includes(item.id);
                    const canAfford = profile.cash >= item.price;
                    return (
                      <div
                        key={item.id}
                        className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <Package className="w-3.5 h-3.5 text-[#d4a954]" />
                              <span className="text-xs font-bold text-zinc-100">{item.name}</span>
                            </div>
                            <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">{item.description}</p>
                          </div>
                          <span className="text-xs font-mono font-bold text-stone-200 shrink-0 tabular-nums">
                            ${item.price.toLocaleString()}
                          </span>
                        </div>

                        <button
                          type="button"
                          disabled={owned || !canAfford}
                          onClick={() => handleBuy(item)}
                          className={`w-full py-1.5 rounded-lg text-[11px] font-bold transition ${
                            owned
                              ? 'bg-zinc-800 text-stone-300 border border-zinc-600'
                              : canAfford
                              ? 'bg-[#b3893b] hover:bg-[#c29747] text-zinc-950'
                              : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                          }`}
                        >
                          {owned ? t(lang, 'phone.owned') : canAfford ? ui.buyDrone : ui.insufficientCash}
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
              <div className="p-2.5 bg-zinc-900/80 border-b border-zinc-800 shrink-0">
                <svg viewBox="0 0 100 100" className="w-full h-40 bg-zinc-950 rounded-xl border border-zinc-700 overflow-hidden">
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
                            ? '#785a3a'
                            : z.biome === 'forest'
                            ? '#2f4536'
                            : z.biome === 'bridge'
                            ? '#52525b'
                            : z.label === 'Praia'
                            ? '#334155'
                            : '#27272a'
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
                        fill={b.biome === 'desert' ? '#5c462e' : b.biome === 'forest' ? '#233629' : '#18181b'}
                        stroke="#3f3f46"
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
                      fill="#b3893b"
                    />
                  ))}

                  {/* Active Route Line */}
                  {telemetry.activeGps && (
                    <line
                      x1={toRadarX(telemetry.playerX)}
                      y1={toRadarY(telemetry.playerZ)}
                      x2={toRadarX(telemetry.activeGps.x)}
                      y2={toRadarY(telemetry.activeGps.z)}
                      stroke="#e7e5e4"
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
                          fill={isSelected ? '#e7e5e4' : '#b3893b'}
                          stroke="#09090b"
                          strokeWidth="0.5"
                        />
                      </g>
                    );
                  })}

                  {/* Player Position */}
                  <g transform={`translate(${toRadarX(telemetry.playerX)}, ${toRadarY(telemetry.playerZ)}) rotate(${headingDeg})`}>
                    <polygon points="0,-4 3,3 0,1.5 -3,3" fill="#ffffff" stroke="#18181b" strokeWidth="0.7" />
                  </g>
                </svg>

                {telemetry.activeGps ? (
                  <div className="mt-2 bg-zinc-900 border border-zinc-600 rounded-lg px-2.5 py-1.5 flex items-center justify-between text-[11px]">
                    <span className="font-bold text-stone-200 truncate">
                      {ui.routePrefix} {telemetry.activeGps.name} ({telemetry.activeGps.distance}m)
                    </span>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.setGpsDestination(null)}
                      className="text-[10px] font-bold text-red-400 hover:underline ml-2 shrink-0"
                    >
                      {t(lang, 'common.cancel')}
                    </button>
                  </div>
                ) : (
                  <p className="text-[10px] text-zinc-400 mt-1.5 text-center">{ui.selectGps}</p>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-2.5 flex flex-col gap-2">
                {mapWaypoints.map((wp) => {
                  const dist = Math.round(Math.hypot(wp.x - telemetry.playerX, wp.z - telemetry.playerZ));
                  const isActive = telemetry.activeGps?.name === wp.name;
                  return (
                    <div
                      key={wp.id}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                        isActive ? 'bg-zinc-900 border-stone-300' : 'bg-zinc-900/70 border-zinc-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <MapPin className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-stone-200' : 'text-[#d4a954]'}`} />
                          <span className="text-xs font-bold text-zinc-100 truncate">{wp.name}</span>
                        </div>
                        <span className="text-[10px] text-zinc-400 block truncate">
                          {wp.district} • {dist}m
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectWaypoint(wp)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0 ${
                          isActive ? 'bg-red-900/80 text-red-200' : 'bg-stone-200 text-zinc-950'
                        }`}
                      >
                        {isActive ? ui.stop : ui.go}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
            </>
          )}
        </div>

        {/* Bottom Home Pill Bar */}
        <div className="bg-zinc-950 py-2 flex items-center justify-center border-t border-zinc-900 shrink-0">
          <button
            type="button"
            onClick={() => openApp('home')}
            className="w-24 h-1.5 rounded-full bg-zinc-700 hover:bg-[#b3893b] transition"
            title="Voltar para Tela Inicial do Celular"
          />
        </div>
      </div>
    </div>
  );
};
