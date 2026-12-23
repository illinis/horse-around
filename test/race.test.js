import test from 'node:test';
import assert from 'node:assert/strict';
import { createRace, DT, LENGTH, stepRace } from '../public/race.js';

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
