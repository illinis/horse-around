import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { createGameServer } from '../server.js';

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
  async function watch({ token }) {
    const res = await fetch(url + '/api/events?token=' + token, { signal: AbortSignal.timeout(8000) });
    assert.equal(res.status, 200);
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

test('four seats, unique colors, guest permissions, host migration and room cleanup', async t => {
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
  assert.deepEqual(state.players.map(p => p.color), [1, 0, 2, 3]);
  assert.deepEqual(state.players.map(p => p.name), ['Host', 'Guest', 'Butter', 'Four']);
  assert.ok(!JSON.stringify(state).includes('token'));
  await post('join', { name: 'Extra', code: host.code }, 409);
  const updates = await watch(guest);
  await post('leave', host);
  const moved = await updates(s => s.host === guest.id);
  assert.equal(moved.players.length, 3);
  assert.equal(moved.players[0].ready, true);
  assert.equal((await fetch(url + '/api/events?token=' + host.token)).status, 401);
  for (const player of [guest, third, fourth]) await post('leave', player);
  await post('join', { name: 'Late', code: host.code }, 404);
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
  assert.deepEqual(countdown, await other(s => s.phase === 'countdown'));
  await post('join', { code: host.code, name: 'Late' }, 409);
  await post('input', { ...guest, mask: 16 }, 400);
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
  assert.ok(Math.abs(current.deadline - current.horses[1].finish - 12) < 0.001);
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
  assert.equal(state.race.horses.length, 2);
});
