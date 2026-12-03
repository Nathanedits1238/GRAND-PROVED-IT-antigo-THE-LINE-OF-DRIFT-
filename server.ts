import express from 'express';
import type { Request, Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

// In-memory data structures
interface LeaderboardRecord {
  rank: number;
  pilotName: string;
  car: string;
  scoreOrTime: string;
  track: string;
  scoreNum: number;
}

let leaderboard: LeaderboardRecord[] = [
  { rank: 1, pilotName: "Luca Silva", car: "JDM Silvia S15 Spec-R", scoreOrTime: "128,450 PTS", track: "Shibuya Expressway", scoreNum: 128450 },
  { rank: 2, pilotName: "Miguel Torres", car: "Neo-Tokyo Muscle V8", scoreOrTime: "112,800 PTS", track: "Docks Drift Yard", scoreNum: 112800 },
  { rank: 3, pilotName: "Takeshi 'Ghost'", car: "Apex Cyber Hypercar", scoreOrTime: "98,340 PTS", track: "Neon Heights", scoreNum: 98340 },
  { rank: 4, pilotName: "Kira Nightfall", car: "JDM RX-7 Spirit", scoreOrTime: "89,120 PTS", track: "Underground Highway", scoreNum: 89120 },
  { rank: 5, pilotName: "Sgt. Ramirez", car: "Interceptor Tactical", scoreOrTime: "75,200 PTS", track: "Metro Ringway", scoreNum: 75200 },
  { rank: 6, pilotName: "CyberDrifter99", car: "JDM Silvia S15 Spec-R", scoreOrTime: "68,400 PTS", track: "Shibuya Expressway", scoreNum: 68400 },
  { rank: 7, pilotName: "Ren Tanaka", car: "Neo-Tokyo Muscle V8", scoreOrTime: "61,150 PTS", track: "Docks Drift Yard", scoreNum: 61150 },
  { rank: 8, pilotName: "Aiko Drift", car: "Apex Cyber Hypercar", scoreOrTime: "54,900 PTS", track: "Neon Heights", scoreNum: 54900 }
];

type ServerModeId = 'free_roam' | 'race_bet' | 'coop_escape';
type MapId = 'the_jounnte' | 'the_chamed' | 'the_laymed';
type LocomotionMode = 'car' | 'motorcycle' | 'bicycle' | 'skateboard' | 'on_foot';

interface RoomData {
  code: string;
  name: string;
  trackId: string;
  mapId: MapId;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  status: string;
  isPublic: boolean;
  mode: ServerModeId;
  lastActive: number;
}

interface RaceOfferState {
  raceId: string;
  challengerId: string;
  challengerName: string;
  opponentId?: string;
  opponentName?: string;
  betAmount: number;
  checkpointName: string;
  mapId: MapId;
  targetX: number;
  targetZ: number;
  status: 'open' | 'running' | 'finished';
  winnerId?: string;
  winnerName?: string;
  createdAt: number;
}

interface ServerChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  kind: 'chat' | 'race' | 'coop' | 'system';
  timestamp: number;
}

const PUBLIC_ROOM_CODES = new Set(['1001', '1002', '1003', '1004']);

const rooms = new Map<string, RoomData>([
  [
    '1001',
    {
      code: '1001',
      name: 'Servidor Público · The Jounnte Livre',
      trackId: 'the_jounnte',
      mapId: 'the_jounnte',
      hostName: 'GPI Global #1',
      playerCount: 0,
      maxPlayers: 16,
      status: 'Online · Aberto ao Mundo',
      isPublic: true,
      mode: 'free_roam',
      lastActive: Date.now()
    }
  ],
  [
    '1002',
    {
      code: '1002',
      name: 'Servidor Público · Corridas Apostadas',
      trackId: 'the_jounnte',
      mapId: 'the_jounnte',
      hostName: 'GPI Global #2',
      playerCount: 0,
      maxPlayers: 16,
      status: 'Online · Apostas Ativas',
      isPublic: true,
      mode: 'race_bet',
      lastActive: Date.now()
    }
  ],
  [
    '1003',
    {
      code: '1003',
      name: 'Servidor Público · Fuga Co-op da Polícia',
      trackId: 'the_chamed',
      mapId: 'the_chamed',
      hostName: 'GPI Global #3',
      playerCount: 0,
      maxPlayers: 16,
      status: 'Online · Esquadrão Co-op',
      isPublic: true,
      mode: 'coop_escape',
      lastActive: Date.now()
    }
  ],
  [
    '1004',
    {
      code: '1004',
      name: 'Servidor Público · Deserto The Laymed',
      trackId: 'the_laymed',
      mapId: 'the_laymed',
      hostName: 'GPI Global #4',
      playerCount: 0,
      maxPlayers: 16,
      status: 'Online · Alta Velocidade',
      isPublic: true,
      mode: 'free_roam',
      lastActive: Date.now()
    }
  ]
]);

const roomRaces = new Map<string, RaceOfferState[]>();
const roomChats = new Map<string, ServerChatMessage[]>();

function pushRoomChat(roomCode: string, msg: ServerChatMessage) {
  const list = roomChats.get(roomCode) ?? [];
  list.push(msg);
  if (list.length > 40) list.splice(0, list.length - 40);
  roomChats.set(roomCode, list);
}

// API Endpoints
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', name: 'THE LINE OF DRIFT (GRAND PROVED IT)', timestamp: Date.now() });
});

app.get('/api/leaderboard', (_req: Request, res: Response) => {
  res.json(leaderboard);
});

app.post('/api/leaderboard', (req: Request, res: Response) => {
  const { pilotName, car, scoreNum, track } = req.body;
  if (!pilotName || typeof scoreNum !== 'number') {
    res.status(400).json({ error: 'Dados inválidos' });
    return;
  }
  const newEntry: LeaderboardRecord = {
    rank: 0,
    pilotName: String(pilotName).slice(0, 24),
    car: String(car || 'JDM Silvia S15').slice(0, 32),
    scoreOrTime: `${scoreNum.toLocaleString()} PTS`,
    track: String(track || 'The Jounnte').slice(0, 32),
    scoreNum
  };
  leaderboard.push(newEntry);
  leaderboard.sort((a, b) => b.scoreNum - a.scoreNum);
  leaderboard = leaderboard.slice(0, 20).map((item, index) => ({
    ...item,
    rank: index + 1
  }));
  res.json({ success: true, leaderboard });
});

function syncRoomCounts() {
  const counts = new Map<string, number>();
  for (const peer of peers.values()) {
    counts.set(peer.roomCode, (counts.get(peer.roomCode) ?? 0) + 1);
  }
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    const count = counts.get(code) ?? 0;
    room.playerCount = count;
    if (count > 0) room.lastActive = now;
    if (!PUBLIC_ROOM_CODES.has(code) && count === 0 && now - room.lastActive > 15 * 60 * 1000) {
      rooms.delete(code);
      roomRaces.delete(code);
      roomChats.delete(code);
    }
  }
}

app.get('/api/rooms', (_req: Request, res: Response) => {
  syncRoomCounts();
  const list = Array.from(rooms.values()).sort((a, b) => {
    if (a.isPublic !== b.isPublic) return a.isPublic ? -1 : 1;
    return b.playerCount - a.playerCount;
  });
  res.json(list);
});

app.post('/api/rooms', (req: Request, res: Response) => {
  const { code, name, trackId, mapId, hostName, isPublic, mode } = req.body;
  const rawCode = String(code || Math.floor(2000 + Math.random() * 7999)).replace(/[^0-9]/g, '').slice(0, 4);
  const roomCode = rawCode.length === 4 ? rawCode : Math.floor(2000 + Math.random() * 7999).toString();
  const resolvedMap: MapId =
    mapId === 'the_chamed' || mapId === 'the_laymed' ? mapId : 'the_jounnte';
  const resolvedMode: ServerModeId =
    mode === 'race_bet' || mode === 'coop_escape' ? mode : 'free_roam';

  const existing = rooms.get(roomCode);
  if (existing) {
    res.json(existing);
    return;
  }

  const room: RoomData = {
    code: roomCode,
    name: String(name || (isPublic ? `Servidor Aberto #${roomCode}` : `Sala Privada #${roomCode}`)).slice(0, 44),
    trackId: trackId || resolvedMap,
    mapId: resolvedMap,
    hostName: String(hostName || 'Piloto Anônimo').slice(0, 24),
    playerCount: 0,
    maxPlayers: isPublic ? 16 : 8,
    status: isPublic ? 'Online · Público' : 'Sala Privada',
    isPublic: Boolean(isPublic),
    mode: resolvedMode,
    lastActive: Date.now()
  };
  rooms.set(roomCode, room);
  res.json(room);
});

// Create HTTP server
const server = http.createServer(app);

// WebSocket real-time lobby, race betting, co-op police escape & drift telemetry
const wss = new WebSocketServer({ server, path: '/ws' });

interface PeerSession {
  id: string;
  roomCode: string;
  name: string;
  carId: string;
  color: string;
  locomotionMode: LocomotionMode;
  mapId: MapId;
  x: number;
  y: number;
  z: number;
  rotY: number;
  speed: number;
  driftScore: number;
  isPursuing: boolean;
  heatLevel: number;
  ws: WebSocket;
}

const peers = new Map<WebSocket, PeerSession>();

wss.on('connection', (ws: WebSocket) => {
  const sessionId = Math.random().toString(36).substring(2, 10);

  ws.on('message', (messageRaw: string) => {
    try {
      const data = JSON.parse(messageRaw.toString());
      if (data.type === 'join_room') {
        const roomCode = String(data.roomCode || '1001').padStart(4, '0').slice(0, 4);
        const joinMap: MapId =
          data.mapId === 'the_chamed' || data.mapId === 'the_laymed' ? data.mapId : 'the_jounnte';

        if (!rooms.has(roomCode)) {
          rooms.set(roomCode, {
            code: roomCode,
            name: `Sala Online #${roomCode}`,
            trackId: joinMap,
            mapId: joinMap,
            hostName: String(data.name || 'Piloto').slice(0, 24),
            playerCount: 1,
            maxPlayers: 12,
            status: 'Online · Aberto',
            isPublic: true,
            mode: 'free_roam',
            lastActive: Date.now()
          });
        }

        const session: PeerSession = {
          id: sessionId,
          roomCode,
          name: String(data.name || 'Piloto').slice(0, 24),
          carId: String(data.carId || 'jdm_silvia'),
          color: String(data.color || '#f59e0b'),
          locomotionMode: data.locomotionMode || 'car',
          mapId: joinMap,
          x: Number(data.x) || 0,
          y: Number(data.y) || 0,
          z: Number(data.z) || 0,
          rotY: Number(data.rotY) || 0,
          speed: 0,
          driftScore: 0,
          isPursuing: false,
          heatLevel: Number(data.heatLevel) || 1,
          ws
        };

        peers.set(ws, session);
        syncRoomCounts();

        const sysJoin: ServerChatMessage = {
          id: `sys_${Date.now()}_${sessionId}`,
          senderId: 'system',
          senderName: 'Servidor',
          text: `${session.name} conectou ao servidor.`,
          kind: 'system',
          timestamp: Date.now()
        };
        pushRoomChat(roomCode, sysJoin);

        // Notify other room members
        broadcastToRoom(
          roomCode,
          {
            type: 'player_joined',
            player: {
              id: session.id,
              name: session.name,
              carId: session.carId,
              color: session.color,
              locomotionMode: session.locomotionMode,
              mapId: session.mapId,
              x: session.x,
              y: session.y,
              z: session.z,
              rotY: session.rotY,
              speed: session.speed,
              driftScore: session.driftScore,
              isPursuing: session.isPursuing,
              heatLevel: session.heatLevel
            },
            chat: sysJoin
          },
          ws
        );

        // Send existing room players, active races, and chat to joiner
        const othersInRoom = Array.from(peers.values())
          .filter((p) => p.roomCode === roomCode && p.id !== sessionId)
          .map((p) => ({
            id: p.id,
            name: p.name,
            carId: p.carId,
            color: p.color,
            locomotionMode: p.locomotionMode,
            mapId: p.mapId,
            x: p.x,
            y: p.y,
            z: p.z,
            rotY: p.rotY,
            speed: p.speed,
            driftScore: p.driftScore,
            isPursuing: p.isPursuing,
            heatLevel: p.heatLevel
          }));

        const races = (roomRaces.get(roomCode) ?? []).filter((r) => r.status !== 'finished');
        const chats = roomChats.get(roomCode) ?? [];

        ws.send(
          JSON.stringify({
            type: 'room_state',
            roomCode,
            selfId: sessionId,
            room: rooms.get(roomCode),
            players: othersInRoom,
            races,
            chats
          })
        );
      } else if (data.type === 'telemetry') {
        const session = peers.get(ws);
        if (session) {
          session.x = typeof data.x === 'number' ? data.x : session.x;
          session.y = typeof data.y === 'number' ? data.y : session.y;
          session.z = typeof data.z === 'number' ? data.z : session.z;
          session.rotY = typeof data.rotY === 'number' ? data.rotY : session.rotY;
          session.speed = typeof data.speed === 'number' ? data.speed : session.speed;
          session.driftScore = typeof data.driftScore === 'number' ? data.driftScore : session.driftScore;
          if (data.locomotionMode) session.locomotionMode = data.locomotionMode;
          if (data.mapId) session.mapId = data.mapId;
          if (typeof data.isPursuing === 'boolean') session.isPursuing = data.isPursuing;
          if (typeof data.heatLevel === 'number') session.heatLevel = data.heatLevel;

          broadcastToRoom(
            session.roomCode,
            {
              type: 'player_update',
              player: {
                id: session.id,
                name: session.name,
                carId: session.carId,
                color: session.color,
                locomotionMode: session.locomotionMode,
                mapId: session.mapId,
                x: session.x,
                y: session.y,
                z: session.z,
                rotY: session.rotY,
                speed: session.speed,
                driftScore: session.driftScore,
                isPursuing: session.isPursuing,
                heatLevel: session.heatLevel
              }
            },
            ws
          );
        }
      } else if (data.type === 'chat_message') {
        const session = peers.get(ws);
        if (!session) return;
        const cleanText = String(data.text || '').trim().slice(0, 140);
        if (!cleanText) return;
        const msg: ServerChatMessage = {
          id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          senderId: session.id,
          senderName: session.name,
          text: cleanText,
          kind: data.kind === 'coop' || data.kind === 'race' ? data.kind : 'chat',
          timestamp: Date.now()
        };
        pushRoomChat(session.roomCode, msg);
        broadcastToRoom(session.roomCode, { type: 'chat_message', message: msg });
      } else if (data.type === 'race_offer') {
        const session = peers.get(ws);
        if (!session) return;
        const betAmount = Math.max(250, Math.min(25000, Math.round(Number(data.betAmount) || 1000)));
        const race: RaceOfferState = {
          raceId: `race_${Date.now()}_${session.id}`,
          challengerId: session.id,
          challengerName: session.name,
          betAmount,
          checkpointName: String(data.checkpointName || 'Meta do Atlas').slice(0, 48),
          mapId: data.mapId || session.mapId,
          targetX: Number(data.targetX) || 1120,
          targetZ: Number(data.targetZ) || 1036,
          status: 'open',
          createdAt: Date.now()
        };
        const list = roomRaces.get(session.roomCode) ?? [];
        const filtered = list.filter((r) => r.challengerId !== session.id || r.status === 'running');
        filtered.push(race);
        roomRaces.set(session.roomCode, filtered);

        const notice: ServerChatMessage = {
          id: `sys_race_${Date.now()}`,
          senderId: 'system',
          senderName: 'Aposta',
          text: `${session.name} apostou $${betAmount.toLocaleString()} até ${race.checkpointName}!`,
          kind: 'race',
          timestamp: Date.now()
        };
        pushRoomChat(session.roomCode, notice);

        broadcastToRoom(session.roomCode, { type: 'race_update', race, chat: notice });
      } else if (data.type === 'race_accept') {
        const session = peers.get(ws);
        if (!session) return;
        const list = roomRaces.get(session.roomCode) ?? [];
        const race = list.find((r) => r.raceId === data.raceId);
        if (!race || race.status !== 'open' || race.challengerId === session.id) return;

        race.status = 'running';
        race.opponentId = session.id;
        race.opponentName = session.name;

        const notice: ServerChatMessage = {
          id: `sys_race_go_${Date.now()}`,
          senderId: 'system',
          senderName: 'Largada',
          text: `${session.name} aceitou! Corrida de $${race.betAmount.toLocaleString()} valendo até ${race.checkpointName}!`,
          kind: 'race',
          timestamp: Date.now()
        };
        pushRoomChat(session.roomCode, notice);

        broadcastToRoom(session.roomCode, { type: 'race_update', race, chat: notice });
      } else if (data.type === 'race_cancel') {
        const session = peers.get(ws);
        if (!session) return;
        const list = roomRaces.get(session.roomCode) ?? [];
        const idx = list.findIndex(
          (r) => r.raceId === data.raceId && r.challengerId === session.id && r.status === 'open'
        );
        if (idx >= 0) {
          const [removed] = list.splice(idx, 1);
          broadcastToRoom(session.roomCode, { type: 'race_removed', raceId: removed.raceId });
        }
      } else if (data.type === 'race_finish_claim') {
        const session = peers.get(ws);
        if (!session) return;
        const list = roomRaces.get(session.roomCode) ?? [];
        const race = list.find((r) => r.raceId === data.raceId);
        if (!race || race.status !== 'running') return;
        if (race.challengerId !== session.id && race.opponentId !== session.id) return;

        race.status = 'finished';
        race.winnerId = session.id;
        race.winnerName = session.name;

        const notice: ServerChatMessage = {
          id: `sys_race_win_${Date.now()}`,
          senderId: 'system',
          senderName: 'Vitória',
          text: `${session.name} venceu a corrida apostada e levou $${race.betAmount.toLocaleString()}!`,
          kind: 'race',
          timestamp: Date.now()
        };
        pushRoomChat(session.roomCode, notice);

        broadcastToRoom(session.roomCode, { type: 'race_finished', race, chat: notice });
      } else if (data.type === 'coop_sos') {
        const session = peers.get(ws);
        if (!session) return;
        const alert = {
          fromId: session.id,
          fromName: session.name,
          mapId: session.mapId,
          x: session.x,
          z: session.z,
          message: String(data.message || 'Preciso de reforço na fuga contra a polícia!').slice(0, 100),
          timestamp: Date.now()
        };
        const notice: ServerChatMessage = {
          id: `sys_sos_${Date.now()}`,
          senderId: session.id,
          senderName: session.name,
          text: `SOS CO-OP: ${alert.message}`,
          kind: 'coop',
          timestamp: Date.now()
        };
        pushRoomChat(session.roomCode, notice);
        broadcastToRoom(session.roomCode, { type: 'coop_sos', alert, chat: notice });
      } else if (data.type === 'coop_cop_destroyed') {
        const session = peers.get(ws);
        if (!session) return;
        const notice: ServerChatMessage = {
          id: `sys_cop_${Date.now()}`,
          senderId: 'system',
          senderName: 'Co-op',
          text: `${session.name} derrubou uma viatura! +25% progresso de fuga para a equipe!`,
          kind: 'coop',
          timestamp: Date.now()
        };
        pushRoomChat(session.roomCode, notice);
        broadcastToRoom(
          session.roomCode,
          {
            type: 'coop_bonus',
            byId: session.id,
            byName: session.name,
            escapeBoost: 25,
            cashBonus: 1500,
            chat: notice
          },
          ws
        );
      } else if (data.type === 'coop_escaped') {
        const session = peers.get(ws);
        if (!session) return;
        const notice: ServerChatMessage = {
          id: `sys_esc_${Date.now()}`,
          senderId: 'system',
          senderName: 'Co-op',
          text: `${session.name} despistou o cerco! Bônus de fuga em equipe distribuído.`,
          kind: 'coop',
          timestamp: Date.now()
        };
        pushRoomChat(session.roomCode, notice);
        broadcastToRoom(
          session.roomCode,
          {
            type: 'coop_escape_assist',
            byId: session.id,
            byName: session.name,
            cashBonus: 2500,
            repBonus: 150,
            chat: notice
          },
          ws
        );
      }
    } catch {
      // Ignore malformed packets
    }
  });

  ws.on('close', () => {
    const session = peers.get(ws);
    if (session) {
      broadcastToRoom(session.roomCode, {
        type: 'player_left',
        id: session.id
      });
      peers.delete(ws);
      syncRoomCounts();
    }
  });
});

function broadcastToRoom(roomCode: string, payload: unknown, excludeWs?: WebSocket) {
  const json = JSON.stringify(payload);
  for (const [socket, session] of peers.entries()) {
    if (session.roomCode === roomCode && socket !== excludeWs && socket.readyState === WebSocket.OPEN) {
      socket.send(json);
    }
  }
}

// Development vs Production middleware setup
async function startApp() {
  const isProduction = process.env.NODE_ENV === 'production';
  const PORT = Number(process.env.PORT) || 3000;

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, host: '0.0.0.0' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[THE LINE OF DRIFT] Engine server running on http://0.0.0.0:${PORT} (Node.js runtime)`);
  });
}

startApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
