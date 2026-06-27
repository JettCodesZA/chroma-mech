import { describe, expect, it } from 'vitest';
import { createGame, switchColor, updateGame, tongueStrike, dash, collectCoin } from '../src/engine.js';

describe('Chroma Mech engine', () => {
  it('starts as a quick arcade stealth run with colour lanes, timer, and lives', () => {
    const game = createGame({ seed: 4 });
    expect(game.player.color).toBe('green');
    expect(game.level).toBe(1);
    expect(game.lives).toBe(3);
    expect(game.timeLeft).toBe(60);
    expect(game.platforms.map(p => p.color)).toEqual(expect.arrayContaining(['green', 'pink', 'yellow']));
    expect(game.enemies.length).toBeGreaterThan(0);
  });

  it('switching colour lets the mech blend with matching platforms and charge combo', () => {
    let game = createGame({ seed: 8 });
    game.player.x = 330; game.player.y = 254;
    game = switchColor(game, 'pink');
    game = updateGame(game, 0.25, { right: true });
    expect(game.player.color).toBe('pink');
    expect(game.stealth).toBeGreaterThan(0);
    expect(game.multiplier).toBeGreaterThanOrEqual(1.1);
  });

  it('being visible near a drone costs a life and resets combo', () => {
    let game = createGame({ seed: 10 });
    game.player.x = game.enemies[0].x; game.player.y = game.enemies[0].y;
    game = switchColor(game, 'yellow');
    game = updateGame(game, 0.2, {});
    expect(game.lives).toBe(2);
    expect(game.multiplier).toBe(1);
    expect(game.message).toMatch(/spotted/i);
  });

  it('tongue strike pulls coins and stuns close drones', () => {
    let game = createGame({ seed: 12 });
    game.player.x = 180; game.player.y = 280;
    game.coins = [{ id: 'c', x: 230, y: 280, value: 10, taken: false }];
    game.enemies = [{ id: 'e', x: 245, y: 280, vx: 0, color: 'pink', stunned: 0 }];
    game = tongueStrike(game);
    expect(game.score).toBeGreaterThanOrEqual(10);
    expect(game.coins[0].taken).toBe(true);
    expect(game.enemies[0].stunned).toBeGreaterThan(0);
  });

  it('dash moves fast but overheats when spammed', () => {
    let game = createGame({ seed: 14 });
    const x = game.player.x;
    game = dash(game, 1);
    game = dash(game, 1);
    game = dash(game, 1);
    expect(game.player.x).toBeGreaterThan(x + 50);
    expect(game.heat).toBeGreaterThan(50);
  });

  it('collecting all coins before timer ends advances the level', () => {
    let game = createGame({ seed: 16 });
    game.coins = [{ id: 'a', x: game.player.x, y: game.player.y, value: 5, taken: false }];
    game = collectCoin(game, 'a');
    game = updateGame(game, 0.1, {});
    expect(game.level).toBe(2);
    expect(game.timeLeft).toBeGreaterThan(60);
  });
});
