import { randomBytes, randomInt } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { constants, createGzip, gzipSync } from 'node:zlib';
import { createRace, DT, stepRace } from './public/race.js';
import { coats, fillRoster } from './public/roster.js';

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.webp': 'image/webp',
};
const files = new Map();

function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

async function serveFile(req, res, path) {
  if (path === '/') path = '/index.html';
  const type = mimeTypes[extname(path)];
  if (!type || !/^\/(?:[\w-]+\/)*[\w.-]+$/.test(path)) fail(404, 'File not found.');
  const url = new URL('./public' + path, import.meta.url);
  const { size, mtimeMs } = await stat(url);
  const etag = `W/"${size}-${mtimeMs}"`;
  res.setHeader('ETag', etag);
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Vary', 'Accept-Encoding');
  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304).end();
    return;
  }

  let file = files.get(path);
  if (file?.etag !== etag) {
    const bytes = await readFile(url);
    const gzip = size > 1024 && /^(text\/|image\/svg)/.test(type) ? gzipSync(bytes) : null;
    file = { etag, bytes, gzip };
    files.set(path, file);
  }
  const compressed = file.gzip && req.headers['accept-encoding']?.includes('gzip');
  const bytes = compressed ? file.gzip : file.bytes;
  if (compressed) res.setHeader('Content-Encoding', 'gzip');
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': bytes.length });
  res.end(req.method === 'HEAD' ? undefined : bytes);
}

function respond(res, status, object) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(object));
}

async function readBody(req) {
  let text = '';
  req.setEncoding('utf8');
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 1024) fail(413, 'Request too large.');
  }
  let body;
  try { body = JSON.parse(text); } catch { fail(400, 'Invalid JSON.'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'Expected an object.');
  return body;
}

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const round = n => Math.round(n * 1000) / 1000;
const tapKeys = 16 | 64; // Jump and use item.

function matchSettings(settings = {}) {
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) fail(400, 'Invalid match settings.');
  const { count = 4, difficulty = 'easy', mode = 'race' } = settings;
  if (!Number.isInteger(count) || count < 4 || count > 16) fail(400, 'Choose 4 to 16 horses.');
  if (!['easy', 'medium', 'hard'].includes(difficulty)) fail(400, 'Invalid difficulty.');
  if (mode !== 'race') fail(400, 'Invalid game mode.');
  return { count, difficulty, mode };
}

// Publish only render state. Simulation internals and session tokens stay private.
function snapshot(room, now) {
  const { code, host, phase, race } = room;
  const state = {
    code, host, phase, settings: room.settings,
    players: room.racers ?? room.members.map(m => m.player),
    remaining: phase === 'countdown' ? round(Math.max(0, (room.start - now) / 1000)) : 0,
    race: race && {
      time: round(race.time), deadline: round(race.deadline), done: race.done,
      horses: race.horses.map(h => ({
        x: round(h.x), v: round(h.v), lift: h.lift.map(round), pitch: round(h.pitch),
        bounce: round(h.bounce), fall: round(h.fall), finish: h.finish == null ? null : round(h.finish),
        jump: round(h.jump), balance: round(h.balance), rhythm: round(h.rhythm), beat: round(h.beat),
        braking: h.braking, slide: round(h.slide), yieldTime: round(h.yieldTime), item: h.item, effect: h.effect,
        effectTime: round(h.effectTime), next: h.next,
      })),
    },
  };
  return 'data: ' + JSON.stringify(state) + '\n\n';
}

export function createGameServer({ now = () => performance.now() } = {}) {
  const rooms = new Map();
  const sessions = new Map();

  function publish(room) {
    const frame = snapshot(room, now());
    for (const { stream } of room.members) {
      // Skip intermediate frames on slow links instead of queuing seconds of stale positions.
      if (stream && (!stream.writableNeedDrain || room.phase !== 'racing')) stream.write(frame);
    }
  }

  function reset(room) {
    clearInterval(room.timer);
    room.phase = 'lobby';
    room.race = null;
    room.racers = null;
    room.members = room.members.filter(m => !m.player.left);
    for (const { player } of room.members) player.ready = player.id === room.host;
  }

  function releaseControls(member) {
    const { room } = member;
    if (!room.race) return;
    const lane = room.members.indexOf(member);
    room.masks[lane] = room.taps[lane] = 0;
  }

  function leave(member) {
    const { room, player, token, stream } = member;
    sessions.delete(token);
    clearTimeout(member.expiry);
    member.stream = null;
    stream?.end();
    player.left = true;
    if (room.race) room.race.horses[room.members.indexOf(member)].left = true;
    releaseControls(member);
    const successor = room.members.find(m => !m.player.left);
    if (!successor) {
      clearInterval(room.timer);
      rooms.delete(room.code);
      return;
    }
    if (room.host === player.id) {
      room.host = successor.player.id;
      successor.player.ready = true;
    }
    // Keep racing lanes stable until a rematch, even when a rider leaves.
    if (room.phase === 'countdown') reset(room);
    else if (room.phase === 'lobby') room.members = room.members.filter(m => !m.player.left);
    publish(room);
  }

  function admit({ name, color, code, autoName, settings }, create) {
    if (typeof name !== 'string' || !name.trim()) fail(400, 'Enter a name.');
    let room;
    if (create) {
      do {
        code = Array.from({ length: 5 }, () => alphabet[randomInt(alphabet.length)]).join('');
      } while (rooms.has(code));
      room = { code, phase: 'lobby', members: [], race: null, settings: matchSettings(settings) };
      rooms.set(code, room);
    } else {
      room = rooms.get(String(code).trim().toUpperCase());
      if (!room) fail(404, 'Lobby not found. Check the code.');
      if (room.phase !== 'lobby') fail(409, 'This race has already started.');
      if (room.members.length >= room.settings.count) fail(409, 'This lobby is full.');
    }
    const available = [...coats.keys()].filter(c => room.members.every(m => m.player.color !== c));
    const id = randomBytes(6).toString('hex');
    const token = randomBytes(16).toString('hex');
    const player = {
      id, name: Array.from(name.trim()).slice(0, 16).join(''),
      color: available.includes(color) ? color : available[0], ready: create,
    };
    if (autoName === true) {
      player.autoName = true;
      player.name = coats[player.color].name;
    }
    const member = { room, player, token, seq: -1 };
    if (create) room.host = id;
    room.members.push(member);
    sessions.set(token, member);
    member.expiry = setTimeout(() => leave(member), 10000).unref();
    publish(room);
    return { id, code: room.code, token };
  }

  function session(token) {
    return sessions.get(token) ?? fail(401, 'Session expired. Join the lobby again.');
  }

  function subscribe(member, req, res) {
    clearTimeout(member.expiry);
    member.stream?.end();
    // A full 16-horse grid repeats many fields. Keep a small compression
    // dictionary across frames and flush every event for immediate playback.
    let stream = res;
    if (req.headers['accept-encoding']?.includes('gzip')) {
      stream = createGzip({ level: 1, windowBits: 13, memLevel: 5, flush: constants.Z_SYNC_FLUSH });
      stream.on('error', () => res.destroy());
      stream.pipe(res);
      res.setHeader('Content-Encoding', 'gzip');
    }
    member.stream = stream;
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-store, no-transform',
      'X-Accel-Buffering': 'no',
    });
    stream.write('retry: 1000\n' + snapshot(member.room, now()));
    res.on('close', () => {
      if (stream !== res) stream.destroy();
      if (member.stream !== stream) return;
      member.stream = null;
      releaseControls(member);
      member.expiry = setTimeout(() => leave(member), 10000).unref();
    });
  }

  function start(room) {
    if (room.phase !== 'lobby') fail(409, 'Race already started.');
    if (room.members.length < 2) fail(409, 'Invite at least one other player.');
    if (room.members.some(m => !m.player.ready)) fail(409, 'Waiting for players to ready up.');
    // Only human members own sessions or host privileges. Bots occupy
    // trailing lanes for this race and disappear on return to the lobby.
    room.racers = fillRoster(room.members.map(m => m.player), room.settings.count);
    room.race = createRace(room.racers, Math.random, room.settings.difficulty);
    room.masks = new Uint8Array(room.racers.length);
    room.taps = new Uint8Array(room.racers.length);
    room.phase = 'countdown';
    room.start = now() + 3000;
    let nextFrame = now() + 100;
    // Run the same fixed-step simulation as solo mode, sending at most 20 snapshots/s.
    room.timer = setInterval(() => {
      const time = now();
      const elapsed = (time - room.start) / 1000;
      if (elapsed >= 0) {
        room.phase = 'racing';
        for (let i = 0; i < 60 && room.race.time + DT <= elapsed; i++) {
          stepRace(room.race, DT, room.masks, room.taps);
          room.taps.fill(0);
          if (room.race.done) {
            clearInterval(room.timer);
            room.phase = 'results';
            break;
          }
        }
      }
      if (time >= nextFrame || room.race.done) {
        nextFrame = Math.max(time, nextFrame + (elapsed < 0 ? 100 : 50));
        publish(room);
      }
    }, DT * 1000).unref();
  }

  function action(path, body) {
    if (path === '/api/create' || path === '/api/join') return admit(body, path === '/api/create');
    const member = session(body.token);
    const { room, player } = member;
    switch (path) {
      case '/api/leave':
        leave(member);
        return {};
      case '/api/input': {
        const { mask, seq, taps = 0 } = body;
        if (!Number.isInteger(mask) || mask < 0 || mask > 127) fail(400, 'Invalid control mask.');
        if (!Number.isInteger(taps) || (taps & tapKeys) !== taps) fail(400, 'Invalid taps.');
        if (seq !== undefined && !Number.isSafeInteger(seq)) fail(400, 'Invalid sequence.');
        if (!room.race || room.race.done) return {};
        if (seq !== undefined) {
          if (seq <= member.seq) return {};
          member.seq = seq;
        }
        const lane = room.members.indexOf(member);
        // Retain keydown edges even when keyup arrives before the next simulation tick.
        room.taps[lane] |= taps | (mask & ~room.masks[lane] & tapKeys);
        room.masks[lane] = mask;
        return {};
      }
      case '/api/ready':
        if (room.phase !== 'lobby') fail(409, 'Race already started.');
        if (typeof body.ready !== 'boolean') fail(400, 'Invalid ready state.');
        player.ready = room.host === player.id || body.ready;
        break;
      case '/api/start':
      case '/api/rematch':
        if (room.host !== player.id) fail(403, 'Only the host can do that.');
        if (path === '/api/start') start(room);
        else {
          if (room.phase !== 'results') fail(409, 'Finish this race first.');
          reset(room);
        }
        break;
      default: fail(404, 'Unknown action.');
    }
    publish(room);
    return {};
  }

  const server = createServer(async (req, res) => {
    try {
      const { pathname, searchParams } = new URL(req.url, 'http://localhost');
      if (!pathname.startsWith('/api/')) {
        if (!['GET', 'HEAD'].includes(req.method)) fail(405, 'Method not allowed.');
        await serveFile(req, res, pathname);
      } else if (req.headers['sec-fetch-site'] === 'cross-site') {
        fail(403, 'Cross-site request denied.');
      } else if (req.method === 'GET' && pathname === '/api/events') {
        subscribe(session(searchParams.get('token')), req, res);
      } else if (req.method === 'POST') {
        respond(res, 200, action(pathname, await readBody(req)));
      } else {
        fail(405, 'Method not allowed.');
      }
    } catch (err) {
      if (res.headersSent || res.destroyed) return;
      const missing = ['ENOENT', 'ENOTDIR', 'EISDIR'].includes(err.code);
      if (missing) respond(res, 404, { error: 'File not found.' });
      else if (err.status) respond(res, err.status, { error: err.message });
      else {
        console.error(err);
        respond(res, 500, { error: 'Server error.' });
      }
    }
  });

  const heartbeat = setInterval(() => {
    for (const { stream } of sessions.values()) {
      if (stream && !stream.writableNeedDrain) stream.write(': ping\n\n');
    }
  }, 15000).unref();
  server.on('close', () => {
    clearInterval(heartbeat);
    for (const member of sessions.values()) clearTimeout(member.expiry);
    for (const room of rooms.values()) clearInterval(room.timer);
  });
  return server;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const port = Number(process.env.PORT || 3000);
  createGameServer().listen(port, () => {
    console.log(`horse-around on http://localhost:${port}`);
    for (const net of Object.values(networkInterfaces()).flat()) {
      if (net.family === 'IPv4' && !net.internal) {
        console.log(`Network play on http://${net.address}:${port}`);
      }
    }
  });
}
