import test from 'node:test';
import assert from 'node:assert/strict';
import { courseFor, createRace, DT, LENGTH, stepRace } from '../public/race.js';

function advance(race, frames, ...masks) {
  for (let i = 0; i < frames; i++) stepRace(race, DT, masks);
}

test('each key lifts just its own hoof and pushes on landing', () => {
  for (let leg = 0; leg < 4; leg++) {
    const race = createRace([{}]);
    const [h] = race.horses;
    advance(race, 24, 1 << leg);
    assert.equal(h.x, 0);
    assert.deepEqual(h.lift, [0, 1, 2, 3].map(i => Number(i === leg)));
    advance(race, 6, 0);
    assert.deepEqual(h.lift, [0, 0, 0, 0]);
    assert.ok(h.x > 0);
  }
});

test('coordinated diagonals outrun individual steps and repeated stomping', () => {
  const race = createRace([{}, {}, {}, {}]);
  const [runner, walker, stomper, sloth] = race.horses;
  for (let i = 0; i < 90 / DT && !race.done; i++) {
    const pair = Math.floor(i / 24) % 2 ? 9 : 6;
    const hoof = 1 << (Math.floor(i / 12) % 4);
    stepRace(race, DT, [pair, hoof, i % 24 < 18 ? 9 : 0, 0]);
  }
  assert.equal(runner.x, LENGTH);
  assert.ok(runner.finish > 24 && runner.finish < 29);
  assert.ok(walker.x > 60 && walker.x < LENGTH);
  assert.ok(stomper.x > 0 && stomper.x < walker.x);
  assert.equal(sloth.x, 0);
  assert.equal(sloth.finish, null);
  assert.equal(race.time, runner.finish + 12);
  assert.equal(race.done, true);
  const end = structuredClone(race);
  advance(race, 10, 15, 15, 15, 15);
  assert.deepEqual(race, end);
});

test('slightly staggered diagonal key releases still work as one stride', () => {
  const race = createRace([{}, {}]);
  const [together, staggered] = race.horses;
  advance(race, 24, 9, 9);
  advance(race, 3, 0, 1);
  advance(race, 6, 0, 0);
  assert.equal(together.v, staggered.v);
  assert.ok(together.v > 1.5);
});

test('losing all support makes the horse faceplant, recover and run again', () => {
  const race = createRace([{}]);
  const [h] = race.horses;
  advance(race, 36, 15);
  assert.equal(h.fall, 1);
  assert.ok(h.pitch > 0.45);
  assert.equal(h.x, 0);
  advance(race, 60, 0);
  assert.equal(h.fall, 0);
  advance(race, 24, 6);
  advance(race, 24, 9);
  assert.ok(h.x > 0);
});

test('a bot and a player using the same gait cross together', () => {
  const race = createRace([{ bot: true }, {}], () => 0.5);
  const [bot, human] = race.horses;
  for (let i = 0; i < 90 / DT && !race.done; i++) {
    // A constant random value gives an 11-frame reaction and 32-frame stride.
    const mask = i < 10 ? 0 : Math.floor((i - 10) / 32) % 2 ? 6 : 9;
    stepRace(race, DT, [0, mask]);
  }
  assert.ok(bot.finish > 30 && bot.finish < 45);
  assert.equal(bot.finish, human.finish);
  assert.ok(race.time - bot.finish < DT);
  assert.equal(race.done, true);
});

test('a stalled race ends after 90 seconds', () => {
  const race = createRace([{}, {}]);
  advance(race, 90 / DT, 0, 0);
  assert.equal(race.time, 90);
  assert.equal(race.done, true);
  assert.ok(race.horses.every(h => h.finish === null));
});

test('matching the accelerating beat builds speed, rushing or dragging pitches the horse over', () => {
  const race = createRace([{}, {}, {}], undefined, 'medium');
  const [steady, fast, slow] = race.horses;
  let mask = 9, forward = 0, backward = 0, rushFall = false, dragFall = false;
  for (let i = 0; i < 270; i++) {
    if (steady.rhythm >= 0.9) mask ^= 15;
    stepRace(race, DT, [mask, Math.floor(i / 15) % 2 ? 9 : 6, Math.floor(i / 54) % 2 ? 9 : 6]);
    forward = Math.max(fast.balance, forward);
    backward = Math.min(slow.balance, backward);
    rushFall ||= fast.fall > 0;
    dragFall ||= slow.fall > 0;
    assert.equal(steady.fall, 0);
  }
  assert.ok(steady.beat < 0.37 && steady.x > 9);
  assert.ok(forward > 0.5 && rushFall && fast.x < 3);
  assert.ok(backward < -0.5 && dragFall && slow.x < 3);
});

function approach(difficulty, type) {
  const race = createRace([{}, {}], () => 0.5, difficulty);
  const next = courseFor(difficulty).findIndex(o => o.type === type);
  for (const h of race.horses) {
    h.next = next;
    h.x = race.course[next].x - 2;
    h.v = 5;
  }
  return race;
}

test('an edge-triggered jump clears a hurdle, even if tapped between server frames', () => {
  const race = approach('medium', 'hurdle');
  const [jumper, runner] = race.horses;
  stepRace(race, DT, [0, 0], [16, 0]);
  advance(race, 42, 16, 0);
  assert.ok(jumper.jump > 0 && jumper.next === 1 && jumper.fall === 0);
  assert.ok(runner.fall > 0);
  advance(race, 60, 16, 0);
  assert.equal(jumper.jump, 0);
  assert.equal(courseFor('easy').length, 0);
});

test('braking for a crossing runner clears only the yielding lane', () => {
  const race = approach('hard', 'runner');
  const [safe, unsafe] = race.horses;
  const runner = safe.next;
  advance(race, 10, 32, 0);
  assert.equal(safe.next, runner);
  advance(race, 14, 32, 0);
  assert.ok(safe.braking && safe.v < 1);
  assert.equal(safe.next, runner + 1);
  assert.equal(unsafe.next, runner);
  advance(race, 18, 0, 0);
  assert.equal(safe.fall, 0);
  assert.ok(unsafe.fall > 0);
});

test('tapping the brake near oil starts a controlled slide through the slick', () => {
  const race = approach('hard', 'oil');
  const [safe, unsafe] = race.horses;
  const oil = race.course[safe.next];
  stepRace(race, DT, [32, 0]);
  advance(race, 41, 0, 0);
  assert.ok(safe.slide > 0 && safe.x > oil.x);
  assert.equal(safe.fall, 0);
  assert.ok(unsafe.fall > 0);
  advance(race, 30, 0, 0);
  assert.equal(safe.slide, 0);
});

test('boxes give one-use items, exclude departed rivals and expire their effects', () => {
  const race = createRace([{}, {}, {}, {}], () => 0.5, 'hard');
  const [user, ahead, behind, gone] = race.horses;
  user.x = 7.99;
  user.v = 3;
  ahead.x = 11;
  ahead.v = 3;
  ahead.next = 1;
  behind.x = 7.8;
  gone.x = 8.1;
  gone.left = true;
  stepRace(race, DT, [0]);
  assert.equal(user.item, 'pie');
  stepRace(race, DT, [64]);
  assert.equal(user.item, null);
  assert.equal(ahead.effect, 'splat');
  assert.ok(ahead.v < 2);
  assert.equal(gone.effect, null);
  user.item = 'bell';
  stepRace(race, DT, [64]);
  assert.equal(user.item, 'bell');
  stepRace(race, DT, [0]);
  stepRace(race, DT, [0], [64]);
  assert.equal(behind.effect, 'dizzy');
  assert.ok(Math.abs(behind.balance) > 0);
  behind.item = 'carrot';
  stepRace(race, DT, [0, 0, 64]);
  assert.equal(behind.effect, 'boost');
  assert.ok(behind.v > 5);
  advance(race, 110, 0);
  assert.ok(race.horses.every(h => !h.effect && h.effectTime === 0));
});

test('a full 16-horse hard race supports every action and a finish', () => {
  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const race = createRace(Array.from({ length: 16 }, () => ({ bot: true })), random, 'hard');
  const observed = new Set();
  for (let i = 0; i < 90 / DT && !race.done; i++) {
    stepRace(race, DT, []);
    for (const h of race.horses) {
      if (h.jump) observed.add('jump');
      if (h.braking) observed.add('brake');
      if (h.slide) observed.add('slide');
      if (h.effect) observed.add(h.effect);
    }
  }
  assert.deepEqual(observed, new Set(['jump', 'brake', 'slide', 'boost', 'dizzy', 'splat']));
  assert.ok(race.done && race.time < 65);
  assert.ok(race.horses.filter(h => h.finish !== null).length >= 8);
  assert.ok(race.horses.every(h => h.x > 0 && h.x <= LENGTH));
});

test('a player can complete hard mode using the visible beat and obstacle windows', () => {
  const race = createRace([{}, {}, {}, {}], () => 0.5, 'hard');
  const [h] = race.horses;
  let legs = 9;
  for (let i = 0; i < 90 / DT && !race.done; i++) {
    if (h.rhythm >= 0.9) legs ^= 15;
    const next = race.course[h.next];
    let mask = legs | (h.item ? 64 : 0);
    if (next && next.x - h.x <= 2.5) {
      if (next.type === 'hurdle') mask |= 16;
      if (next.type === 'runner' || next.type === 'oil') mask |= 32;
    }
    stepRace(race, DT, [mask]);
    assert.equal(h.fall, 0);
  }
  assert.equal(h.next, race.course.length);
  assert.equal(h.x, LENGTH);
  assert.ok(h.finish > 20 && h.finish < 35);
  assert.equal(race.time, h.finish + 18);
});
