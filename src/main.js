
import { createGame, switchColor, updateGame, tongueStrike, dash } from './engine.js';
import './styles.css';

let game = createGame({ seed: Date.now() % 99999 });
let keys = {};
let last = performance.now();

const app = document.querySelector('#app');
app.innerHTML = `
  <div class="hud">
    <div><b>CHROMA MECH</b><span> colour-switch stealth arcade</span></div>
    <div class="stats"></div>
  </div>
  <canvas width="1040" height="560"></canvas>
  <div class="controls">
    <button data-color="green">1 Green</button>
    <button data-color="pink">2 Pink</button>
    <button data-color="yellow">3 Yellow</button>
    <button data-action="tongue">Space Tongue</button>
    <button data-action="dashleft">Q Dash L</button>
    <button data-action="dashright">E Dash R</button>
  </div>
  <p class="help">Move A/D or arrows · Jump W/↑ · switch colours to match platforms and avoid drones · eat all data bugs before time runs out.</p>
`;
const canvas = app.querySelector('canvas');
const ctx = canvas.getContext('2d');
const stats = app.querySelector('.stats');

window.addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true;
  if (e.key === '1') game = switchColor(game, 'green');
  if (e.key === '2') game = switchColor(game, 'pink');
  if (e.key === '3') game = switchColor(game, 'yellow');
  if (e.key === ' ') { e.preventDefault(); game = tongueStrike(game); }
  if (e.key.toLowerCase() === 'q') game = dash(game, -1);
  if (e.key.toLowerCase() === 'e') game = dash(game, 1);
});
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
app.addEventListener('click', e => {
  const t = e.target;
  if (t.dataset.color) game = switchColor(game, t.dataset.color);
  if (t.dataset.action === 'tongue') game = tongueStrike(game);
  if (t.dataset.action === 'dashleft') game = dash(game, -1);
  if (t.dataset.action === 'dashright') game = dash(game, 1);
});

function colorHex(c) { return { green: '#4dff88', pink: '#ff4fd8', yellow: '#ffe65a' }[c] || '#fff'; }
function drawMech(p) {
  ctx.save();
  ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
  ctx.fillStyle = colorHex(p.color);
  ctx.shadowColor = colorHex(p.color);
  ctx.shadowBlur = 18;
  ctx.fillRect(-14, -15, 28, 30);
  ctx.fillStyle = '#101216';
  ctx.fillRect(-7, -7, 5, 5); ctx.fillRect(3, -7, 5, 5);
  ctx.strokeStyle = colorHex(p.color); ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-18, 12); ctx.lineTo(-28, 23); ctx.moveTo(18, 12); ctx.lineTo(28, 23); ctx.stroke();
  ctx.restore();
}
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, '#0c1022'); bg.addColorStop(1, '#171019');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(255,255,255,.05)';
  for (let x = 0; x < canvas.width; x += 52) for (let y = 0; y < canvas.height; y += 52) ctx.fillRect(x, y, 2, 2);

  for (const platform of game.platforms) {
    ctx.fillStyle = colorHex(platform.color);
    ctx.globalAlpha = .78;
    ctx.fillRect(platform.x, platform.y, platform.w, platform.h);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.fillRect(platform.x, platform.y + platform.h - 7, platform.w, 7);
  }
  for (const coin of game.coins) if (!coin.taken) {
    ctx.fillStyle = '#9dfcff'; ctx.shadowColor = '#9dfcff'; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(coin.x, coin.y, 9 + Math.sin(performance.now()/140 + coin.x)*2, 0, Math.PI*2); ctx.fill();
  }
  ctx.shadowBlur = 0;
  for (const enemy of game.enemies) {
    ctx.fillStyle = enemy.stunned > 0 ? '#ffffff' : colorHex(enemy.color);
    ctx.beginPath(); ctx.roundRect(enemy.x - 18, enemy.y - 14, 36, 28, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(255,80,80,.35)'; ctx.beginPath(); ctx.arc(enemy.x, enemy.y, 42, 0, Math.PI*2); ctx.stroke();
  }
  drawMech(game.player);
  ctx.fillStyle = '#f8eecf'; ctx.font = '20px system-ui'; ctx.fillText(game.message, 24, 34);
}
function loop(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  const input = { left: keys.a || keys.arrowleft, right: keys.d || keys.arrowright, jump: keys.w || keys.arrowup };
  game = updateGame(game, dt, input);
  stats.textContent = `Score ${game.score} · x${game.multiplier.toFixed(2)} · Level ${game.level} · Lives ${game.lives} · Heat ${Math.round(game.heat)} · Time ${Math.ceil(game.timeLeft)}`;
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
