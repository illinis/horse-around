import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { createGameServer } from '../server.js';
import { displayName } from '../public/roster.js';

async function fixture(t) {
  // Drive race time explicitly. All messages still cross a real HTTP connection.
  let time = 0;
  const server = createGameServer({ now: () => time }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const url = 'http://127.0.0.1:' + server.address().port;
  async function post(action, data, status = 200) {
    const res = await fetch(url + '/api/' + action, {
      method: 'POST', body: JSON.stringify(data), headers: { 'Content-Type': 'application/json' },
    });
    const result = await res.json();
    assert.equal(res.status, status, JSON.stringify(result));
    if (status !== 200) assert.ok(result.error);
    return result;
  }
  async function watch({ token }, encoding = 'gzip') {
    const res = await fetch(url + '/api/events?token=' + token, {
      signal: AbortSignal.timeout(12000), headers: { 'Accept-Encoding': encoding },
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-encoding'), encoding === 'gzip' ? 'gzip' : null);
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    return async function next(match = () => true) {
      while (true) {
        while (!buffer.includes('\n\n')) {
          const { value, done } = await reader.read();
          assert.ok(!done, 'Stream closed before expected update');
          buffer += value;
        }
        const split = buffer.indexOf('\n\n');
        const lines = buffer.slice(0, split).split('\n');
        buffer = buffer.slice(split + 2);
        const data = lines.find(line => line.startsWith('data: '));
        if (!data) continue;
        const state = JSON.parse(data.slice(6));
        if (match(state)) return state;
      }
    };
  }
  return { url, post, watch, advance(ms) { time += ms; } };
}

test('assets are compressed, revalidated and confined to public/', async t => {
  const { url } = await fixture(t);
  const res = await fetch(url + '/race.js');
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-encoding'), 'gzip');
  assert.match(await res.text(), /stepRace/);
  const again = await fetch(url + '/race.js', { headers: { 'If-None-Match': res.headers.get('etag') } });
  assert.equal(again.status, 304);
  assert.equal((await fetch(url + '/server.js')).status, 404);
  assert.equal((await fetch(url + '/%2e%2e%2fserver.js')).status, 404);
});

test('typed names include the horse, while bots and unnamed players use only the horse', () => {
  assert.equal(displayName({ color: 0, name: 'Alex' }), 'Alex (Biscuit)');
  assert.equal(displayName({ color: 0, name: 'Biscuit', autoName: false }), 'Biscuit (Biscuit)');
  assert.equal(displayName({ color: 1, name: 'Biscuit', autoName: true }), 'Noodle');
  assert.equal(displayName({ color: 2, name: 'Butter', bot: true }), 'Butter');
  assert.equal(displayName({ color: 3, name: '  ' }), 'Pickle');
  assert.equal(displayName({ color: 15 }), 'Pepper');
});

test('duplicate coat choices use the assigned horse while preserving typed names', async t => {
  const { post, watch } = await fixture(t);
  const host = await post('create', { name: 'Biscuit', color: 0, autoName: false });
  const next = await watch(host);
  const guest = await post('join', { code: host.code, color: 0, name: 'Alex' });
  const other = await post('join', { code: host.code, color: 0, name: 'Biscuit', autoName: true });
  const { players } = await next(s => s.players.length === 3);
  assert.deepEqual(players.map(p => p.name), ['Biscuit', 'Alex', 'Butter']);
  assert.equal(players[2].autoName, true);
  assert.deepEqual(players.map(displayName), ['Biscuit (Biscuit)', 'Alex (Noodle)', 'Butter']);
  await post('ready', { ...guest, ready: true });
  await post('ready', { ...other, ready: true });
  await post('start', host);
  const countdown = await next(s => s.phase === 'countdown');
  assert.deepEqual(countdown.players.map(displayName), ['Biscuit (Biscuit)', 'Alex (Noodle)', 'Butter', 'Pickle']);
});

test('default settings, unique colors, guest permissions, host migration and room cleanup', async t => {
  const { url, post, watch } = await fixture(t);
  await post('create', { name: '  ' }, 400);
  const host = await post('create', { name: 'Host', color: 1 });
  const next = await watch(host);
  assert.equal((await next()).host, host.id);
  await post('start', host, 409);
  const guest = await post('join', { name: 'Guest', code: host.code.toLowerCase(), color: 1 });
  await post('start', guest, 403);
  await post('start', host, 409);
  const third = await post('join', { name: 'Biscuit', autoName: true, code: host.code, color: 0 });
  const fourth = await post('join', { name: 'Four', code: host.code, color: 3 });
  const state = await next(s => s.players.length === 4);
  assert.deepEqual(state.settings, { count: 4, difficulty: 'easy', mode: 'race' });
  assert.deepEqual(state.players.map(p => p.color), [1, 0, 2, 3]);
  assert.deepEqual(state.players.map(p => p.name), ['Host', 'Guest', 'Butter', 'Four']);
  assert.ok(!JSON.stringify(state).includes('token'));
  await post('join', { name: 'Extra', code: host.code }, 409);
  const updates = await watch(guest, 'identity');
  await post('leave', host);
  const moved = await updates(s => s.host === guest.id);
  assert.equal(moved.players.length, 3);
  assert.equal(moved.players[0].ready, true);
  assert.equal((await fetch(url + '/api/events?token=' + host.token)).status, 401);
  for (const player of [guest, third, fourth]) await post('leave', player);
  await post('join', { name: 'Late', code: host.code }, 404);
});

test('the host sets the field size and all sixteen seats can be human', async t => {
  const { post, watch } = await fixture(t);
  for (const settings of [null, [], { count: 3 }, { count: 17 }, { count: 5.5 },
    { count: '4' }, { difficulty: 'expert' }, { mode: 'unknown' }]) {
    await post('create', { name: 'Host', settings }, 400);
  }
  const settings = { count: 16, difficulty: 'medium', mode: 'race' };
  const host = await post('create', { name: 'Host', settings });
  const next = await watch(host);
  const guests = [];
  for (let i = 1; i < 16; i++) {
    const guest = await post('join', {
      code: host.code, name: 'Biscuit', color: 0, autoName: true, settings: { count: 4 },
    });
    guests.push(await watch(guest));
    await post('ready', { ...guest, ready: true });
  }
  await post('join', { name: 'Extra', code: host.code }, 409);
  await post('start', host);
  const state = await next(s => s.phase === 'countdown');
  for (const updates of guests) assert.deepEqual(await updates(s => s.phase === 'countdown'), state);
  assert.deepEqual(state.settings, settings);
  assert.equal(state.players.length, 16);
  assert.equal(state.race.horses.length, 16);
  assert.equal(state.players.some(p => p.bot), false);
  assert.equal(new Set(state.players.map(p => p.color)).size, 16);
  assert.equal(new Set(state.players.map(p => p.name)).size, 16);
});

test('hard mode fills empty seats with bots and preserves taps between simulation ticks', async t => {
  const { post, watch, advance } = await fixture(t);
  const settings = { count: 16, difficulty: 'hard', mode: 'race' };
  const host = await post('create', { name: 'Host', color: 3, settings });
  const guest = await post('join', { name: 'Guest', code: host.code, color: 1 });
  const next = await watch(host);
  const lobby = await next();
  assert.deepEqual(lobby.settings, settings);
  assert.equal(lobby.players.length, 2);
  await post('ready', { ...guest, ready: true });
  await post('start', host);
  const countdown = await next(s => s.phase === 'countdown');
  assert.equal(countdown.players.length, 16);
  assert.equal(countdown.players.filter(p => p.bot).length, 14);
  assert.equal(new Set(countdown.players.map(p => p.color)).size, 16);
  advance(3100);
  await next(s => s.phase === 'racing');
  await post('input', { ...host, mask: 16 });
  await post('input', { ...host, mask: 0 });
  await post('input', { ...guest, mask: 32, taps: 64 });
  advance(200);
  const state = await next(s => s.race.time > 0.25);
  assert.deepEqual(state.settings, settings);
  assert.equal(state.race.horses.length, 16);
  const [one, two] = state.race.horses;
  assert.ok(one.jump > 0);
  assert.equal(two.braking, true);
  for (const key of ['balance', 'rhythm', 'beat', 'slide', 'effectTime', 'next']) {
    assert.ok(Number.isFinite(one[key]), key);
  }
  assert.equal(one.item, null);
  assert.equal(one.effect, null);
  await post('input', { ...host, mask: 127 });
  await post('input', { ...host, mask: 0, taps: 32 }, 400);
  await post('leave', host);
  await post('leave', guest);
  await post('join', { code: host.code, name: 'Late' }, 404);
});

test('a coalesced use-item press consumes the pickup and broadcasts its effect', async t => {
  const { post, watch, advance } = await fixture(t);
  const host = await post('create', { name: 'Host', settings: { difficulty: 'hard' } });
  const next = await watch(host);
  // Other riders stay still, so only the host can collect a power-up.
  for (let i = 1; i <= 3; i++) {
    const guest = await post('join', { code: host.code, name: 'Guest ' + i });
    await post('ready', { ...guest, ready: true });
  }
  await post('start', host);
  advance(3000);
  let state = await next(s => s.phase === 'racing');
  for (let i = 0; i < 20 && !state.race.horses[0].item; i++) {
    await post('input', { ...host, mask: i % 2 ? 6 : 9 });
    advance(state.race.horses[0].beat * 1000);
    state = await next(s => s.race.time > state.race.time);
  }
  assert.ok(state.race.horses[0].item);
  await post('input', { ...host, mask: 0, taps: 64 });
  advance(100);
  const { race } = await next(s => s.race.time > state.race.time);
  assert.equal(race.horses[0].item, null);
  assert.equal(race.horses.filter(h => h.effect && h.effectTime > 0).length, 1);
});

test('online race preserves lane order and applies only the latest mask for each rider', async t => {
  const { post, watch, advance } = await fixture(t);
  const host = await post('create', { name: 'Rex' });
  const guest = await post('join', { name: 'Hay', code: host.code });
  const next = await watch(host);
  const other = await watch(guest);
  await post('ready', { ...guest, ready: true });
  await post('start', host);
  const countdown = await next(s => s.phase === 'countdown');
  assert.equal(countdown.remaining, 3);
  assert.equal(countdown.players.filter(p => p.bot).length, 2);
  assert.deepEqual(countdown, await other(s => s.phase === 'countdown'));
  await post('join', { code: host.code, name: 'Late' }, 409);
  await post('input', { ...guest, mask: 128 }, 400);
  await post('input', { ...guest, mask: 9, seq: 2 });
  await post('input', { ...guest, mask: 0, seq: 1 });
  advance(3450);
  const racing = await next(s => s.phase === 'racing');
  assert.deepEqual(racing.race.horses[1].lift, [1, 0, 0, 1]);
  await post('input', { ...guest, mask: 0, seq: 3 });
  advance(350);
  const { race } = await next(s => s.race.time >= 0.75);
  assert.equal(race.horses[0].x, 0);
  assert.ok(race.horses[1].x > 0);
  await post('rematch', host, 409);
  const reconnected = await watch(guest);
  assert.equal((await reconnected()).race.horses[1].x, race.horses[1].x);
  let current = race;
  for (let i = 0; i < 100 && current.horses[1].finish === null; i++) {
    await post('input', { ...guest, mask: i % 2 ? 9 : 6, seq: 4 + i });
    advance(400);
    current = (await next(s => s.race.time > current.time + 0.3)).race;
  }
  assert.ok(current.horses[1].finish > 0);
  const winner = Math.min(...current.horses.map(h => h.finish ?? Infinity));
  assert.ok(Math.abs(current.deadline - winner - 12) < 0.001);
  advance(13000);
  const results = await next(s => s.phase === 'results');
  assert.equal(results.race.done, true);
  assert.equal(results.race.horses[0].finish, null);
  await post('rematch', guest, 403);
  await post('rematch', host);
  const lobby = await next(s => s.phase === 'lobby');
  assert.equal(lobby.race, null);
  assert.deepEqual(lobby.players.map(player => player.ready), [true, false]);
});

test('leaving during countdown cancels the start, leaving during play keeps other lanes stable', async t => {
  const { post, watch, advance } = await fixture(t);
  const host = await post('create', { name: 'Neigh' });
  const next = await watch(host);
  const guest = await post('join', { name: 'Hay', code: host.code });
  await post('ready', { ...guest, ready: true });
  await post('start', host);
  await post('leave', guest);
  await next(s => s.phase === 'countdown');
  assert.equal((await next()).phase, 'lobby');
  const replacement = await post('join', { name: 'Hay', code: host.code });
  await post('ready', { ...replacement, ready: true });
  await post('start', host);
  advance(3100);
  await next(s => s.phase === 'racing');
  await post('leave', replacement);
  const state = await next(s => s.players[1].left);
  assert.equal(state.phase, 'racing');
  assert.equal(state.race.horses.length, 4);
});
