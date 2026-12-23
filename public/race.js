// Fixed-step simulation shared by the local race and the multiplayer server.
export const DT = 1 / 60;
export const LENGTH = 100;

const DIAGONAL_A = 0b1001; // Q + P
const DIAGONAL_B = 0b0110; // W + O
const LEG_COUNT = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];
const RECOVERY = 1.05;
const clamp = n => Math.max(0, Math.min(n, 1));
const diagonal = mask => mask === DIAGONAL_A || mask === DIAGONAL_B;

export function createRace(players, random = Math.random) {
  return {
    time: 0, done: false, deadline: 90,
    horses: players.map(player => ({
      x: 0, v: 0, finish: null, pitch: 0, bounce: 0, fall: 0,
      lift: [0, 0, 0, 0], held: [0, 0, 0, 0], mask: 0,
      landing: 0, power: 0, delay: 0, last: 0, cadence: 1,
      imbalance: 0, overlap: 0, down: 0, angularV: 0, verticalV: 0,
      bot: player.bot ? {
        random, next: random() * 0.35, pace: 0.47 + random() * 0.1,
        pair: random() < 0.5 ? DIAGONAL_A : DIAGONAL_B, mask: 0
      } : null
    }))
  };
}

// Bots have the exact same legs and constraints as a player. Sometimes they
// forget a hoof, or get excited and jump with all four.
function botKeys(bot, dt) {
  bot.next -= dt;
  if (bot.next <= 0) {
    bot.next = bot.pace + (bot.random() - 0.5) * 0.22;
    bot.pair ^= 15;
    const mistake = bot.random();
    bot.mask = mistake < 0.022 ? 15 : mistake < 0.1 ? bot.pair & 3 : bot.pair;
  }
  return bot.mask;
}

function land(h) {
  const feet = h.landing;
  const count = LEG_COUNT[feet];
  const pair = diagonal(feet);
  const repeated = (h.last & feet) !== 0;
  // Strides need time both in the air and on the ground. Very fast taps
  // barely extend the legs, and pushing twice on the same side slips.
  const timing = clamp(h.cadence / (count === 1 ? 0.2 : 0.39));
  const strength = pair ? 1.94 : count === 1 ? 0.84 : count === 2 ? 1.1 : 0.25;
  const push = strength * timing * h.power / count * (repeated ? 0.36 : 1);
  h.v = Math.min(5.2, h.v + push);
  h.verticalV += 0.35 + push;
  h.angularV += (LEG_COUNT[feet & 12] - LEG_COUNT[feet & 3]) * 0.9;
  if (repeated) h.imbalance += 0.5;
  if (count > 2) h.imbalance += 0.84;
  if (h.cadence < 0.135) h.imbalance += 0.24;
  if (pair && !repeated) h.imbalance *= 0.45;
  h.last = feet;
  h.cadence = 0;
  h.landing = h.power = 0;
}

function stride(h, dt, mask) {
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
  if (h.landing && (h.delay -= dt) <= 1e-8) land(h);

  const raised = LEG_COUNT[mask];
  h.overlap = raised > 2 ? h.overlap + dt : 0;
  if (h.overlap > 0.08) h.imbalance += (raised === 4 ? 5.8 : 3.8) * dt;
  else if (raised === 2 && !diagonal(mask)) h.imbalance += 1.4 * dt;
  else h.imbalance = Math.max(0, h.imbalance - 0.65 * dt);
  if (h.imbalance >= 1) {
    h.down = RECOVERY;
    h.v *= 0.3;
    h.angularV = 3;
    h.held.fill(0);
    h.mask = h.landing = h.power = h.last = h.imbalance = h.overlap = 0;
    if (h.bot) h.bot.next = 0;
  }
}

function pose(h, dt) {
  h.down = Math.max(0, h.down - dt);
  h.fall = Math.min(1, (RECOVERY - h.down) / 0.22, h.down / 0.45);
  for (let i = 0; i < 4; i++) {
    const target = h.mask & (1 << i) ? 1 : i < 2 ? h.fall : 0;
    h.lift[i] += Math.max(-12 * dt, Math.min(7 * dt, target - h.lift[i]));
  }
  const [q, w, o, p] = h.lift;
  const lean = (q + w - o - p) * 0.11 + (q - w) * 0.07 + 0.36 * h.fall;
  // Damped body springs. Rear hooves kick the nose down, forehooves up.
  h.angularV += (170 * (lean - h.pitch) - 16 * h.angularV) * dt;
  h.pitch += h.angularV * dt;
  h.verticalV -= (150 * (h.bounce + 0.1 * h.fall) + 14 * h.verticalV) * dt;
  h.bounce += h.verticalV * dt;
}

export function stepRace(race, dt, masks) {
  if (race.done) return;
  dt = Math.min(dt, race.deadline - race.time);
  let remaining = 0;
  for (let i = 0; i < race.horses.length; i++) {
    const h = race.horses[i];
    if (h.finish === null) {
      if (!h.down) stride(h, dt, h.bot ? botKeys(h.bot, dt) : masks[i] & 15);
      h.v = Math.max(0, h.v - (1.125 * h.v + 0.32) * dt);
      if (h.x + h.v * dt >= LENGTH) {
        h.finish = race.time + (LENGTH - h.x) / h.v;
        race.deadline = Math.min(race.deadline, h.finish + 12);
        h.x = LENGTH;
        h.v = h.mask = 0;
      } else {
        h.x += h.v * dt;
        remaining++;
      }
    }
    pose(h, dt);
  }
  race.time += dt;
  if (race.time + 1e-8 >= race.deadline) race.time = race.deadline;
  race.done = !remaining || race.time >= race.deadline;
}
