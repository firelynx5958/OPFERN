const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const hud = document.getElementById('hud');
const menuScreen = document.getElementById('menu');
const howtoScreen = document.getElementById('howto');
const btnBack = document.getElementById('btnBack');
const menuList = document.getElementById('menuList');
const deathScreen = document.getElementById('death');
const btnRetry = document.getElementById('btnRetry');
const levelCompleteScreen = document.getElementById('levelComplete');
const starsContainer = document.getElementById('stars');
const statsText = document.getElementById('statsText');
const btnNext = document.getElementById('btnNext');
const btnExit = document.getElementById('btnExit');
const btnMute = document.getElementById('btnMute');

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

const COLOR_BG = '#e6e6e6';
const COLOR_PLATFORM = '#8b5a2b';   
const COLOR_DOOR = '#2faa4b';       
const COLOR_TEXT = '#111';

const bgImage = new Image();
bgImage.src = 'assets/bg.svg';
const playerImage = new Image();
playerImage.src = 'assets/player.svg';
const heartImage = new Image();
heartImage.src = 'assets/heart.svg';
const doorImage = new Image();
doorImage.src = 'assets/door.svg';

const player = {
  x: 50,
  y: HEIGHT - 120,
  w: 28,
  h: 28,
  vx: 0,
  vy: 0,
  speed: 2.6,
  jumpStrength: 7.2,
  onGround: false,
  facing: 1, 
  hp: 5,
  alive: true,
  won: false
};

const GRAVITY = 0.35;
const DRAG = 0.85;
const MAX_FALL = 12;

const keys = new Set();
window.addEventListener('keydown', (e) => {
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault();
  keys.add(e.key.toLowerCase());
  if (e.key === ' ') trySpawnPlatform();
  if ((e.key === 'r' || e.key === 'R') && (gameOver || player.won)) reset();
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

const groundY = HEIGHT - 40;
let levelIndex = 0;
const levels = [
  {
    platforms: [
      { x: 0, y: groundY, w: WIDTH, h: 40 },
      { x: 220, y: groundY - 90, w: 120, h: 18 },
      { x: 420, y: groundY - 150, w: 110, h: 18 },
      { x: 620, y: groundY - 210, w: 100, h: 18 },
      { x: 760, y: groundY - 100, w: 90, h: 18 },
    ],
    door: { x: WIDTH - 60, y: groundY - 260 },
  },
  // Level 2
  {
    platforms: [
      { x: 0, y: groundY, w: WIDTH, h: 40 },
      { x: 260, y: groundY - 120, w: 90, h: 18 },
      { x: 480, y: groundY - 200, w: 90, h: 18 },
      { x: 680, y: groundY - 260, w: 80, h: 18 },
    ],
    door: { x: WIDTH - 70, y: groundY - 320 },
  },
  // Level 3
  {
    platforms: [
      { x: 0, y: groundY, w: WIDTH, h: 40 },
      { x: 150, y: groundY - 80, w: 80, h: 18 },
      { x: 320, y: groundY - 140, w: 80, h: 18 },
      { x: 500, y: groundY - 200, w: 80, h: 18 },
      { x: 680, y: groundY - 260, w: 80, h: 18 },
    ],
    door: { x: WIDTH - 80, y: groundY - 340 },
  },
  // Level 4
  {
    platforms: [
      { x: 0, y: groundY, w: WIDTH, h: 40 },
      { x: 360, y: groundY - 120, w: 70, h: 18 },
      { x: 520, y: groundY - 200, w: 70, h: 18 },
    ],
    door: { x: WIDTH - 90, y: groundY - 360 },
  },
  // Level 5
  {
    platforms: [
      { x: 0, y: groundY, w: WIDTH, h: 40 },
      { x: 240, y: groundY - 140, w: 70, h: 18 },
      { x: 420, y: groundY - 240, w: 70, h: 18 },
      { x: 600, y: groundY - 320, w: 70, h: 18 },
    ],
    door: { x: WIDTH - 100, y: groundY - 420 },
  },
];

let platforms = [];
let door = { x: 0, y: 0, w: 36, h: 60 };

function loadLevel(i) {
  const lvl = levels[i];
  platforms = lvl.platforms.map(p => ({ x: p.x, y: p.y, w: p.w, h: p.h, temporary: false, expiresAt: 0 }));
  door.x = lvl.door.x;
  door.y = lvl.door.y;
  door.w = 36; door.h = 60;
}

const tempPlatforms = [];
const TEMP_PLATFORM_W = 56;
const TEMP_PLATFORM_H = 14;
const TEMP_LIFETIME_MS = 2600;
const SPAWN_COOLDOWN_MS = 220;
let lastSpawnAt = 0;
let heartsUsedThisLevel = 0;

let audioCtx = null;
let isMuted = false;
function initAudio() {
  if (audioCtx) return;
  try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch {}
}
function playBeep(freq, durationMs, type = 'sine', gain = 0.08) {
  if (!audioCtx || isMuted) return;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.value = gain;
  o.connect(g); g.connect(audioCtx.destination);
  o.start();
  g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + durationMs / 1000);
  o.stop(audioCtx.currentTime + durationMs / 1000);
}
function sfxJump() { playBeep(620, 120, 'triangle', 0.06); }
function sfxSacrifice() { playBeep(180, 90, 'sawtooth', 0.07); }
function sfxWin() { playBeep(740, 120, 'square', 0.06); setTimeout(()=>playBeep(880,120,'square',0.06),120); }
function sfxDeath() { playBeep(160, 220, 'sine', 0.07); }
function sfxMenu() { playBeep(520, 80, 'square', 0.05); }

let gameOver = false;

function reset() {
  player.x = 50;
  player.y = HEIGHT - 120;
  player.vx = 0;
  player.vy = 0;
  player.onGround = false;
  player.facing = 1;
  player.hp = 5;
  player.alive = true;
  player.won = false;
  tempPlatforms.length = 0;
  lastSpawnAt = 0;
  gameOver = false;
  loadLevel(levelIndex);
  heartsUsedThisLevel = 0;
}

function aabbIntersect(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function trySpawnPlatform() {
  if (!player.alive || player.won || gameOver) return;
  const now = performance.now();
  if (now - lastSpawnAt < SPAWN_COOLDOWN_MS) return;

  initAudio(); sfxSacrifice();
  player.hp -= 1;
  heartsUsedThisLevel += 1;
  lastSpawnAt = now;

  if (player.hp <= 0) {
    gameOver = true;
    player.alive = false;
    showMenu = true;
    showScreen(deathScreen);
  }

  const offsetX = player.facing > 0 ? player.w + 8 : -TEMP_PLATFORM_W - 8;
  const spawn = {
    x: Math.round(player.x + offsetX),
    y: Math.round(player.y + player.h + 6),
    w: TEMP_PLATFORM_W,
    h: TEMP_PLATFORM_H,
    temporary: true,
    expiresAt: now + TEMP_LIFETIME_MS
  };

  spawn.x = Math.max(0, Math.min(WIDTH - spawn.w, spawn.x));

  if (aabbIntersect(spawn, door)) {
    spawn.y = door.y - spawn.h - 2;
  }

  tempPlatforms.push(spawn);
}

function handleInput() {
  const left = keys.has('arrowleft') || keys.has('a');
  const right = keys.has('arrowright') || keys.has('d');
  const up = keys.has('arrowup') || keys.has('w');

  if (left && !right) {
    player.vx -= player.speed;
    player.facing = -1;
  } else if (right && !left) {
    player.vx += player.speed;
    player.facing = 1;
  } else {
    player.vx *= DRAG;
  }

  if (up && player.onGround) {
    initAudio(); sfxJump();
    player.vy = -player.jumpStrength;
    player.onGround = false;
  }
}

function applyPhysics() {
  player.vy += GRAVITY;
  if (player.vy > MAX_FALL) player.vy = MAX_FALL;

  player.x += player.vx * 0.6;

  for (const p of platforms.concat(tempPlatforms)) {
    if (aabbIntersect(player, p)) {
      if (player.vx > 0) {
        player.x = p.x - player.w;
      } else if (player.vx < 0) {
        player.x = p.x + p.w;
      }
      player.vx = 0;
    }
  }

  player.y += player.vy;

  let grounded = false;

  for (const p of platforms.concat(tempPlatforms)) {
    if (aabbIntersect(player, p)) {
      if (player.vy > 0) {
      
        player.y = p.y - player.h;
        player.vy = 0;
        grounded = true;
      } else if (player.vy < 0) {
    
        player.y = p.y + p.h;
        player.vy = 0;
      }
    }
  }

  player.onGround = grounded;

  
  if (player.y > HEIGHT + 50) {
    gameOver = true;
    player.alive = false;
    showMenu = true;
    showScreen(deathScreen);
    initAudio(); sfxDeath();
  }
}

function updateTemporaryPlatforms(now) {
  for (let i = tempPlatforms.length - 1; i >= 0; i--) {
    if (now >= tempPlatforms[i].expiresAt) {
      tempPlatforms.splice(i, 1);
    }
  }
}

function checkWin() {
  if (!player.alive || gameOver) return;
  const playerBox = { x: player.x, y: player.y, w: player.w, h: player.h };
  if (aabbIntersect(playerBox, door) && player.hp >= 1) {
    player.won = true;
    showMenu = true;
    initAudio(); sfxWin();
    const stars = computeStars(heartsUsedThisLevel);
    renderStars(stars);
    if (statsText) statsText.textContent = `Hearts used: ${heartsUsedThisLevel}  |  Stars: ${stars}/3`;
    showScreen(levelCompleteScreen);
  }
}

function draw() {
  ctx.fillStyle = COLOR_BG;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  if (bgImage.complete) {
    ctx.drawImage(bgImage, 0, 0, WIDTH, HEIGHT);
  } else {
    bgImage.onload = () => ctx.drawImage(bgImage, 0, 0, WIDTH, HEIGHT);
  }

  for (const p of platforms) {
    drawPlatform(p.x, p.y, p.w, p.h, '#8b5a2b', '#6f4522');
  }
  for (const p of tempPlatforms) {
    drawPlatform(p.x, p.y, p.w, p.h, '#9a6432', '#7d4e27');
  }

  if (doorImage.complete) {
    ctx.drawImage(doorImage, door.x, door.y, door.w, door.h);
  } else {
    doorImage.onload = () => ctx.drawImage(doorImage, door.x, door.y, door.w, door.h);
  }

      if (playerImage.complete) {
        ctx.drawImage(playerImage, Math.round(player.x), Math.round(player.y), player.w, player.h);
      } else {
        playerImage.onload = () => ctx.drawImage(playerImage, Math.round(player.x), Math.round(player.y), player.w, player.h);
      }

  hud.textContent = '';

      const heartsToDraw = Math.max(0, player.hp);
      const heartSize = 18;
      const spacing = 6;
      for (let i = 0; i < heartsToDraw; i++) {
        const hx = 10 + i * (heartSize + spacing);
        const hy = 10;
        if (heartImage.complete) {
          ctx.drawImage(heartImage, hx, hy, heartSize, heartSize);
        } else {
          heartImage.onload = () => ctx.drawImage(heartImage, hx, hy, heartSize, heartSize);
        }
      }

  if (gameOver) {
    drawBanner('You sacrificed too much...');
  } else if (player.won) {
    drawBanner('You escaped with life to spare! You Win (R to restart)');
  }
}

function drawBanner(text) {
  const padding = 14;
  ctx.font = '20px system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif';
  const textWidth = ctx.measureText(text).width;
  const bw = textWidth + padding * 2;
  const bh = 44;
  const bx = (WIDTH - bw) / 2;
  const by = 40;

  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = '#bbb';
  ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);

  ctx.fillStyle = '#111';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, WIDTH / 2, by + bh / 2);
}

function drawPlatform(x, y, w, h, fill, stroke) {
  // top bevel
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(x, y, w, 3);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(x, y + h - 3, w, 3);
  ctx.strokeStyle = stroke;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

let lastTime = performance.now();
let showMenu = true;

function loop(now) {
  const dt = Math.min(33, now - lastTime);
  lastTime = now;

  if (!showMenu && !player.won && !gameOver) {
    handleInput();
    applyPhysics();
    updateTemporaryPlatforms(now);
    checkWin();
  }

  draw();
  requestAnimationFrame(loop);
}

function showScreen(el) {
  for (const s of [menuScreen, howtoScreen, deathScreen, levelCompleteScreen]) {
    if (!s) continue;
    s.classList.remove('visible');
  }
  if (el) el.classList.add('visible');
}

function activateMenu(action) {
  if (action === 'play') {
    showMenu = false;
    showScreen(null);
    reset();
  } else if (action === 'how') {
    showScreen(howtoScreen);
  } else if (action === 'exit') {
    showScreen(menuScreen);
  }
}

if (menuList) {
  menuList.addEventListener('click', (e) => {
    const li = e.target.closest('.menu-item');
    if (!li) return;
    activateMenu(li.dataset.action);
  });
}

let menuIdx = 0;
function updateMenuActive() {
  if (!menuList) return;
  const items = [...menuList.querySelectorAll('.menu-item')];
  items.forEach((el, i) => el.classList.toggle('active', i === menuIdx));
}
window.addEventListener('keydown', (e) => {
  if (!showMenu || !menuList) return;
  const items = [...menuList.querySelectorAll('.menu-item')];
  if (e.key === 'ArrowDown') { menuIdx = (menuIdx + 1) % items.length; updateMenuActive(); }
  if (e.key === 'ArrowUp') { menuIdx = (menuIdx - 1 + items.length) % items.length; updateMenuActive(); }
  if (e.key === 'Enter') { activateMenu(items[menuIdx].dataset.action); }
});
if (btnBack) btnBack.addEventListener('click', () => {
  showScreen(menuScreen);
});
if (btnRetry) btnRetry.addEventListener('click', () => {
  reset();
  showMenu = false;
  showScreen(null);
});

function computeStars(hearts) {
  if (hearts <= 1) return 3;
  if (hearts <= 3) return 2;
  return 1;
}
function renderStars(count) {
  if (!starsContainer) return;
  starsContainer.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const img = new Image();
    img.src = 'assets/star.svg';
    img.width = 28; img.height = 28;
    img.style.opacity = i < count ? '1' : '0.25';
    starsContainer.appendChild(img);
  }
}
if (btnNext) btnNext.addEventListener('click', () => {
  if (levelIndex < levels.length - 1) {
    levelIndex += 1;
    player.won = false;
    heartsUsedThisLevel = 0;
    showMenu = false;
    reset();
    showScreen(null);
  } else {
    levelIndex = 0;
    heartsUsedThisLevel = 0;
    player.won = false;
    showMenu = true;
    showScreen(menuScreen);
  }
});
if (btnExit) btnExit.addEventListener('click', () => {
  heartsUsedThisLevel = 0;
  player.won = false;
  showMenu = true;
  showScreen(menuScreen);
});

showScreen(menuScreen);
loadLevel(levelIndex);
requestAnimationFrame(loop);