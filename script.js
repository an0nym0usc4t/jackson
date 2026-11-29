const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const statusText = document.getElementById('status');

// Game Physics & Camera
const gravity = 0.6;
let cameraX = 0;
let currentStage = 1;
let gameWon = false;

// Player Object
const player = {
  x: 50,
  y: 300,
  width: 30,
  height: 30,
  vx: 0,
  vy: 0,
  speed: 5,
  jumpPower: -12,
  grounded: false,
  color: '#ffdd59',
  spawnX: 50,
  spawnY: 300
};

// Keyboard Input Tracking
const keys = {};
window.addEventListener('keydown', (e) => keys[e.code] = true);
window.addEventListener('keyup', (e) => keys[e.code] = false);

// Level Design: Types -> 'normal', 'lava', 'checkpoint', 'moving', 'goal'
const platforms = [
  // Stage 1: Basic Jumps & Lava
  { x: 0, y: 380, w: 250, h: 70, type: 'normal' },
  { x: 320, y: 340, w: 120, h: 20, type: 'normal' },
  { x: 500, y: 290, w: 120, h: 20, type: 'normal' },
  { x: 650, y: 380, w: 200, h: 70, type: 'normal' },
  { x: 720, y: 365, w: 60, h: 15, type: 'lava' }, // Lava kill-brick on platform
  
  // Checkpoint 1
  { x: 920, y: 350, w: 120, h: 100, type: 'checkpoint', stage: 2 },

  // Stage 2: Moving Platform & Lava Pit
  { x: 1120, y: 320, w: 100, h: 20, type: 'moving', startX: 1120, range: 150, speed: 2, dir: 1 },
  { x: 1420, y: 280, w: 100, h: 20, type: 'normal' },
  { x: 1580, y: 230, w: 40, h: 20, type: 'lava' },
  { x: 1680, y: 230, w: 100, h: 20, type: 'normal' },

  // Checkpoint 2
  { x: 1850, y: 250, w: 120, h: 200, type: 'checkpoint', stage: 3 },

  // Stage 3: Precision Jumps
  { x: 2050, y: 210, w: 70, h: 20, type: 'normal' },
  { x: 2190, y: 170, w: 70, h: 20, type: 'normal' },
  { x: 2330, y: 220, w: 70, h: 20, type: 'normal' },

  // Finish Line
  { x: 2480, y: 200, w: 150, h: 250, type: 'goal' }
];

function respawn() {
  player.x = player.spawnX;
  player.y = player.spawnY;
  player.vx = 0;
  player.vy = 0;
}

function update() {
  if (gameWon) return;

  // Horizontal Movement
  if (keys['ArrowLeft'] || keys['KeyA']) {
    player.vx = -player.speed;
  } else if (keys['ArrowRight'] || keys['KeyD']) {
    player.vx = player.speed;
  } else {
    player.vx = 0;
  }

  // Jumping
  if ((keys['Space'] || keys['ArrowUp'] || keys['KeyW']) && player.grounded) {
    player.vy = player.jumpPower;
    player.grounded = false;
  }

  // Apply Gravity & Velocity
  player.vy += gravity;
  player.x += player.vx;
  player.y += player.vy;
  player.grounded = false;

  // Update Moving Platforms & Check Collisions
  for (let p of platforms) {
    if (p.type === 'moving') {
      p.x += p.speed * p.dir;
      if (p.x > p.startX + p.range || p.x < p.startX) {
        p.dir *= -1;
      }
    }

    // AABB Collision Detection
    if (
      player.x < p.x + p.w &&
      player.x + player.width > p.x &&
      player.y < p.y + p.h &&
      player.y + player.height > p.y
    ) {
      // Handle Hazards
      if (p.type === 'lava') {
        respawn();
        return;
      }

      // Handle Goal
      if (p.type === 'goal') {
        gameWon = true;
        statusText.innerText = "🎉 YOU BEAT THE OBBY! Refresh to play again.";
      }

      // Solid Landing (Top Collision)
      if (player.vy > 0 && player.y + player.height - player.vy <= p.y + 10) {
        player.y = p.y - player.height;
        player.vy = 0;
        player.grounded = true;

        // Carry player on moving platform
        if (p.type === 'moving') {
          player.x += p.speed * p.dir;
        }

        // Activate Checkpoint
        if (p.type === 'checkpoint' && currentStage < p.stage) {
          currentStage = p.stage;
          player.spawnX = p.x + p.w / 2 - player.width / 2;
          player.spawnY = p.y - player.height - 5;
          statusText.innerText = `Stage: ${currentStage} (Checkpoint Reached!)`;
        }
      }
    }
  }

  // Void Fall Check
  if (player.y > canvas.height + 100) {
    respawn();
  }

  // Smooth Camera Follow
  cameraX = player.x - 200;
  if (cameraX < 0) cameraX = 0;
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.translate(-cameraX, 0);

  // Draw Platforms
  for (let p of platforms) {
    if (p.type === 'normal') ctx.fillStyle = '#2ed573';
    else if (p.type === 'lava') ctx.fillStyle = '#ff3f34';
    else if (p.type === 'checkpoint') ctx.fillStyle = '#ffa801';
    else if (p.type === 'moving') ctx.fillStyle = '#3c40c6';
    else if (p.type === 'goal') ctx.fillStyle = '#0be881';

    ctx.fillRect(p.x, p.y, p.w, p.h);

    // Draw Checkpoint / Goal Labels
    if (p.type === 'checkpoint') {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(`STAGE ${p.stage}`, p.x + 25, p.y - 10);
    } else if (p.type === 'goal') {
      ctx.fillStyle = '#1e272e';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('FINISH', p.x + 42, p.y + 30);
    }
  }

  // Draw Player
  ctx.fillStyle = player.color;
  ctx.fillRect(player.x, player.y, player.width, player.height);
  
  // Player Eyes (to show direction)
  ctx.fillStyle = '#1e272e';
  ctx.fillRect(player.x + 18, player.y + 8, 5, 5);

  ctx.restore();
}

function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

// Start Game
gameLoop();
