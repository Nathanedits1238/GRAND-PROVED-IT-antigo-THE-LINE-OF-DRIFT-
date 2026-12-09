import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Globe,
  Lock,
  Plus,
  Play,
  RefreshCw,
  Swords,
  Shield,
  Compass,
  Users
} from 'lucide-react';
import { GameLanguage, MapId, MultiplayerRoomModel, PlayerProfile, ServerModeId } from '../types/game';
import { GAME_MAPS } from '../data/gameData';
import { localizeMapInfo, normalizeLanguage, t } from '../i18n/translations';

interface MultiplayerScreenProps {
  profile: PlayerProfile;
  onBack: () => void;
  onJoinRoom: (roomCode: string, mapId?: MapId, mode?: ServerModeId, serverName?: string) => void;
}

const MODE_LABELS_I18N: Record<GameLanguage, Record<ServerModeId, { label: string; desc: string; badgeClass: string }>> = {
  pt: {
    free_roam: { label: 'Mundo Aberto', desc: 'Exploração, rampas & combos em equipe', badgeClass: 'text-zinc-300 border-zinc-700 bg-zinc-950' },
    race_bet: { label: 'Corridas Apostadas', desc: 'Desafios em dinheiro real do jogo', badgeClass: 'text-[#b3893b] border-[#b3893b]/50 bg-zinc-950' },
    coop_escape: { label: 'Fuga Co-op Polícia', desc: 'Quebrem cercos juntos com bônus', badgeClass: 'text-stone-200 border-zinc-600 bg-zinc-900' }
  },
  en: {
    free_roam: { label: 'Open World', desc: 'Exploration, stunts & team combos', badgeClass: 'text-zinc-300 border-zinc-700 bg-zinc-950' },
    race_bet: { label: 'Wager Races', desc: 'High-stakes cash head-to-head runs', badgeClass: 'text-[#b3893b] border-[#b3893b]/50 bg-zinc-950' },
    coop_escape: { label: 'Co-op Police Escape', desc: 'Break roadblocks together for bonus cash', badgeClass: 'text-stone-200 border-zinc-600 bg-zinc-900' }
  },
  es: {
    free_roam: { label: 'Mundo Abierto', desc: 'Exploración, rampas y combos en equipo', badgeClass: 'text-zinc-300 border-zinc-700 bg-zinc-950' },
    race_bet: { label: 'Carreras Apostadas', desc: 'Duelos con dinero del juego en riesgo', badgeClass: 'text-[#b3893b] border-[#b3893b]/50 bg-zinc-950' },
    coop_escape: { label: 'Fuga Co-op Policía', desc: 'Rompan cercos juntos con bonos', badgeClass: 'text-stone-200 border-zinc-600 bg-zinc-900' }
  },
  ko: {
    free_roam: { label: '오픈 월드', desc: '자유 탐험 및 팀 콤보 주행', badgeClass: 'text-zinc-300 border-zinc-700 bg-zinc-950' },
    race_bet: { label: '내기 레이스', desc: '게임 자금을 건 일대일 대결', badgeClass: 'text-[#b3893b] border-[#b3893b]/50 bg-zinc-950' },
    coop_escape: { label: '협동 경찰 탈출', desc: '경찰 포위망을 함께 돌파하세요', badgeClass: 'text-stone-200 border-zinc-600 bg-zinc-900' }
  },
  zh: {
    free_roam: { label: '开放世界', desc: '自由探索与团队特技漂移', badgeClass: 'text-zinc-300 border-zinc-700 bg-zinc-950' },
    race_bet: { label: '赌注竞速', desc: '高额游戏奖金街头对决', badgeClass: 'text-[#b3893b] border-[#b3893b]/50 bg-zinc-950' },
    coop_escape: { label: '合作逃亡', desc: '协力冲破警方封锁线', badgeClass: 'text-stone-200 border-zinc-600 bg-zinc-900' }
  }
};

const MP_UI: Record<GameLanguage, {
  closeForm: string;
  createServer: string;
  publicLobby: string;
  privateRoom: string;
  mode: string;
  lobbyDesc: string;
  connectServer: string;
  backList: string;
  newServerTitle: string;
  realtimeWs: string;
  territory: string;
  publicBtn: string;
  privateBtn: string;
  creating: string;
  openNow: string;
  publicTitle: string;
  activeCount: string;
  joinDirect: string;
  pinTitle: string;
  pinDesc: string;
  privateList: string;
  roomsCount: string;
  noPrivate: string;
}> = {
  pt: {
    closeForm: 'Fechar Formulário',
    createServer: 'Criar Servidor',
    publicLobby: 'Servidor Público Global',
    privateRoom: 'Sala Privada',
    mode: 'Modo',
    lobbyDesc: 'Dentro do servidor você verá os carros dos outros pilotos em 3D, poderá apostar corridas, enviar SOS e fugir da polícia em grupo.',
    connectServer: 'Conectar ao Servidor',
    backList: 'Voltar à Lista de Servidores',
    newServerTitle: 'Configurar Novo Servidor Online',
    realtimeWs: 'Conexão WebSocket em Tempo Real',
    territory: 'Território (Mapa)',
    publicBtn: 'Público (Aberto)',
    privateBtn: 'Privado (Só PIN)',
    creating: 'Criando...',
    openNow: 'Abrir Servidor Agora',
    publicTitle: 'Servidores Públicos (Acesso Global)',
    activeCount: 'ativos',
    joinDirect: 'Entrar Direto',
    pinTitle: 'Entrar por PIN (4 Dígitos)',
    pinDesc: 'Conecte-se em qualquer sala privada criada por amigos à distância.',
    privateList: 'Salas Privadas Listadas',
    roomsCount: 'salas',
    noPrivate: 'Nenhuma sala privada listada no momento. Crie uma acima ou entre nos servidores públicos.'
  },
  en: {
    closeForm: 'Close Form',
    createServer: 'Create Server',
    publicLobby: 'Global Public Server',
    privateRoom: 'Private Room',
    mode: 'Mode',
    lobbyDesc: 'Inside the lobby you will see other players in 3D, wager on street runs, send SOS pings, and escape police together.',
    connectServer: 'Connect to Server',
    backList: 'Back to Server List',
    newServerTitle: 'Configure New Online Server',
    realtimeWs: 'Real-Time WebSocket Link',
    territory: 'Territory (Map)',
    publicBtn: 'Public (Open)',
    privateBtn: 'Private (PIN Only)',
    creating: 'Creating...',
    openNow: 'Launch Server Now',
    publicTitle: 'Public Servers (Global Access)',
    activeCount: 'active',
    joinDirect: 'Join Now',
    pinTitle: 'Join via 4-Digit PIN',
    pinDesc: 'Connect to any private lobby hosted remotely by friends.',
    privateList: 'Listed Private Rooms',
    roomsCount: 'rooms',
    noPrivate: 'No private rooms listed right now. Create one above or join a public server.'
  },
  es: {
    closeForm: 'Cerrar Formulario',
    createServer: 'Crear Servidor',
    publicLobby: 'Servidor Público Global',
    privateRoom: 'Sala Privada',
    mode: 'Modo',
    lobbyDesc: 'Dentro verás los vehículos de otros pilotos en 3D, podrás apostar carreras y escapar de la policía en grupo.',
    connectServer: 'Conectar al Servidor',
    backList: 'Volver a Servidores',
    newServerTitle: 'Configurar Nuevo Servidor',
    realtimeWs: 'Conexión WebSocket en Vivo',
    territory: 'Territorio (Mapa)',
    publicBtn: 'Público (Abierto)',
    privateBtn: 'Privado (Solo PIN)',
    creating: 'Creando...',
    openNow: 'Abrir Servidor',
    publicTitle: 'Servidores Públicos (Acceso Global)',
    activeCount: 'activos',
    joinDirect: 'Entrar Directo',
    pinTitle: 'Entrar por PIN (4 Dígitos)',
    pinDesc: 'Conéctate a cualquier sala privada creada por amigos.',
    privateList: 'Salas Privadas Listadas',
    roomsCount: 'salas',
    noPrivate: 'No hay salas privadas listadas. Crea una arriba o únete a servidores públicos.'
  },
  ko: {
    closeForm: '양식 닫기',
    createServer: '서버 만들기',
    publicLobby: '글로벌 공개 서버',
    privateRoom: '비공개 방',
    mode: '모드',
    lobbyDesc: '서버 안에서는 다른 드라이버의 3D 차량을 보고 내기 레이스, SOS 요청 및 협동 탈출을 즐길 수 있습니다.',
    connectServer: '서버 접속',
    backList: '서버 목록으로 돌아가기',
    newServerTitle: '새 온라인 서버 설정',
    realtimeWs: '실시간 WebSocket 연결',
    territory: '지역 (지도)',
    publicBtn: '공개 (모두)',
    privateBtn: '비공개 (PIN)',
    creating: '생성 중...',
    openNow: '서버 열기',
    publicTitle: '공개 서버 (글로벌 접속)',
    activeCount: '활성',
    joinDirect: '바로 참여',
    pinTitle: 'PIN 번호로 참여 (4자리)',
    pinDesc: '친구가 만든 비공개 방 코드로 바로 접속하세요.',
    privateList: '비공개 방 목록',
    roomsCount: '개',
    noPrivate: '현재 표시된 비공개 방이 없습니다. 위에서 새 방을 만들거나 공개 서버에 참여하세요.'
  },
  zh: {
    closeForm: '收起表单',
    createServer: '创建服务器',
    publicLobby: '全球公开服务器',
    privateRoom: '私人房间',
    mode: '模式',
    lobbyDesc: '进入服务器后可看到其他车手的3D载具，参与奖金竞速、发送求救信号并与队友合作逃脱。',
    connectServer: '连接服务器',
    backList: '返回服务器列表',
    newServerTitle: '配置新的在线服务器',
    realtimeWs: '实时 WebSocket 连接',
    territory: '区域（地图）',
    publicBtn: '公开（全网可见）',
    privateBtn: '私密（仅 PIN 码）',
    creating: '创建中...',
    openNow: '立即开启服务器',
    publicTitle: '公开服务器（全球互联）',
    activeCount: '在线',
    joinDirect: '直接加入',
    pinTitle: '通过 4 位 PIN 码加入',
    pinDesc: '连接好友远程创建的私人房间。',
    privateList: '私人房间列表',
    roomsCount: '个房间',
    noPrivate: '暂无公开列出的私人房间，可在上方新建或加入公开服务器。'
  }
};

export const MultiplayerScreen: React.FC<MultiplayerScreenProps> = ({
  profile,
  onBack,
  onJoinRoom
}) => {
  const lang = normalizeLanguage(profile.language);
  const ui = MP_UI[lang];
  const MODE_LABELS = MODE_LABELS_I18N[lang];

  const [roomsList, setRoomsList] = useState<MultiplayerRoomModel[]>([]);
  const [codeDigits, setCodeDigits] = useState('');
  const [activeLobbyRoom, setActiveLobbyRoom] = useState<MultiplayerRoomModel | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newServerName, setNewServerName] = useState(`${profile.name} Lobby`);
  const [newMapId, setNewMapId] = useState<MapId>(profile.selectedTrackId);
  const [newMode, setNewMode] = useState<ServerModeId>('race_bet');
  const [newIsPublic, setNewIsPublic] = useState(true);

  const loadRooms = useCallback(async () => {
    try {
      const res = await fetch('/api/rooms');
      if (res.ok) {
        const data = (await res.json()) as MultiplayerRoomModel[];
        setRoomsList(data);
      }
    } catch {
      // Ignore transient network hiccups
    }
  }, []);

  useEffect(() => {
    loadRooms();
    const id = window.setInterval(loadRooms, 5000);
    return () => window.clearInterval(id);
  }, [loadRooms]);

  const publicServers = roomsList.filter((r) => r.isPublic);
  const privateServers = roomsList.filter((r) => !r.isPublic);

  const handleJoinByCode = () => {
    if (codeDigits.length !== 4) return;
    const match = roomsList.find((r) => r.code === codeDigits);
    if (match) {
      setActiveLobbyRoom(match);
    } else {
      setActiveLobbyRoom({
        code: codeDigits,
        name: `${ui.privateRoom} #${codeDigits}`,
        trackId: profile.selectedTrackId,
        hostName: 'Remote',
        playerCount: 1,
        maxPlayers: 12,
        status: 'Live',
        isPublic: false,
        mapId: profile.selectedTrackId,
        mode: 'free_roam'
      });
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsConnecting(true);
    const newCode = Math.floor(2000 + Math.random() * 7999).toString();
    const payload = {
      code: newCode,
      name: newServerName.trim() || `${profile.name} Server`,
      trackId: newMapId,
      hostName: profile.name,
      isPublic: newIsPublic,
      mapId: newMapId,
      mode: newMode
    };
    let created: MultiplayerRoomModel = {
      ...payload,
      playerCount: 1,
      maxPlayers: 16,
      status: 'Open'
    };
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        created = await res.json();
        await loadRooms();
      }
    } catch {
      // Offline fallback
    }
    setIsConnecting(false);
    setShowCreateForm(false);
    setActiveLobbyRoom(created);
  };

  const getMapLabel = (mId: MapId) => localizeMapInfo(mId, lang).name;

  return (
    <div className="w-full h-full min-h-screen bg-zinc-950 text-zinc-100 flex flex-col p-4 sm:p-6 overflow-y-auto">
      <header className="max-w-5xl mx-auto w-full flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-amber-500/70 text-zinc-200 hover:text-amber-400 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-zinc-50">
              {t(lang, 'multiplayer.title')}
            </h1>
            <p className="text-xs text-zinc-400">{t(lang, 'multiplayer.subtitle')}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadRooms}
            className="px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-300 flex items-center gap-1.5 whitespace-nowrap transition"
          >
            <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
            <span>{t(lang, 'multiplayer.refresh')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveLobbyRoom(null);
              setShowCreateForm((v) => !v);
            }}
            className="px-3.5 py-2 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition"
          >
            <Plus className="w-4 h-4" />
            <span>{showCreateForm ? ui.closeForm : ui.createServer}</span>
          </button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto w-full my-6 flex flex-col gap-6">
        {activeLobbyRoom ? (
          <div className="max-w-lg mx-auto w-full bg-zinc-900 border border-zinc-800 rounded-xl p-7 flex flex-col items-center text-center">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400 mb-2">
              {activeLobbyRoom.isPublic ? <Globe className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              <span>{activeLobbyRoom.isPublic ? ui.publicLobby : ui.privateRoom}</span>
            </div>

            <h2 className="font-display text-2xl font-bold text-zinc-50">{activeLobbyRoom.name}</h2>

            <div className="text-4xl font-mono font-bold text-amber-400 tracking-widest my-3 bg-zinc-950 border border-zinc-800 px-6 py-2 rounded-lg tabular-nums">
              #{activeLobbyRoom.code}
            </div>

            <div className="flex flex-wrap justify-center gap-2 text-xs mb-5">
              <span className="px-2.5 py-1 rounded bg-zinc-950 border border-zinc-800 text-zinc-200 font-semibold">
                {t(lang, 'common.map')}: {getMapLabel(activeLobbyRoom.mapId ?? 'the_jounnte')}
              </span>
              <span
                className={`px-2.5 py-1 rounded border font-semibold ${
                  MODE_LABELS[activeLobbyRoom.mode ?? 'free_roam'].badgeClass
                }`}
              >
                {ui.mode}: {MODE_LABELS[activeLobbyRoom.mode ?? 'free_roam'].label}
              </span>
              <span className="px-2.5 py-1 rounded bg-zinc-950 border border-zinc-800 text-zinc-300 font-mono tabular-nums">
                {activeLobbyRoom.playerCount}/{activeLobbyRoom.maxPlayers} online
              </span>
            </div>

            <p className="text-xs text-zinc-400 max-w-sm mb-6 leading-relaxed">
              {ui.lobbyDesc}
            </p>

            <div className="w-full max-w-xs flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() =>
                  onJoinRoom(
                    activeLobbyRoom.code,
                    activeLobbyRoom.mapId,
                    activeLobbyRoom.mode,
                    activeLobbyRoom.name
                  )
                }
                className="w-full h-11 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 font-bold text-sm transition flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-zinc-950" />
                <span>{ui.connectServer}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveLobbyRoom(null)}
                className="text-xs font-semibold text-zinc-400 hover:text-zinc-200 py-2 transition"
              >
                {ui.backList}
              </button>
            </div>
          </div>
        ) : (
          <>
            {showCreateForm && (
              <form
                onSubmit={handleCreateRoom}
                className="bg-zinc-900 border border-amber-500/40 rounded-xl p-5 flex flex-col gap-4"
              >
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400">
                    {ui.newServerTitle}
                  </h2>
                  <span className="text-[11px] text-zinc-400">{ui.realtimeWs}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-[11px] font-bold text-zinc-400 uppercase block mb-1.5">
                      {t(lang, 'multiplayer.roomName')}
                    </label>
                    <input
                      type="text"
                      maxLength={32}
                      value={newServerName}
                      onChange={(e) => setNewServerName(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg bg-zinc-950 border border-zinc-700 focus:border-amber-500 text-sm text-zinc-100 outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-zinc-400 uppercase block mb-1.5">
                      {ui.territory}
                    </label>
                    <select
                      value={newMapId}
                      onChange={(e) => setNewMapId(e.target.value as MapId)}
                      className="w-full h-10 px-3 rounded-lg bg-zinc-950 border border-zinc-700 focus:border-amber-500 text-sm text-zinc-100 outline-none"
                    >
                      {GAME_MAPS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {localizeMapInfo(m.id, lang).name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-zinc-400 uppercase block mb-1.5">
                      {t(lang, 'multiplayer.serverMode')}
                    </label>
                    <select
                      value={newMode}
                      onChange={(e) => setNewMode(e.target.value as ServerModeId)}
                      className="w-full h-10 px-3 rounded-lg bg-zinc-950 border border-zinc-700 focus:border-amber-500 text-sm text-zinc-100 outline-none"
                    >
                      <option value="race_bet">{MODE_LABELS.race_bet.label}</option>
                      <option value="coop_escape">{MODE_LABELS.coop_escape.label}</option>
                      <option value="free_roam">{MODE_LABELS.free_roam.label}</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-2 bg-zinc-950 border border-zinc-800 p-1 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setNewIsPublic(true)}
                      className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition ${
                        newIsPublic ? 'bg-stone-200 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>{ui.publicBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewIsPublic(false)}
                      className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition ${
                        !newIsPublic ? 'bg-stone-200 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>{ui.privateBtn}</span>
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isConnecting}
                    className="px-5 py-2.5 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 font-bold text-xs whitespace-nowrap transition"
                  >
                    {isConnecting ? ui.creating : ui.openNow}
                  </button>
                </div>
              </form>
            )}

            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-amber-400" />
                  <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-200">
                    {ui.publicTitle}
                  </h2>
                </div>
                <span className="text-xs font-mono text-zinc-400 tabular-nums">
                  {publicServers.length} {ui.activeCount}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {publicServers.map((room) => {
                  const roomMode = room.mode ?? 'free_roam';
                  const roomMap = room.mapId ?? 'the_jounnte';
                  const modeMeta = MODE_LABELS[roomMode] ?? MODE_LABELS.free_roam;
                  return (
                    <div
                      key={room.code}
                      className="bg-zinc-900 border border-zinc-800 hover:border-amber-500/60 rounded-xl p-4 flex flex-col justify-between gap-4 transition"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="px-2 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-amber-400 font-mono text-[11px] font-bold tabular-nums">
                              #{room.code}
                            </span>
                            <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${modeMeta.badgeClass}`}>
                              {modeMeta.label}
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-zinc-50 truncate">{room.name}</h3>
                          <p className="text-xs text-zinc-400 mt-0.5">{modeMeta.desc}</p>
                        </div>

                        <div className="flex flex-col items-end shrink-0 font-mono tabular-nums">
                          <div className="flex items-center gap-1 text-xs font-bold text-stone-200">
                            <Users className="w-3.5 h-3.5 text-[#b3893b]" />
                            <span>
                              {room.playerCount}/{room.maxPlayers}
                            </span>
                          </div>
                          <span className="text-[10px] text-zinc-500 mt-0.5">{getMapLabel(roomMap)}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-2 border-t border-zinc-800/80">
                        <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                          {room.mode === 'race_bet' ? (
                            <Swords className="w-3.5 h-3.5 text-[#b3893b]" />
                          ) : room.mode === 'coop_escape' ? (
                            <Shield className="w-3.5 h-3.5 text-stone-300" />
                          ) : (
                            <Compass className="w-3.5 h-3.5 text-zinc-400" />
                          )}
                          <span>Host: {room.hostName}</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onJoinRoom(room.code, room.mapId, room.mode, room.name)}
                          className="px-4 py-2 rounded-lg bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 font-bold text-xs flex items-center gap-1.5 whitespace-nowrap transition"
                        >
                          <Play className="w-3.5 h-3.5 fill-zinc-950" />
                          <span>{ui.joinDirect}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-5 bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                    <Lock className="w-4 h-4 text-[#b3893b]" />
                    <span>{ui.pinTitle}</span>
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1">{ui.pinDesc}</p>
                </div>

                <div className="flex items-center gap-2 mt-2">
                  <input
                    type="text"
                    maxLength={4}
                    value={codeDigits}
                    onChange={(e) => setCodeDigits(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="0000"
                    className="flex-1 h-11 bg-zinc-950 border border-zinc-700 focus:border-[#b3893b] rounded-lg text-center text-xl font-mono font-bold tracking-widest text-stone-100 outline-none tabular-nums"
                  />
                  <button
                    type="button"
                    disabled={codeDigits.length !== 4}
                    onClick={handleJoinByCode}
                    className="h-11 px-4 rounded-lg bg-[#b3893b] hover:bg-[#c29747] disabled:bg-zinc-800 disabled:text-zinc-600 text-zinc-950 font-bold text-xs whitespace-nowrap transition"
                  >
                    {t(lang, 'multiplayer.join')}
                  </button>
                </div>
              </div>

              <div className="md:col-span-7 bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    {ui.privateList}
                  </span>
                  <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
                    {privateServers.length} {ui.roomsCount}
                  </span>
                </div>

                {privateServers.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-4 text-center">{ui.noPrivate}</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {privateServers.map((room) => (
                      <div
                        key={room.code}
                        className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-950 border border-zinc-800"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800 text-amber-400 font-mono font-bold text-xs tabular-nums">
                            #{room.code}
                          </span>
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-zinc-100 block truncate">{room.name}</span>
                            <span className="text-[10px] text-zinc-500">
                              {getMapLabel(room.mapId ?? 'the_jounnte')} · {MODE_LABELS[room.mode ?? 'free_roam']?.label}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className="text-[11px] font-mono text-zinc-400 tabular-nums">
                            {room.playerCount}/{room.maxPlayers}
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveLobbyRoom(room)}
                            className="px-3 py-1.5 rounded-md bg-[#b3893b] hover:bg-[#c29747] text-zinc-950 font-bold text-xs transition"
                          >
                            {t(lang, 'multiplayer.join')}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
};
