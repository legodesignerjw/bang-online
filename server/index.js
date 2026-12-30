import { createServer } from 'http';
import { readFile, stat } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';
import { Game } from './game.js';
import { buildDeck } from './cards.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');
const PORT = process.env.PORT || 3000;
// Optional project-owner-provided card metadata. Read once, never fetch external assets.
const deckDefinitions = process.env.DECK_FILE ? JSON.parse(await readFile(process.env.DECK_FILE,'utf8')) : undefined;
if (deckDefinitions) buildDeck(deckDefinitions); // fail early for malformed configuration

// ----- static HTTP -----
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg':  'image/svg+xml',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.ico':  'image/x-icon',
};

const http = createServer(async (req, res) => {
  try {
    let urlPath = (req.url || '/').split('?')[0];
    if (urlPath === '/') urlPath = '/index.html';
    const filePath = path.join(PUBLIC_DIR, decodeURIComponent(urlPath));
    if (!filePath.startsWith(PUBLIC_DIR)) { res.statusCode = 403; return res.end('Forbidden'); }
    const data = await readFile(filePath);
    res.setHeader('Content-Type', MIME[path.extname(filePath)] || 'application/octet-stream');
    res.setHeader('Cache-Control','no-cache');
    res.end(data);
  } catch (e) {
    res.statusCode = 404;
    res.end('Not found');
  }
});

// ----- rooms -----
const rooms = new Map();  // code -> Room
const clients = new Map(); // ws -> { id, name, code }

function genCode() {
  const alph = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s;
  do { s = ''; for (let i = 0; i < 4; i++) s += alph[Math.floor(Math.random() * alph.length)]; }
  while (rooms.has(s));
  return s;
}

function makeRoom(hostId, hostName) {
  const code = genCode();
  const room = {
    code,
    hostId,
    phase: 'lobby',     // 'lobby' | 'playing' | 'ended'
    players: [{ id: hostId, name: hostName, ready: true, ws: null, isBot: false }],
    game: null,
    botTimer: null,
  };
  rooms.set(code, room);
  return room;
}

function roomPublic(room) {
  return {
    code: room.code,
    phase: room.phase,
    hostId: room.hostId,
    players: room.players.map(p => ({ id: p.id, name: p.name, isBot: !!p.isBot })),
  };
}

function tickBots(room) {
  if (!room || room.phase !== 'playing' || !room.game || room.game.ended) return;
  const actorId = room.game.currentActorId();
  if (!actorId) return;
  const actor = room.players.find(p => p.id === actorId);
  if (!actor || !actor.isBot) return;

  if (room.botTimer) clearTimeout(room.botTimer);
  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    if (room.phase !== 'playing' || room.game.ended) return;
    const nowActor = room.game.currentActorId();
    if (!nowActor) return;
    const nowP = room.players.find(p => p.id === nowActor);
    if (!nowP || !nowP.isBot) return;

    const action = room.game.botAction(nowActor);
    if (!action) return;
    try {
      room.game.action(nowActor, action);
    } catch (e) {
      console.log('[bot error]', e.message, action);
      // Recovery: try to force-end-turn if possible
      try {
        if (room.game.currentPlayer().id === nowActor && room.game.pending.length === 0) {
          room.game.action(nowActor, { type: 'end_turn' });
        } else if (room.game.pending.length > 0 && room.game.pending[0].responder === nowActor) {
          room.game.action(nowActor, { type: 'take_hit' });
        }
      } catch (e2) {}
    }
    if (room.game.ended) room.phase = 'ended';
    broadcast(room);
    tickBots(room); // chain if next actor is also a bot
  }, 650);
}

function broadcast(room) {
  for (const p of room.players) {
    if (!p.ws || p.ws.readyState !== p.ws.OPEN) continue;
    const payload = { t: 'state' };
    if (room.phase === 'lobby') {
      payload.room  = roomPublic(room);
      payload.game  = null;
    } else {
      payload.room  = roomPublic(room);
      payload.game  = room.game.stateFor(p.id);
    }
    p.ws.send(JSON.stringify(payload));
  }
}

function send(ws, obj) { if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(obj)); }
function err(ws, msg)  { send(ws, { t: 'error', msg }); }

// ----- WebSocket -----
const wss = new WebSocketServer({ server: http });

wss.on('connection', (ws) => {
  let clientId = null;

  ws.on('message', (raw) => {
    let m;
    try { m = JSON.parse(raw); } catch { return err(ws, '잘못된 JSON'); }
    try {
      handle(ws, m);
    } catch (e) {
      err(ws, e.message || String(e));
    }
  });

  ws.on('close', () => {
    const info = clients.get(ws);
    if (!info) return;
    const room = rooms.get(info.code);
    clients.delete(ws);
    if (!room) return;
    // mark player disconnected: remove from lobby, flag in-game
    if (room.phase === 'lobby') {
      room.players = room.players.filter(p => p.id !== info.id);
      if (room.players.length === 0) { rooms.delete(room.code); return; }
      if (room.hostId === info.id) room.hostId = room.players[0].id;
    } else {
      const pl = room.players.find(p => p.id === info.id);
      if (pl) {
        pl.ws = null;
        if (room.phase==='playing') {
          pl.isBot=true;
          const player=room.game.getPlayer(pl.id);
          if(player) {player.isBot=true; room.game.log.push(`${player.name} 연결 종료 — 봇이 진행을 이어받음`);}
        }
      }
      if (!room.players.some(p=>p.ws)) {
        if (room.botTimer) clearTimeout(room.botTimer);
        rooms.delete(room.code); return;
      }
    }
    broadcast(room);
    tickBots(room);
  });

  function handle(ws, m) {
    if (m.t === 'hello') {
      clientId = 'p' + Math.random().toString(36).slice(2, 10);
      send(ws, { t: 'hello_ack', id: clientId });
      return;
    }
    if (!clientId) return err(ws, 'hello 먼저');

    if (m.t === 'create_room') {
      const room = makeRoom(clientId, m.name || '익명');
      room.players[0].ws = ws;
      clients.set(ws, { id: clientId, name: m.name, code: room.code });
      send(ws, { t: 'joined', code: room.code });
      broadcast(room);
      return;
    }

    if (m.t === 'join_room') {
      const code = (m.code || '').toUpperCase();
      const room = rooms.get(code);
      if (!room) return err(ws, '방 없음');
      if (room.phase !== 'lobby') return err(ws, '이미 게임 시작됨');
      if (room.players.length >= 7) return err(ws, '방 꽉 참');
      if (room.players.some(p => p.id === clientId)) return err(ws, '이미 입장함');
      room.players.push({ id: clientId, name: m.name || '익명', ws });
      clients.set(ws, { id: clientId, name: m.name, code: room.code });
      send(ws, { t: 'joined', code: room.code });
      broadcast(room);
      return;
    }

    const info = clients.get(ws);
    if (!info) return err(ws, '방에 없음');
    const room = rooms.get(info.code);
    if (!room) return err(ws, '방 없음');

    if (m.t === 'leave_room') {
      ws.close();
      return;
    }

    if (m.t === 'add_bot') {
      if (room.hostId !== clientId) return err(ws, '호스트만 봇 추가 가능');
      if (room.phase !== 'lobby') return err(ws, '이미 시작됨');
      if (room.players.length >= 7) return err(ws, '방 꽉 참');
      const botCount = room.players.filter(p => p.isBot).length + 1;
      const botId = 'bot' + Math.random().toString(36).slice(2, 10);
      const names = ['🤖 봇-빌리','🤖 봇-행크','🤖 봇-와이엇','🤖 봇-닥홀','🤖 봇-제인','🤖 봇-론','🤖 봇-샘'];
      const name = names[botCount - 1] || `🤖 봇${botCount}`;
      room.players.push({ id: botId, name, ws: null, isBot: true });
      broadcast(room);
      return;
    }

    if (m.t === 'remove_bot') {
      if (room.hostId !== clientId) return err(ws, '호스트만 가능');
      if (room.phase !== 'lobby') return err(ws, '이미 시작됨');
      // remove the last bot
      for (let i = room.players.length - 1; i >= 0; i--) {
        if (room.players[i].isBot) { room.players.splice(i, 1); break; }
      }
      broadcast(room);
      return;
    }

    if (m.t === 'start_game') {
      if (room.hostId !== clientId) return err(ws, '호스트만 시작 가능');
      if (room.phase !== 'lobby') return err(ws, '이미 시작됨');
      if (room.players.length < 4 || room.players.length > 7) return err(ws, '4~7명 필요 (봇 포함)');
      const gamePlayers = room.players.map(p => ({ id: p.id, name: p.name, isBot: !!p.isBot }));
      room.game = new Game(gamePlayers,deckDefinitions);
      room.phase = 'playing';
      broadcast(room);
      tickBots(room);
      return;
    }

    if (m.t === 'action') {
      if (room.phase !== 'playing') return err(ws, '게임 중 아님');
      if (m.revision !== room.game.revision) { err(ws,'게임 상태가 갱신되었습니다. 다시 선택하세요.'); broadcast(room); return; }
      try {
        room.game.action(clientId, m.action || {});
      } catch (e) {
        err(ws, e.message);
      }
      if (room.game.ended) room.phase = 'ended';
      broadcast(room);
      tickBots(room);
      return;
    }
  }
});

http.listen(PORT, () => {
  console.log(`\n  Bang! online ─ http://localhost:${PORT}\n`);
});
