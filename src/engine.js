
const COLORS = ['green', 'pink', 'yellow'];

function clone(value) { return structuredClone(value); }
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

export function createGame({ seed = 1 } = {}) {
  const random = rng(seed);
  const platforms = [
    { x: 40, y: 340, w: 220, h: 28, color: 'green' },
    { x: 300, y: 290, w: 190, h: 28, color: 'pink' },
    { x: 540, y: 230, w: 210, h: 28, color: 'yellow' },
    { x: 760, y: 350, w: 260, h: 28, color: 'green' },
  ];
  return {
    seed,
    width: 1040,
    height: 560,
    level: 1,
    lives: 3,
    score: 0,
    multiplier: 1,
    heat: 0,
    stealth: 0,
    timeLeft: 60,
    message: 'Blend, dash, strike. Clean the lab before the timer burns out.',
    player: { x: 80, y: 300, vx: 0, vy: 0, w: 30, h: 36, color: 'green', grounded: false, invuln: 0 },
    platforms,
    enemies: [
      { id: 'd1', x: 380, y: 260, vx: 46, color: 'pink', stunned: 0 },
      { id: 'd2', x: 650, y: 200, vx: -38, color: 'yellow', stunned: 0 },
    ],
    coins: Array.from({ length: 9 }, (_, i) => ({
      id: `coin-${i}`,
      x: 120 + i * 95,
      y: 250 + Math.sin(i) * 70 + random() * 15,
      value: 10,
      taken: false,
    })),
  };
}

export function switchColor(game, color) {
  if (!COLORS.includes(color)) throw new Error(`Unknown color ${color}`);
  const next = clone(game);
  next.player.color = color;
  next.message = `Chroma shell shifted to ${color}.`;
  return next;
}

function matchingPlatform(game) {
  const p = game.player;
  return game.platforms.find(platform =>
    p.x + p.w > platform.x && p.x < platform.x + platform.w &&
    Math.abs((p.y + p.h) - platform.y) < 22 &&
    platform.color === p.color
  );
}

function advanceLevel(next) {
  next.level += 1;
  next.timeLeft = 60 + next.level * 8;
  next.heat = Math.max(0, next.heat - 35);
  next.message = `Lab wing ${next.level} unlocked. Faster drones incoming.`;
  next.coins = Array.from({ length: 8 + next.level }, (_, i) => ({
    id: `l${next.level}-coin-${i}`,
    x: 90 + (i * 87) % 880,
    y: 180 + ((i * 53) % 220),
    value: 10 + next.level,
    taken: false,
  }));
  next.enemies.push({ id: `d${next.level + 1}`, x: 250 + next.level * 40, y: 210, vx: 35 + next.level * 8, color: COLORS[next.level % COLORS.length], stunned: 0 });
}

export function collectCoin(game, id) {
  const next = clone(game);
  const coin = next.coins.find(c => c.id === id);
  if (coin && !coin.taken) {
    coin.taken = true;
    next.score += Math.round(coin.value * next.multiplier);
    next.multiplier = Number(Math.min(5, next.multiplier + 0.15).toFixed(2));
    next.message = `Data bug eaten. Combo x${next.multiplier.toFixed(2)}.`;
  }
  return next;
}

export function dash(game, dir = 1) {
  const next = clone(game);
  if (next.heat >= 100) {
    next.message = 'Dash overheated. Blend to cool down.';
    return next;
  }
  next.player.x = Math.max(0, Math.min(next.width - next.player.w, next.player.x + Math.sign(dir || 1) * 58));
  next.player.vx = Math.sign(dir || 1) * 220;
  next.heat = Math.min(120, next.heat + 24);
  next.message = 'Servo dash!';
  return next;
}

export function tongueStrike(game) {
  let next = clone(game);
  const p = next.player;
  for (const coin of next.coins) {
    if (!coin.taken && dist(p, coin) < 95) next = collectCoin(next, coin.id);
  }
  for (const enemy of next.enemies) {
    if (dist(p, enemy) < 105) {
      enemy.stunned = 2.2;
      next.score += Math.round(5 * next.multiplier);
      next.message = 'Magnetic tongue stunned a sentry drone.';
    }
  }
  next.heat = Math.min(120, next.heat + 9);
  return next;
}

export function updateGame(game, dt = 0.016, input = {}) {
  const next = clone(game);
  const p = next.player;
  next.timeLeft = Math.max(0, next.timeLeft - dt);
  p.invuln = Math.max(0, p.invuln - dt);
  next.heat = Math.max(0, next.heat - dt * (matchingPlatform(next) ? 18 : 8));

  const accel = input.left ? -520 : input.right ? 520 : 0;
  p.vx = Math.max(-230, Math.min(230, p.vx + accel * dt));
  if (!input.left && !input.right) p.vx *= Math.pow(0.001, dt);
  if (input.jump && p.grounded) { p.vy = -430; p.grounded = false; }
  p.vy += 900 * dt;
  p.x = Math.max(0, Math.min(next.width - p.w, p.x + p.vx * dt));
  p.y += p.vy * dt;
  p.grounded = false;
  for (const platform of next.platforms) {
    if (p.x + p.w > platform.x && p.x < platform.x + platform.w && p.y + p.h >= platform.y && p.y + p.h <= platform.y + platform.h + 80 && p.vy >= 0) {
      p.y = platform.y - p.h;
      p.vy = 0;
      p.grounded = true;
    }
  }
  if (p.y > next.height - 60) { p.y = next.height - 60; p.vy = 0; p.grounded = true; }

  const blend = matchingPlatform(next);
  if (blend) {
    next.stealth += dt * 12;
    next.multiplier = Number(Math.min(5, next.multiplier + dt * 0.4).toFixed(2));
  }

  for (const enemy of next.enemies) {
    enemy.stunned = Math.max(0, enemy.stunned - dt);
    if (enemy.stunned <= 0) {
      enemy.x += enemy.vx * dt;
      if (enemy.x < 80 || enemy.x > next.width - 80) enemy.vx *= -1;
    }
    const visible = !blend || p.color !== enemy.color;
    if (visible && p.invuln <= 0 && dist(p, enemy) < 42) {
      next.lives = Math.max(0, next.lives - 1);
      next.multiplier = 1;
      p.invuln = 1.5;
      p.x = 80; p.y = 300; p.vx = 0; p.vy = 0;
      next.message = 'Spotted by a drone — camouflage mismatch!';
    }
  }

  for (const coin of next.coins) {
    if (!coin.taken && dist(p, coin) < 34) {
      coin.taken = true;
      next.score += Math.round(coin.value * next.multiplier);
      next.multiplier = Number(Math.min(5, next.multiplier + 0.12).toFixed(2));
    }
  }
  if (next.coins.every(c => c.taken)) advanceLevel(next);
  if (next.timeLeft <= 0 || next.lives <= 0) next.message = 'Run over. Refresh or keep practising for a faster route.';
  return next;
}
