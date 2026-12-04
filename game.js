'use strict';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const W = 800;
const H = 600;

// ── Input ─────────────────────────────────────────────────────────────────────
const keys = {};
const justPressed = {};

window.addEventListener('keydown', e => {
  justPressed[e.code] = !keys[e.code];
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
    e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function pressed(code) {
  const val = justPressed[code];
  justPressed[code] = false;
  return val;
}

// ── Utils ─────────────────────────────────────────────────────────────────────
const wrap  = (v, max) => ((v % max) + max) % max;
const dist  = (a, b)   => Math.hypot(a.x - b.x, a.y - b.y);
const rand  = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// ── Bullet ────────────────────────────────────────────────────────────────────
class Bullet {
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
    this.ttl  = 1.1;
    this.radius = 2;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Asteroid ──────────────────────────────────────────────────────────────────
const RADII  = [0, 16, 30, 50];   // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32];   // velocidad base por tamaño
const POINTS = [0, 100, 50, 20];  // puntos por tamaño

class Asteroid {
  constructor(x, y, size = 3) {
    this.x    = x;
    this.y    = y;
    this.size = size;
    this.radius = RADII[size];
    this.dead = false;

    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);

    // Polígono irregular
    const n = randInt(8, 13);
    this.verts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  update(dt) {
    this.x   = wrap(this.x + this.vx * dt, W);
    this.y   = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }

  split() {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Estrella fugaz ─────────────────────────────────────────────────────────────
const STAR_SPEED  = 300;  // px/s: mucho más veloz que cualquier asteroide
const STAR_TTL    = 5;    // segundos en pantalla antes de desvanecerse
const STAR_POINTS = 500;  // recompensa por cazarla
const STAR_CHANCE = 0.7;  // probabilidad de que aparezca al vencer el temporizador

class ShootingStar extends Asteroid {
  constructor() {
    // Nace en un borde aleatorio, apuntando hacia el interior de la pantalla
    const edge  = randInt(0, 3);
    const along = rand(0, edge < 2 ? W : H);
    let x, y, aim;
    if (edge === 0)      { x = along; y = 0; aim = rand(Math.PI * 0.25,  Math.PI * 0.75);  }
    else if (edge === 1) { x = along; y = H; aim = rand(-Math.PI * 0.75, -Math.PI * 0.25); }
    else if (edge === 2) { x = 0;     y = along; aim = rand(-Math.PI * 0.25, Math.PI * 0.25); }
    else                 { x = W;     y = along; aim = rand(Math.PI * 0.75,  Math.PI * 1.25); }

    super(x, y, 1);
    this.radius = 10;
    this.points = STAR_POINTS;
    this.ttl    = STAR_TTL;
    this.vx = Math.cos(aim) * STAR_SPEED;
    this.vy = Math.sin(aim) * STAR_SPEED;
    this.rotSpeed = rand(-3, 3);  // gira llamativamente rápido
  }

  update(dt) {
    super.update(dt);
    this.ttl -= dt;
    if (this.ttl <= 0) {
      this.dead = true;
      explode(this.x, this.y, 10);  // pequeño destello al desvanecerse
    }
  }

  split() { return []; }  // no se fragmenta

  draw() {
    // Parpadeo cuando está por desvanecerse
    if (this.ttl < 1.5 && Math.floor(this.ttl * 8) % 2 === 0) return;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Estela en la dirección del movimiento
    ctx.strokeStyle = 'rgba(255, 255, 150, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-this.vx * 0.12, -this.vy * 0.12);
    ctx.stroke();

    ctx.rotate(this.rot);

    // Estrella de 4 puntas
    ctx.strokeStyle = '#ff4';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? this.radius : this.radius * 0.4;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Skins de la nave ──────────────────────────────────────────────────────────
// Cada skin define silueta (verts en coordenadas locales), color de trazo,
// anclaje de la llama (cola) y color de la llama. Los cascos estándar caben
// en el mismo bounding box (~20 px de nariz) para no alterar la colisión
// (radius = 12) ni el origen de las balas (NOSE = 21). Una skin puede
// declarar `scale` (agranda casco, llama, radio de colisión y nariz) y
// `mult` (multiplicador de puntos mientras se pilota).
const SKINS = [
  {
    nombre: 'Clásica',
    stroke: '#fff',
    verts: [[20, 0], [-12, -9], [-7, 0], [-12, 9]],
    cola:  -8,
    llama: 'rgba(255, 130, 0, 0.85)',
  },
  {
    nombre: 'Cazadora',
    stroke: '#4f4',
    verts: [[22, 0], [-10, -12], [-4, 0], [-10, 12]],
    cola:  -6,
    llama: 'rgba(160, 255, 80, 0.9)',
  },
  {
    nombre: 'Fénix',
    stroke: '#f44',
    verts: [[23, 0], [0, -7], [-13, -3], [-8, 0], [-13, 3], [0, 7]],
    cola:  -10,
    llama: 'rgba(255, 60, 30, 0.95)',
  },
  {
    nombre: 'Espectro',
    stroke: 'rgba(0, 255, 255, 0.7)',
    fill:   'rgba(0, 255, 255, 0.12)',
    verts: [[16, 0], [8, -7], [-10, -7], [-14, 0], [-10, 7], [8, 7]],
    cola:  -16,
    llama: 'rgba(120, 220, 255, 0.9)',
  },
  {
    nombre: 'Colibrí',
    stroke: '#f6f',
    verts: [[21, 0], [5, -4], [-4, -10], [-9, -4], [-8, 0], [-9, 4], [-4, 10], [5, 4]],
    cola:  -10,
    llama: 'rgba(255, 100, 220, 0.9)',
  },
  {
    // Nave morada el doble de grande que la Clásica: misma silueta,
    // pero con scale ×2 (colisión y nariz incluidas) y puntos ×2.
    nombre: 'Titán',
    stroke: '#a0f',
    scale:  2,
    mult:   2,
    verts: [[20, 0], [-12, -9], [-7, 0], [-12, 9]],
    cola:  -8,
    llama: 'rgba(190, 110, 255, 0.9)',
  },
];

let skinIndex = 0;
let skinToast = 0;  // segundos restantes del aviso "SKIN:" en el HUD

// La elección persiste entre sesiones; si localStorage no está disponible
// (p. ej. modo incógnito) se juega con el skin por defecto.
try {
  const saved = parseInt(localStorage.getItem('asteroids-skin'), 10);
  if (saved >= 0 && saved < SKINS.length) skinIndex = saved;
} catch (e) { /* sin persistencia */ }

function saveSkin() {
  try { localStorage.setItem('asteroids-skin', String(skinIndex)); } catch (e) {}
}

// ── Ship ──────────────────────────────────────────────────────────────────────
class Ship {
  constructor() { this.reset(); }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    // Radio de colisión: crece con las skins de tamaño ampliado (scale)
    this.radius = 12 * (SKINS[skinIndex].scale ?? 1);
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.speedBoost    = 0;
    this.tripleShot    = 0;
    this.shieldTimer   = 0;
    this.dead          = false;
  }

  update(dt) {
    if (this.dead) return;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.speedBoost    > 0) this.speedBoost    -= dt;
    if (this.tripleShot    > 0) this.tripleShot    -= dt;
    if (this.shieldTimer   > 0) this.shieldTimer   -= dt;

    const ROT   = 3.5;   // rad/s
    // Propulsión duplicada mientras dura el power-up Velocidad
    const THRUST = 260 * (this.speedBoost > 0 ? 2 : 1);  // px/s²
    const DRAG   = 0.987;

    if (keys['ArrowLeft'])  this.angle -= ROT * dt;
    if (keys['ArrowRight']) this.angle += ROT * dt;

    this.thrusting = !!keys['ArrowUp'];
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * dt;
      this.vy += Math.sin(this.angle) * THRUST * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    // Las balas nacen en la nariz del casco activo (se agranda con scale)
    const NOSE = 21 * (SKINS[skinIndex].scale ?? 1);
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;

    // Triple Disparo: 3 balas paralelas, desplazadas sobre el eje perpendicular
    if (this.tripleShot > 0) {
      const px = -Math.sin(this.angle);
      const py =  Math.cos(this.angle);
      return [-1, 0, 1].map(o => new Bullet(ox + px * o * 7, oy + py * o * 7, this.angle));
    }

    return [new Bullet(ox, oy, this.angle)];
  }

  draw() {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

    const skin = SKINS[skinIndex];

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    // Los cascos con scale se dibujan ampliados (casco y llama a la par)
    const s = skin.scale ?? 1;
    if (s !== 1) ctx.scale(s, s);
    ctx.strokeStyle = skin.stroke;
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';

    // Silueta del skin activo
    ctx.beginPath();
    ctx.moveTo(skin.verts[0][0], skin.verts[0][1]);
    for (let i = 1; i < skin.verts.length; i++)
      ctx.lineTo(skin.verts[i][0], skin.verts[i][1]);
    ctx.closePath();
    if (skin.fill) {
      ctx.fillStyle = skin.fill;
      ctx.fill();
    }
    ctx.stroke();

    // Llama del propulsor (anclada a la cola del skin)
    if (this.thrusting && Math.random() > 0.35) {
      ctx.beginPath();
      ctx.moveTo(skin.cola, -4);
      ctx.lineTo(skin.cola - rand(6, 14), 0);
      ctx.lineTo(skin.cola,  4);
      // Llama cian mientras el power-up Velocidad está activo
      ctx.strokeStyle = this.speedBoost > 0 ? 'rgba(0, 255, 255, 0.9)' : skin.llama;
      ctx.stroke();
    }

    ctx.restore();

    // Burbuja de escudo con pulso; parpadea cuando está por expirar
    if (this.shieldTimer > 0 &&
        !(this.shieldTimer < 1.5 && Math.floor(this.shieldTimer * 8) % 2 === 0)) {
      // Burbuja proporcional al casco activo (radius × 2), con pulso
      const r = this.radius * 2 + Math.sin(this.shieldTimer * 9) * 2;
      ctx.strokeStyle = 'rgba(0, 255, 0, 0.7)';
      ctx.lineWidth   = 1.5;
      ctx.beginPath();
      ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  constructor(x, y) {
    this.x  = x;
    this.y  = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx   = Math.cos(angle) * speed;
    this.vy   = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl  = this.life;
    this.dead = false;
  }

  update(dt) {
    this.x  += this.vx * dt;
    this.y  += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = this.ttl / this.life;
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

// ── Power-ups (Velocidad / Triple Disparo / Escudo) ───────────────────────────
const DROP_CHANCE = 0.12;  // probabilidad de soltar power-up al destruir un asteroide
const SHIELD_TIME = 6;     // segundos de escudo al recoger el power-up

class PowerUp {
  constructor(x, y, type = 'speed') {
    this.x = x;
    this.y = y;
    this.type = type;
    this.radius = 10;
    this.ttl  = 8;   // segundos en pantalla antes de desaparecer
    this.dead = false;
  }

  update(dt) {
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    // Parpadeo cuando está por expirar
    if (this.ttl < 2 && Math.floor(this.ttl * 8) % 2 === 0) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    // Cian: Velocidad · Magenta: Triple Disparo · Verde: Escudo
    ctx.strokeStyle = this.type === 'triple' ? '#f0f' : this.type === 'shield' ? '#0f0' : '#0ff';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';

    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.stroke();

    if (this.type === 'triple') {
      // Símbolo "≡": tres trazos paralelos como las balas del Triple Disparo
      ctx.beginPath();
      for (const dy of [-4, 0, 4]) {
        ctx.moveTo(-5, dy);
        ctx.lineTo( 5, dy);
      }
      ctx.stroke();
    } else if (this.type === 'shield') {
      // Símbolo de escudo
      ctx.beginPath();
      ctx.moveTo(-5, -4);
      ctx.lineTo( 5, -4);
      ctx.lineTo( 5,  0);
      ctx.lineTo( 0,  5);
      ctx.lineTo(-5,  0);
      ctx.closePath();
      ctx.stroke();
    } else {
      // Símbolo "»" que sugiere velocidad
      ctx.beginPath();
      ctx.moveTo(-4, -4);
      ctx.lineTo( 1,  0);
      ctx.lineTo(-4,  4);
      ctx.moveTo( 0, -4);
      ctx.lineTo( 5,  0);
      ctx.lineTo( 0,  4);
      ctx.stroke();
    }

    ctx.restore();
  }
}

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, asteroids, particles, powerups;
let score, lives, level;
let state;      // 'playing' | 'dead' | 'gameover'
let deadTimer;
let starTimer;  // temporizador para la aparición de la estrella fugaz

function spawnAsteroids(count) {
  const SAFE_DIST = 130;
  for (let i = 0; i < count; i++) {
    let x, y;
    do {
      x = rand(0, W);
      y = rand(0, H);
    } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
    asteroids.push(new Asteroid(x, y, 3));
  }
}

function initGame() {
  ship          = new Ship();
  bullets   = [];
  asteroids = [];
  particles = [];
  powerups  = [];
  score  = 0;
  lives  = 3;
  level  = 1;
  state  = 'playing';
  spawnAsteroids(4);
  starTimer = rand(6, 12);
}

function nextLevel() {
  level++;
  bullets   = [];
  particles = [];
  powerups  = [];
  ship.reset();
  spawnAsteroids(3 + level);
  starTimer = rand(6, 12);
}

function explode(x, y, count = 8) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
}

function killShip() {
  explode(ship.x, ship.y, 14);
  ship.dead = true;
  lives--;
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
  // Ciclar skins con C (disponible en cualquier estado)
  if (pressed('KeyC')) {
    skinIndex = (skinIndex + 1) % SKINS.length;
    saveSkin();
    skinToast = 2;
    // El radio de colisión depende del tamaño de la skin activa
    ship.radius = 12 * (SKINS[skinIndex].scale ?? 1);
  }
  if (skinToast > 0) skinToast -= dt;

  if (state === 'gameover') {
    if (pressed('Space')) initGame();
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    return;
  }

  if (state === 'dead') {
    deadTimer -= dt;
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    powerups.forEach(p => p.update(dt));
    powerups = powerups.filter(p => !p.dead);
    asteroids.forEach(a => a.update(dt));
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  // Disparar
  if (pressed('Space')) {
    bullets.push(...ship.tryShoot());
  }

  // Aparición periódica de la estrella fugaz (máx. una en pantalla)
  starTimer -= dt;
  if (starTimer <= 0) {
    starTimer = rand(6, 12);
    if (!asteroids.some(a => a instanceof ShootingStar) && Math.random() < STAR_CHANCE) {
      const star = new ShootingStar();
      if (dist(star, ship) > 150) asteroids.push(star);  // que no nazca encima de la nave
    }
  }

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  particles.forEach(p => p.update(dt));
  powerups.forEach(p => p.update(dt));

  bullets   = bullets.filter(b => !b.dead);
  particles = particles.filter(p => !p.dead);
  powerups  = powerups.filter(p => !p.dead);

  // Bala vs asteroide
  const newAsteroids = [];
  for (const b of bullets) {
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        a.dead = true;
        // La estrella fugaz vale bonus propio; el resto usa la tabla por tamaño.
        // La skin activa puede multiplicar los puntos (Titán, la morada, ×2).
        score += (a.points ?? POINTS[a.size]) * (SKINS[skinIndex].mult ?? 1);
        explode(a.x, a.y, a instanceof ShootingStar ? 15 : a.size * 5);
        newAsteroids.push(...a.split());
        // Posible drop: Velocidad / Triple / Escudo a partes iguales (la estrella fugaz no suelta)
        if (!(a instanceof ShootingStar) && Math.random() < DROP_CHANCE)
          powerups.push(new PowerUp(a.x, a.y, ['speed', 'triple', 'shield'][Math.floor(Math.random() * 3)]));
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);
  bullets   = bullets.filter(b => !b.dead);

  // Nave vs power-up (Velocidad / Triple / Escudo): refresca el temporizador, no acumula
  for (const p of powerups) {
    if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
      p.dead = true;
      if (p.type === 'triple')      ship.tripleShot  = 5;
      else if (p.type === 'shield') ship.shieldTimer = SHIELD_TIME;
      else                          ship.speedBoost  = 5;
      explode(p.x, p.y, 6);
    }
  }
  powerups = powerups.filter(p => !p.dead);

  // Nave vs asteroide
  if (ship.shieldTimer > 0) {
    // El escudo vaporiza el asteroide tocado: sin puntos ni fragmentos
    for (const a of asteroids) {
      if (!a.dead && dist(ship, a) < ship.radius + a.radius * 0.82) {
        a.dead = true;
        explode(a.x, a.y, a.size * 5);
      }
    }
    asteroids = asteroids.filter(a => !a.dead);
  } else if (ship.invincible <= 0) {
    for (const a of asteroids) {
      if (dist(ship, a) < ship.radius + a.radius * 0.82) {
        killShip();
        break;
      }
    }
  }

  // Nivel completado
  if (asteroids.length === 0) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  const skin = SKINS[skinIndex];
  const s = 0.45;  // escala mini para el HUD
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.strokeStyle = skin.stroke;
  ctx.lineWidth   = 1.2;
  ctx.lineJoin    = 'round';
  ctx.beginPath();
  ctx.moveTo(skin.verts[0][0] * s, skin.verts[0][1] * s);
  for (let i = 1; i < skin.verts.length; i++)
    ctx.lineTo(skin.verts[i][0] * s, skin.verts[i][1] * s);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);

  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

  // Indicador del power-up Velocidad: texto + barra que se vacía
  if (ship.speedBoost > 0 && !ship.dead) {
    ctx.fillStyle = '#0ff';
    ctx.textAlign = 'left';
    ctx.fillText(`VELOCIDAD ${ship.speedBoost.toFixed(1)}s`, 14, 48);
    ctx.fillRect(14, 54, 90 * (ship.speedBoost / 5), 4);
  }

  // Indicador del power-up Triple Disparo: carril propio para no solaparse
  if (ship.tripleShot > 0 && !ship.dead) {
    ctx.fillStyle = '#f0f';
    ctx.textAlign = 'left';
    ctx.fillText(`TRIPLE ${ship.tripleShot.toFixed(1)}s`, 14, 70);
    ctx.fillRect(14, 76, 90 * (ship.tripleShot / 5), 4);
  }

  // Indicador del power-up Escudo: texto + barra que se vacía
  if (ship.shieldTimer > 0 && !ship.dead) {
    ctx.fillStyle = '#0f0';
    ctx.textAlign = 'left';
    ctx.fillText(`ESCUDO ${ship.shieldTimer.toFixed(1)}s`, 14, 92);
    ctx.fillRect(14, 98, 90 * (ship.shieldTimer / SHIELD_TIME), 4);
  }

  // Aviso con el nombre del skin tras ciclar con C (se desvanece)
  if (skinToast > 0) {
    const skin = SKINS[skinIndex];
    ctx.globalAlpha = Math.min(skinToast, 1);
    ctx.textAlign  = 'center';
    ctx.fillStyle  = skin.stroke;
    ctx.font       = 'bold 18px monospace';
    ctx.fillText(`SKIN: ${skin.nombre.toUpperCase()}`, W / 2, H - 30);
    ctx.globalAlpha = 1;
  }
}

function drawOverlay(title, sub) {
  ctx.textAlign   = 'center';
  ctx.fillStyle   = '#fff';
  ctx.font        = 'bold 46px monospace';
  ctx.fillText(title, W / 2, H / 2 - 18);
  ctx.font        = '18px monospace';
  ctx.fillStyle   = 'rgba(255,255,255,0.65)';
  ctx.fillText(sub, W / 2, H / 2 + 22);
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  particles.forEach(p => p.draw());
  powerups.forEach(p => p.draw());
  asteroids.forEach(a => a.draw());
  bullets.forEach(b => b.draw());
  ship.draw();

  drawHUD();

  if (state === 'gameover')
    drawOverlay('GAME OVER', `PUNTAJE: ${score}   —   ESPACIO PARA REINICIAR`);
}

// ── Loop principal ────────────────────────────────────────────────────────────
let lastTime = null;

function loop(ts) {
  const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

initGame();
requestAnimationFrame(loop);
