// Fixed-step simulation shared by the local race and the multiplayer server.
export const DT = 1 / 60;
export const LENGTH = 100;

const DIAGONAL_A = 0b1001; // Q + P
const DIAGONAL_B = 0b0110; // W + O
const LEG_COUNT = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];
const RECOVERY = 1.05;
const JUMP_TIME = 1;
const ITEMS = ['carrot', 'pie', 'bell'];
const JUMP = 16, BRAKE = 32, USE = 64;
const clamp = n => Math.max(0, Math.min(n, 1));
const diagonal = mask => mask === DIAGONAL_A || mask === DIAGONAL_B;

const courses = {
  easy: [],
  medium: [16, 33, 50, 67, 84].map(x => ({ x, type: 'hurdle' })),
  hard: [
    { x: 8, type: 'box' }, { x: 16, type: 'hurdle' },
    { x: 26, type: 'runner' }, { x: 36, type: 'oil' },
    { x: 44, type: 'box' }, { x: 52, type: 'hurdle' },
    { x: 62, type: 'runner' }, { x: 72, type: 'oil' },
    { x: 80, type: 'box' }, { x: 89, type: 'hurdle' }
  ]
};

// Identical distances in each lane. Each rider has a separate obstacle cursor.
export function courseFor(difficulty) {
  return courses[difficulty] ?? courses.easy;
}

export function createRace(players, random = Math.random, difficulty = 'easy') {
  return {
    time: 0, done: false, deadline: 90, difficulty, course: courseFor(difficulty),
    horses: players.map(player => ({
      x: 0, v: 0, finish: null, pitch: 0, bounce: 0, fall: 0,
      lift: [0, 0, 0, 0], held: [0, 0, 0, 0], mask: 0,
      landing: 0, power: 0, delay: 0, last: 0, cadence: 0,
      imbalance: 0, overlap: 0, down: 0, angularV: 0, verticalV: 0,
      balance: 0, rhythm: 0, beat: difficulty === 'easy' ? 0.4 : 0.56, acceleration: 0,
      next: 0, actions: 0, jump: 0, air: 0, jumpWait: 0, braking: false, yieldTime: 0, slide: 0,
      item: null, effect: null, effectTime: 0,
      // A shuffled starting point in the rotation guarantees all three items.
      deck: difficulty === 'hard' ? Math.floor(random() * ITEMS.length) : 0,
      bot: player.bot ? {
        random, next: random() * 0.35, pace: 0.47 + random() * 0.1,
        pair: random() < 0.5 ? DIAGONAL_A : DIAGONAL_B, mask: 0,
        obstacle: -1, reactAt: 0, useIn: 0
      } : null
    }))
  };
}

// Bots have the exact same legs and constraints as a player. Sometimes they
// forget a hoof, or get excited and jump with all four.
function botKeys(h, dt, race) {
  const bot = h.bot;
  bot.next -= dt;
  if (bot.next <= 0) {
    const easy = race.difficulty === 'easy';
    bot.next = easy
      ? bot.pace + (bot.random() - 0.5) * 0.22
      : h.beat * (1.08 + (bot.pace - 0.52) * 1.2 + (bot.random() - 0.5) * 0.36);
    bot.pair ^= 15;
    const mistake = bot.random();
    bot.mask = mistake < (easy ? 0.022 : 0.014) ? 15 : mistake < 0.1 ? bot.pair & 3 : bot.pair;
  }
  let mask = bot.mask;
  const obstacle = race.course[h.next];
  if (obstacle) {
    // Pick a reaction distance once, so the bots occasionally miss their cue.
    if (bot.obstacle !== h.next) {
      bot.obstacle = h.next;
      bot.reactAt = bot.random() < 0.14 ? -1 : 1.4 + bot.random() * 1.45;
    }
    if (obstacle.x - h.x <= bot.reactAt) {
      if (obstacle.type === 'hurdle') mask |= JUMP;
      else if (obstacle.type !== 'box') mask |= BRAKE;
    }
  }
  if (h.item && (bot.useIn -= dt) <= 0) {
    mask |= USE;
    bot.useIn = 0.75;
  }
  return mask;
}

// Good steps build speed and shorten the next beat. Rushing spills the horse
// forward, dragging the beat tips it back. A clean switch steadies either drift.
function accelerate(h, amount) {
  h.acceleration = clamp(h.acceleration + amount);
  h.beat = 0.56 - 0.22 * h.acceleration;
}

function tempo(h, pair, repeated) {
  const error = h.last ? 1 - h.cadence / h.beat : 0;
  const miss = Math.max(clamp((Math.abs(error) - 0.14) / 0.28), pair && !repeated ? 0 : 0.75);
  h.balance = h.balance * (0.5 + 0.5 * miss) + Math.sign(error) * miss * 0.4;
  accelerate(h, 0.1 - 0.225 * miss);
  return (0.85 + 0.23 * h.acceleration) * (1 - 0.36 * miss);
}

function land(h, advanced) {
  const feet = h.landing;
  const count = LEG_COUNT[feet];
  const pair = diagonal(feet);
  const repeated = (h.last & feet) !== 0;
  // Strides need time both in the air and on the ground. Very fast taps
  // barely extend the legs, and pushing twice on the same side slips.
  const timing = !h.last ? 1 : clamp(h.cadence / (count === 1 ? 0.2 : advanced ? h.beat : 0.39));
  const strength = pair ? 1.94 : count === 1 ? 0.84 : count === 2 ? 1.1 : 0.25;
  let push = strength * timing * h.power / count * (repeated ? 0.36 : 1);
  if (advanced) push *= tempo(h, pair, repeated);
  if (h.effect === 'splat') push *= 0.55;
  if (h.effect === 'dizzy') push *= 0.72;
  const limit = advanced ? 2.9 + 2.8 * h.acceleration : 5.2;
  if (!h.braking && !h.air && !h.slide) h.v = Math.min(limit, h.v + push);
  h.verticalV += 0.35 + push;
  h.angularV += (LEG_COUNT[feet & 12] - LEG_COUNT[feet & 3]) * 0.9;
  if (repeated) h.imbalance += 0.5;
  if (count > 2) h.imbalance += 0.84;
  if (h.last && h.cadence < 0.135) h.imbalance += 0.24;
  if (pair && !repeated) h.imbalance *= 0.45;
  h.last = feet;
  h.cadence = 0;
  h.landing = h.power = 0;
}

function stumble(h, advanced) {
  h.down = RECOVERY;
  h.v *= 0.3;
  h.angularV = 3;
  h.held.fill(0);
  h.mask = h.landing = h.power = h.last = h.imbalance = h.overlap = 0;
  h.jump = h.air = h.jumpWait = h.slide = h.yieldTime = h.cadence = h.rhythm = 0;
  h.acceleration = h.balance = 0;
  if (advanced) h.beat = 0.56;
  if (h.bot) h.bot.next = 0;
}

function stride(h, dt, mask, advanced) {
  h.cadence += dt;
  for (let i = 0; i < 4; i++) {
    const bit = 1 << i;
    if (mask & bit) {
      h.held[i] += dt;
    } else if (h.mask & bit) {
      // Five frames of travel to the ground let imperfect chords land together.
      if (!h.landing) h.delay = 5 * DT;
      if (!(h.landing & bit)) {
        const hold = h.held[i];
        h.power += clamp(0.12 + hold * 2.6) * Math.max(0.35, clamp((1.1 - hold) / 0.45));
        h.landing |= bit;
      }
      h.held[i] = 0;
    }
  }
  h.mask = mask;
  if (h.landing && (h.delay -= dt) <= 1e-8) land(h, advanced);
  // The HUD marks when to release, accounting for hoof travel before impact.
  const elapsed = h.landing ? 5 * DT - h.delay : h.last ? h.cadence + 4 * DT : Math.max(...h.held);
  h.rhythm = clamp(elapsed / h.beat);
  if (advanced && !h.slide && !h.air) {
    if (h.braking) accelerate(h, -1.35 * dt);
    else if (h.cadence > h.beat + 0.25) accelerate(h, -0.6 * dt);
  }

  const raised = LEG_COUNT[mask];
  h.overlap = raised > 2 ? h.overlap + dt : 0;
  if (h.overlap > 0.08) h.imbalance += (raised === 4 ? 5.8 : 3.8) * dt;
  else if (raised === 2 && !diagonal(mask)) h.imbalance += 1.4 * dt;
  else h.imbalance = Math.max(0, h.imbalance - 0.65 * dt);
  if (h.imbalance >= 1 || Math.abs(h.balance) >= 1) stumble(h, advanced);
}

function useItem(h, horses) {
  if (h.item === 'carrot') {
    h.effect = 'boost';
    h.effectTime = 1.6;
  } else {
    let target, best = Infinity;
    for (const rival of horses) {
      if (rival === h || rival.left || rival.finish !== null || rival.effect || rival.down) continue;
      const gap = rival.x - h.x;
      // Pies prefer the next horse ahead. Bells affect the closest horse.
      const score = Math.abs(gap) + (h.item === 'pie' && gap < 0 ? LENGTH : 0);
      if (score < best) {
        best = score;
        target = rival;
      }
    }
    if (!target) return;
    target.effect = h.item === 'pie' ? 'splat' : 'dizzy';
    target.effectTime = 1.65;
    if (target.effect === 'splat') target.v *= 0.55;
    else {
      target.balance += target.balance < 0 ? -0.48 : 0.48;
      if (Math.abs(target.balance) >= 1) stumble(target, true);
    }
  }
  h.item = null;
}

function controls(h, race, dt, mask, taps) {
  const pressed = (mask & ~h.actions) | taps;
  h.actions = mask;
  const advanced = race.difficulty !== 'easy';
  h.braking = race.difficulty === 'hard' && !!(mask & BRAKE);
  if (h.down) return;
  if (h.item && (pressed & USE)) useItem(h, race.horses);
  const obstacle = race.course[h.next];
  const gap = obstacle ? obstacle.x - h.x : Infinity;
  h.jumpWait = Math.max(0, h.jumpWait - dt);
  if (advanced && (pressed & JUMP) && !h.jumpWait && !h.slide) {
    h.air = JUMP_TIME;
    h.jumpWait = JUMP_TIME + 0.35;
    // A short takeoff kick lets even a slow rider clear the marked window.
    if (gap <= 3.25 && obstacle.type === 'hurdle') h.v = Math.max(3.8, h.v);
  }
  if (h.braking && gap <= 4 && !h.air && !h.slide) {
    if (obstacle.type === 'runner') {
      h.yieldTime += dt;
      if (h.yieldTime >= 0.35) {
        h.next++;
        h.yieldTime = 0;
      }
    } else if (obstacle.type === 'oil') {
      h.slide = (gap + 2.4) / 5;
    }
  } else h.yieldTime = 0;
  stride(h, dt, mask & 15, advanced);
}

function move(h, dt) {
  if (h.effectTime > 0) {
    h.effectTime = Math.max(0, h.effectTime - dt);
    if (!h.effectTime) h.effect = null;
  }
  if (h.air > 0) {
    h.v *= 1 - 0.12 * dt;
    h.air = Math.max(0, h.air - dt);
    const t = h.air / JUMP_TIME;
    h.jump = 4 * t * (1 - t);
  } else if (h.slide > 0) {
    h.slide = Math.max(0, h.slide - dt);
    h.v = 5;
  } else if (h.braking) {
    h.v = Math.max(0, h.v - 12 * dt);
  } else if (h.effect === 'boost' && !h.down) {
    h.v = 6.3;
  } else {
    h.v = Math.max(0, h.v - (1.125 * h.v + 0.32) * dt);
  }
}

function cross(h, obstacle) {
  h.next++;
  if (obstacle.type === 'box') {
    if (!h.item) {
      h.item = ITEMS[h.deck];
      h.deck = (h.deck + 1) % ITEMS.length;
      if (h.bot) h.bot.useIn = 0.4 + h.bot.random() * 1.3;
    }
    return;
  }
  if (obstacle.type === 'hurdle' && h.jump >= 0.12) return;
  if (obstacle.type === 'oil' && h.slide > 0) return;
  // A safe stop advances the runner cursor before reaching the crossing.
  stumble(h, true);
}

function pose(h, dt) {
  h.down = Math.max(0, h.down - dt);
  h.fall = Math.min(1, (RECOVERY - h.down) / 0.22, h.down / 0.45);
  for (let i = 0; i < 4; i++) {
    const target = h.mask & (1 << i) ? 1 : i < 2 ? h.fall : 0;
    h.lift[i] += Math.max(-12 * dt, Math.min(7 * dt, target - h.lift[i]));
  }
  const [q, w, o, p] = h.lift;
  const wobble = h.effect === 'dizzy' ? 0.14 * Math.sin(14 * h.effectTime) : 0;
  const lean = (q + w - o - p) * 0.11 + (q - w) * 0.07 + 0.36 * h.fall + h.balance * 0.22 + wobble;
  // Damped body springs. Rear hooves kick the nose down, forehooves up.
  h.angularV += (170 * (lean - h.pitch) - 16 * h.angularV) * dt;
  h.pitch += h.angularV * dt;
  h.verticalV -= (150 * (h.bounce + 0.1 * h.fall) + 14 * h.verticalV) * dt;
  h.bounce += h.verticalV * dt;
}

export function stepRace(race, dt, masks, taps) {
  if (race.done) return;
  dt = Math.min(dt, race.deadline - race.time);
  // Apply items before moving any lane. A sub-frame jump or item tap can be
  // passed separately by the server when both key edges arrived in one tick.
  for (let i = 0; i < race.horses.length; i++) {
    const h = race.horses[i];
    if (h.finish !== null || h.left) continue;
    const mask = h.bot && !h.down ? botKeys(h, dt, race) : masks?.[i] ?? 0;
    controls(h, race, dt, mask, taps?.[i] ?? 0);
  }
  let remaining = 0;
  for (const h of race.horses) {
    if (h.left) continue;
    if (h.finish === null) {
      move(h, dt);
      if (h.x + h.v * dt >= LENGTH) {
        h.finish = race.time + (LENGTH - h.x) / h.v;
        const grace = race.difficulty === 'easy' ? 12 : race.difficulty === 'medium' ? 15 : 18;
        race.deadline = Math.min(race.deadline, h.finish + grace);
        h.x = LENGTH;
        h.v = h.mask = h.jump = h.air = h.slide = h.balance = h.effectTime = 0;
        h.braking = false;
        h.effect = null;
      } else {
        h.x += h.v * dt;
        const obstacle = race.course[h.next];
        if (obstacle && h.x >= obstacle.x) cross(h, obstacle);
        remaining++;
      }
    }
    pose(h, dt);
  }
  race.time += dt;
  if (race.time + 1e-8 >= race.deadline) race.time = race.deadline;
  race.done = !remaining || race.time >= race.deadline;
}
