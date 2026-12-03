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
import { MapId, MultiplayerRoomModel, PlayerProfile, ServerModeId } from '../types/game';
import { GAME_MAPS } from '../data/gameData';

interface MultiplayerScreenProps {
  profile: PlayerProfile;
  onBack: () => void;
  onJoinRoom: (roomCode: string, mapId?: MapId, mode?: ServerModeId, serverName?: string) => void;
}

const MODE_LABELS: Record<ServerModeId, { label: string; desc: string; badgeClass: string }> = {
  free_roam: {
    label: 'Mundo Aberto',
    desc: 'Exploração, rampas & combos em equipe',
    badgeClass: 'text-zinc-200 border-zinc-700 bg-zinc-900'
  },
  race_bet: {
    label: 'Corridas Apostadas',
    desc: 'Desafios em dinheiro real do jogo',
    badgeClass: 'text-amber-300 border-amber-500/50 bg-amber-950/50'
  },
  coop_escape: {
    label: 'Fuga Co-op Polícia',
    desc: 'Quebrem cercos juntos com bônus',
    badgeClass: 'text-sky-300 border-sky-500/50 bg-sky-950/50'
  }
};

export const MultiplayerScreen: React.FC<MultiplayerScreenProps> = ({
  profile,
  onBack,
  onJoinRoom
}) => {
  const [roomsList, setRoomsList] = useState<MultiplayerRoomModel[]>([]);
  const [codeDigits, setCodeDigits] = useState('');
  const [activeLobbyRoom, setActiveLobbyRoom] = useState<MultiplayerRoomModel | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  // Create server form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newServerName, setNewServerName] = useState(`Comboio de ${profile.name}`);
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
        name: `Sala Privada #${codeDigits}`,
        trackId: profile.selectedTrackId,
        hostName: 'Remoto',
        playerCount: 1,
        maxPlayers: 12,
        status: 'Em andamento',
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
      name: newServerName.trim() || `Servidor ${profile.name}`,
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
      status: 'Aberta'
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

  const getMapLabel = (mId: MapId) =>
    GAME_MAPS.find((m) => m.id === mId)?.name.replace(/^Mapa \d+: /, '') ?? mId;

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
              Servidores Online Globais
            </h1>
            <p className="text-xs text-zinc-400">
              Jogue via Internet com outros pilotos em qualquer lugar · Apostas &amp; Fuga Co-op
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadRooms}
            className="px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-300 flex items-center gap-1.5 whitespace-nowrap transition"
          >
            <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
            <span>Atualizar</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveLobbyRoom(null);
              setShowCreateForm((v) => !v);
            }}
            className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition"
          >
            <Plus className="w-4 h-4" />
            <span>{showCreateForm ? 'Fechar Formulário' : 'Criar Servidor'}</span>
          </button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto w-full my-6 flex flex-col gap-6">
        {activeLobbyRoom ? (
          <div className="max-w-lg mx-auto w-full bg-zinc-900 border border-zinc-800 rounded-xl p-7 flex flex-col items-center text-center">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400 mb-2">
              {activeLobbyRoom.isPublic ? <Globe className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              <span>{activeLobbyRoom.isPublic ? 'Servidor Público Global' : 'Sala Privada'}</span>
            </div>

            <h2 className="font-display text-2xl font-bold text-zinc-50">{activeLobbyRoom.name}</h2>

            <div className="text-4xl font-mono font-bold text-amber-400 tracking-widest my-3 bg-zinc-950 border border-zinc-800 px-6 py-2 rounded-lg tabular-nums">
              #{activeLobbyRoom.code}
            </div>

            <div className="flex flex-wrap justify-center gap-2 text-xs mb-5">
              <span className="px-2.5 py-1 rounded bg-zinc-950 border border-zinc-800 text-zinc-200 font-semibold">
                Mapa: {getMapLabel(activeLobbyRoom.mapId ?? 'the_jounnte')}
              </span>
              <span
                className={`px-2.5 py-1 rounded border font-semibold ${
                  MODE_LABELS[activeLobbyRoom.mode ?? 'free_roam'].badgeClass
                }`}
              >
                Modo: {MODE_LABELS[activeLobbyRoom.mode ?? 'free_roam'].label}
              </span>
              <span className="px-2.5 py-1 rounded bg-zinc-950 border border-zinc-800 text-zinc-300 font-mono tabular-nums">
                {activeLobbyRoom.playerCount}/{activeLobbyRoom.maxPlayers} online
              </span>
            </div>

            <p className="text-xs text-zinc-400 max-w-sm mb-6 leading-relaxed">
              Dentro do servidor você verá os carros dos outros pilotos em 3D, poderá apostar corridas em dinheiro, enviar SOS e fugir da polícia em grupo.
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
                className="w-full h-11 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-sm transition flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-zinc-950" />
                <span>Conectar ao Servidor</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveLobbyRoom(null)}
                className="text-xs font-semibold text-zinc-400 hover:text-zinc-200 py-2 transition"
              >
                Voltar à Lista de Servidores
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
                    Configurar Novo Servidor Online
                  </h2>
                  <span className="text-[11px] text-zinc-400">Conexão WebSocket em Tempo Real</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-[11px] font-bold text-zinc-400 uppercase block mb-1.5">
                      Nome do Servidor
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
                      Território (Mapa)
                    </label>
                    <select
                      value={newMapId}
                      onChange={(e) => setNewMapId(e.target.value as MapId)}
                      className="w-full h-10 px-3 rounded-lg bg-zinc-950 border border-zinc-700 focus:border-amber-500 text-sm text-zinc-100 outline-none"
                    >
                      {GAME_MAPS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-zinc-400 uppercase block mb-1.5">
                      Modo Principal
                    </label>
                    <select
                      value={newMode}
                      onChange={(e) => setNewMode(e.target.value as ServerModeId)}
                      className="w-full h-10 px-3 rounded-lg bg-zinc-950 border border-zinc-700 focus:border-amber-500 text-sm text-zinc-100 outline-none"
                    >
                      <option value="race_bet">Corridas Apostadas</option>
                      <option value="coop_escape">Fuga Co-op da Polícia</option>
                      <option value="free_roam">Mundo Aberto &amp; Rampas</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-2 bg-zinc-950 border border-zinc-800 p-1 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setNewIsPublic(true)}
                      className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition ${
                        newIsPublic ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>Público (Aberto na Internet)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewIsPublic(false)}
                      className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition ${
                        !newIsPublic ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Privado (Só PIN)</span>
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isConnecting}
                    className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs whitespace-nowrap transition"
                  >
                    {isConnecting ? 'Criando...' : 'Abrir Servidor Agora'}
                  </button>
                </div>
              </form>
            )}

            {/* Public Always-On Internet Servers */}
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-amber-400" />
                  <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-200">
                    Servidores Públicos (Acesso Global)
                  </h2>
                </div>
                <span className="text-xs font-mono text-zinc-400 tabular-nums">
                  {publicServers.length} ativos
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
                          <div className="flex items-center gap-1 text-xs font-bold text-emerald-400">
                            <Users className="w-3.5 h-3.5" />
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
                            <Swords className="w-3.5 h-3.5 text-amber-400" />
                          ) : room.mode === 'coop_escape' ? (
                            <Shield className="w-3.5 h-3.5 text-sky-400" />
                          ) : (
                            <Compass className="w-3.5 h-3.5 text-zinc-300" />
                          )}
                          <span>Host: {room.hostName}</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onJoinRoom(room.code, room.mapId, room.mode, room.name)}
                          className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs flex items-center gap-1.5 whitespace-nowrap transition"
                        >
                          <Play className="w-3.5 h-3.5 fill-zinc-950" />
                          <span>Entrar Direto</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Join by 4-Digit Code & Private Rooms */}
            <section className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-5 bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                    <Lock className="w-4 h-4 text-amber-400" />
                    <span>Entrar por PIN (4 Dígitos)</span>
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1">
                    Conecte-se em qualquer sala privada criada por amigos à distância.
                  </p>
                </div>

                <div className="flex items-center gap-2 mt-2">
                  <input
                    type="text"
                    maxLength={4}
                    value={codeDigits}
                    onChange={(e) => setCodeDigits(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="0000"
                    className="flex-1 h-11 bg-zinc-950 border border-zinc-700 focus:border-amber-500 rounded-lg text-center text-xl font-mono font-bold tracking-widest text-amber-400 outline-none tabular-nums"
                  />
                  <button
                    type="button"
                    disabled={codeDigits.length !== 4}
                    onClick={handleJoinByCode}
                    className="h-11 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-zinc-800 disabled:text-zinc-600 text-zinc-950 font-bold text-xs whitespace-nowrap transition"
                  >
                    Entrar
                  </button>
                </div>
              </div>

              <div className="md:col-span-7 bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    Salas Privadas Listadas
                  </span>
                  <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
                    {privateServers.length} salas
                  </span>
                </div>

                {privateServers.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-4 text-center">
                    Nenhuma sala privada listada no momento. Crie uma acima ou entre nos servidores públicos.
                  </p>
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
                              {getMapLabel(room.mapId ?? 'the_jounnte')} · {MODE_LABELS[room.mode ?? 'free_roam']?.label ?? 'Livre'}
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
                            className="px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs transition"
                          >
                            Entrar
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
