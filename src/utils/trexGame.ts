// Endless-runner mini game for the `trex` command, drawn on a canvas with original pixel art.

const W = 600;
const H = 160;
const GROUND_Y = 136;
const PIXEL = 2;
const DINO_X = 40;

const GRAVITY = 0.6;
const JUMP_VELOCITY = -10;
const MIN_JUMP_VELOCITY = -4;
const START_SPEED = 6;
const MAX_SPEED = 13;
const ACCELERATION = 0.001;
const BIRD_MIN_SCORE = 450;
const NIGHT_EVERY = 700;
const HI_KEY = 'trex-hi';

type Sprite = string[];

const DINO_BODY: Sprite = [
  '           ######  ',
  '          ## ######',
  '          #########',
  '          #########',
  '          #####    ',
  '          ######## ',
  '#        #####     ',
  '#      #######     ',
  '##    ########     ',
  '###  #########     ',
  '############ #     ',
  ' ##########        ',
  '  ########         ',
  '   ######          ',
  '    ####           ',
];
const DINO_LEGS: Sprite[] = [
  ['    ## #           ', '    #  ##          ', '    ##             '],
  ['    #  ##          ', '    ##  #          ', '        ##         '],
];
const DINO_STAND_LEGS: Sprite = ['    #  #           ', '    #  #           ', '    ## ##          '];
const DINO_DEAD_HEAD = 2; // row index where the eye becomes an X

const DUCK_BODY: Sprite = [
  '                  ########  ',
  '#     ############# ####### ',
  '##################### ######',
  ' ######################     ',
  '  ##############   #######  ',
  '   ############             ',
];
const DUCK_LEGS: Sprite[] = [
  ['    ## #                    ', '    #  ##                   '],
  ['    #  ##                   ', '    ##  #                   '],
];

const BIRD: Sprite[] = [
  [
    '     #             ',
    '     ##            ',
    '     ###           ',
    '   # ####          ',
    '  ## #####         ',
    ' ###########       ',
    '################## ',
    '      ##########   ',
    '        ######     ',
  ],
  [
    '   #               ',
    '  ##               ',
    ' ###########       ',
    '################## ',
    '      ##########   ',
    '        ######     ',
    '        #####      ',
    '        ####       ',
    '        ###        ',
  ],
];

const spriteSize = (sprite: Sprite) => ({ w: sprite[0].length * PIXEL, h: sprite.length * PIXEL });

interface Obstacle {
  kind: 'cactus' | 'bird';
  x: number;
  y: number;
  w: number;
  h: number;
  units?: { w: number; h: number }[];
  flap?: number;
}

interface Cloud {
  x: number;
  y: number;
}

const hexToRgb = (hex: string) => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return m ? [1, 2, 3].map((i) => parseInt(m[i], 16)) : [255, 255, 255];
};

const mix = (a: string, b: string, t: number) => {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const c = (x: number, y: number) => Math.round(x + (y - x) * t);
  return `rgb(${c(ar, br)}, ${c(ag, bg)}, ${c(ab, bb)})`;
};

const rand = (min: number, max: number) => min + Math.random() * (max - min);

const startTrex = (
  canvas: HTMLCanvasElement,
  fgHex: string,
  bgHex: string,
  onExit: (score: number, hi: number) => void,
): (() => void) => {
  // Render at the canvas' on-screen size so the pixel art stays crisp when scaled up.
  const scale = (canvas.clientWidth / W) * (window.devicePixelRatio || 1);
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = false;

  let audio: AudioContext | null = null;
  const beep = (freq: number, duration: number, type: OscillatorType = 'square', delay = 0) => {
    try {
      audio = audio || new AudioContext();
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime + delay;
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.05, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain).connect(audio.destination);
      osc.start(start);
      osc.stop(start + duration);
    } catch {
      // Audio is optional; ignore browsers that block it.
    }
  };

  let hi = Number(localStorage.getItem(HI_KEY)) || 0;
  let state: 'waiting' | 'running' | 'over' = 'waiting';
  let overAt = 0;
  let speed = START_SPEED;
  let distance = 0;
  let score = 0;
  let flashUntil = 0;
  let night = 0;
  let dinoY = 0; // height above ground
  let velocity = 0;
  let jumpHeld = false;
  let duckHeld = false;
  let legTick = 0;
  let groundOffset = 0;
  let obstacles: Obstacle[] = [];
  let clouds: Cloud[] = [{ x: 200, y: 30 }, { x: 450, y: 55 }];
  let raf = 0;
  let last = performance.now();

  const reset = () => {
    speed = START_SPEED;
    distance = 0;
    score = 0;
    dinoY = 0;
    velocity = 0;
    obstacles = [];
    night = 0;
    state = 'running';
  };

  const onGround = () => dinoY <= 0;
  const isDucking = () => duckHeld && onGround() && state === 'running';

  const jump = () => {
    if (state === 'waiting') {
      reset();
    } else if (state === 'over') {
      if (performance.now() - overAt < 400) return;
      reset();
    }
    if (onGround()) {
      velocity = JUMP_VELOCITY;
      beep(520, 0.06);
    }
  };

  const spawnObstacle = () => {
    if (score >= BIRD_MIN_SCORE && Math.random() < 0.3) {
      const size = spriteSize(BIRD[0]);
      const tops = [GROUND_Y - 36, GROUND_Y - 58, GROUND_Y - 84];
      obstacles.push({ kind: 'bird', x: W, y: tops[Math.floor(Math.random() * 3)], ...size, flap: 0 });
      return;
    }
    const large = Math.random() < 0.5;
    const maxCount = speed > 8 ? 3 : speed > 6.5 ? 2 : 1;
    const count = 1 + Math.floor(Math.random() * maxCount);
    const units = Array.from({ length: count }, () =>
      large ? { w: 24, h: 48 } : { w: 16, h: 34 },
    );
    const w = units.reduce((sum, u) => sum + u.w + 2, -2);
    const h = Math.max(...units.map((u) => u.h));
    obstacles.push({ kind: 'cactus', x: W, y: GROUND_Y - h, w, h, units });
  };

  const dinoBox = () => {
    if (isDucking()) {
      const { w, h } = spriteSize(DUCK_BODY);
      return { x: DINO_X, y: GROUND_Y - h - 4, w, h: h + 4 };
    }
    const w = DINO_BODY[0].length * PIXEL;
    const h = (DINO_BODY.length + 3) * PIXEL;
    return { x: DINO_X, y: GROUND_Y - h - dinoY, w, h };
  };

  const collides = (o: Obstacle) => {
    const d = dinoBox();
    const inset = 6;
    return (
      d.x + inset < o.x + o.w - 2 &&
      d.x + d.w - inset > o.x + 2 &&
      d.y + inset < o.y + o.h &&
      d.y + d.h - 2 > o.y + 2
    );
  };

  const update = (f: number) => {
    if (state !== 'running') return;

    speed = Math.min(MAX_SPEED, speed + ACCELERATION * f);
    distance += speed * f;
    const newScore = Math.floor(distance * 0.025);
    if (Math.floor(newScore / 100) > Math.floor(score / 100)) {
      flashUntil = performance.now() + 800;
      beep(880, 0.08);
      beep(1320, 0.1, 'square', 0.09);
    }
    score = newScore;

    if (!onGround() || velocity < 0) {
      if (!jumpHeld && velocity < MIN_JUMP_VELOCITY) velocity = MIN_JUMP_VELOCITY;
      velocity += GRAVITY * (duckHeld ? 3 : 1) * f;
      dinoY -= velocity * f;
      if (dinoY <= 0) {
        dinoY = 0;
        velocity = 0;
      }
    }

    legTick += f;
    groundOffset = (groundOffset + speed * f) % 24;
    clouds.forEach((c) => (c.x -= 0.4 * f));
    clouds = clouds.filter((c) => c.x > -60);
    if (clouds.length < 3 && Math.random() < 0.005 * f) clouds.push({ x: W, y: rand(15, 70) });

    obstacles.forEach((o) => {
      o.x -= (o.kind === 'bird' ? speed + 0.8 : speed) * f;
      if (o.kind === 'bird') o.flap += f;
    });
    obstacles = obstacles.filter((o) => o.x + o.w > 0);

    const lastObstacle = obstacles[obstacles.length - 1];
    // Time between obstacles shrinks as the score grows: ~1.8s apart at first, ~0.7s late game.
    const framesApart = Math.max(42, 110 - score * 0.06) * rand(0.8, 1.3);
    const gap = Math.max(framesApart * speed, 140);
    if (!lastObstacle || lastObstacle.x + lastObstacle.w < W - gap) spawnObstacle();

    const targetNight = Math.floor(score / NIGHT_EVERY) % 2;
    night += Math.sign(targetNight - night) * Math.min(Math.abs(targetNight - night), 0.02 * f);

    if (obstacles.some(collides)) {
      state = 'over';
      overAt = performance.now();
      beep(140, 0.3, 'sawtooth');
      if (score > hi) {
        hi = score;
        localStorage.setItem(HI_KEY, String(hi));
      }
    }
  };

  const drawSprite = (sprite: Sprite, x: number, y: number, rowOffset = 0) => {
    sprite.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) {
        if (row[c] === '#') ctx.fillRect(x + c * PIXEL, y + (r + rowOffset) * PIXEL, PIXEL, PIXEL);
      }
    });
  };

  const drawCactus = (o: Obstacle) => {
    let x = o.x;
    o.units.forEach(({ w, h }) => {
      const trunk = Math.round(w * 0.4);
      const tx = x + (w - trunk) / 2;
      const top = GROUND_Y - h;
      ctx.fillRect(tx, top, trunk, h);
      ctx.fillRect(x, top + h * 0.3, 3, h * 0.3);
      ctx.fillRect(x, top + h * 0.55, tx - x, 3);
      ctx.fillRect(x + w - 3, top + h * 0.2, 3, h * 0.3);
      ctx.fillRect(tx + trunk, top + h * 0.45, x + w - tx - trunk, 3);
      x += w + 2;
    });
  };

  const drawDino = () => {
    const legFrame = Math.floor(legTick / 6) % 2;
    if (isDucking()) {
      const { h } = spriteSize(DUCK_BODY);
      const y = GROUND_Y - h - 4;
      drawSprite(DUCK_BODY, DINO_X, y);
      drawSprite(DUCK_LEGS[legFrame], DINO_X, y, DUCK_BODY.length);
      return;
    }
    const y = GROUND_Y - (DINO_BODY.length + 3) * PIXEL - dinoY;
    drawSprite(DINO_BODY, DINO_X, y);
    const legs = state === 'running' && onGround() ? DINO_LEGS[legFrame] : DINO_STAND_LEGS;
    drawSprite(legs, DINO_X, y, DINO_BODY.length);
    if (state === 'over') {
      // Cross out the eye.
      const eyeX = DINO_X + 12 * PIXEL;
      const eyeY = y + (DINO_DEAD_HEAD - 1) * PIXEL;
      ctx.clearRect(eyeX - PIXEL, eyeY - PIXEL, PIXEL * 3, PIXEL * 3);
      ctx.fillStyle = mix(bgHex, fgHex, night);
      ctx.fillRect(eyeX - PIXEL, eyeY - PIXEL, PIXEL * 3, PIXEL * 3);
      ctx.fillStyle = mix(fgHex, bgHex, night);
      ctx.fillRect(eyeX - PIXEL, eyeY - PIXEL, PIXEL, PIXEL);
      ctx.fillRect(eyeX + PIXEL, eyeY - PIXEL, PIXEL, PIXEL);
      ctx.fillRect(eyeX, eyeY, PIXEL, PIXEL);
      ctx.fillRect(eyeX - PIXEL, eyeY + PIXEL, PIXEL, PIXEL);
      ctx.fillRect(eyeX + PIXEL, eyeY + PIXEL, PIXEL, PIXEL);
    }
  };

  const drawCloud = (c: Cloud) => {
    ctx.globalAlpha = 0.35;
    ctx.fillRect(c.x + 8, c.y, 24, 2);
    ctx.fillRect(c.x + 4, c.y + 2, 4, 2);
    ctx.fillRect(c.x + 32, c.y + 2, 6, 2);
    ctx.fillRect(c.x, c.y + 4, 4, 6);
    ctx.fillRect(c.x + 38, c.y + 4, 4, 6);
    ctx.fillRect(c.x, c.y + 10, 42, 2);
    ctx.globalAlpha = 1;
  };

  const pad = (n: number) => String(n).padStart(5, '0');

  const draw = () => {
    const fg = mix(fgHex, bgHex, night);
    const bg = mix(bgHex, fgHex, night);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = fg;

    clouds.forEach(drawCloud);

    ctx.fillRect(0, GROUND_Y, W, 1);
    for (let x = -groundOffset; x < W; x += 24) {
      ctx.fillRect(x + 3, GROUND_Y + 4, 2, 1);
      ctx.fillRect(x + 14, GROUND_Y + 7, 3, 1);
    }

    obstacles.forEach((o) => {
      if (o.kind === 'cactus') drawCactus(o);
      else drawSprite(BIRD[Math.floor(o.flap / 10) % 2], o.x, o.y);
    });
    drawDino();

    ctx.font = '12px CascadiaCode, monospace';
    ctx.textAlign = 'right';
    const flashing = performance.now() < flashUntil && Math.floor(performance.now() / 150) % 2 === 0;
    ctx.globalAlpha = 0.6;
    ctx.fillText(`HI ${pad(hi)}`, W - 70, 18);
    ctx.globalAlpha = 1;
    if (!flashing) ctx.fillText(pad(score), W - 12, 18);

    ctx.textAlign = 'center';
    if (state === 'waiting') {
      ctx.fillText('Press SPACE / ↑ or tap to start  ·  ↓ to duck  ·  Esc to close', W / 2, 60);
    } else if (state === 'over') {
      ctx.font = '16px CascadiaCode, monospace';
      ctx.fillText('G A M E   O V E R', W / 2, 60);
      ctx.font = '11px CascadiaCode, monospace';
      ctx.fillText('SPACE / tap to restart  ·  Esc to close', W / 2, 82);
    }
  };

  const loop = (now: number) => {
    const f = Math.min(now - last, 50) / (1000 / 60);
    last = now;
    update(f);
    draw();
    canvas.dispatchEvent(new CustomEvent('trex-score', { detail: { score, hi } }));
    raf = requestAnimationFrame(loop);
  };

  const keyDown = (e: KeyboardEvent) => {
    if ((e.ctrlKey && e.key.toLowerCase() === 'x') || e.key === 'Escape') {
      e.preventDefault();
      stop();
      onExit(score, hi);
      return;
    }
    if (e.code === 'Space' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!jumpHeld) jump();
      jumpHeld = true;
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      duckHeld = true;
    }
  };
  const keyUp = (e: KeyboardEvent) => {
    if (e.code === 'Space' || e.key === 'ArrowUp') jumpHeld = false;
    if (e.key === 'ArrowDown') duckHeld = false;
  };
  const touchStart = (e: TouchEvent) => {
    e.preventDefault();
    jumpHeld = true;
    jump();
  };
  const touchEnd = () => {
    jumpHeld = false;
  };

  const stop = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', keyDown);
    window.removeEventListener('keyup', keyUp);
    canvas.removeEventListener('touchstart', touchStart);
    canvas.removeEventListener('touchend', touchEnd);
    audio?.close().catch(() => undefined);
  };

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('touchstart', touchStart, { passive: false });
  canvas.addEventListener('touchend', touchEnd);
  raf = requestAnimationFrame(loop);

  return stop;
};

// Opens the game in a centered window over the terminal; closes on ×, Esc, Ctrl+X or a click outside.
export const openTrexWindow = (
  fgHex: string,
  bgHex: string,
  onExit: (score: number, hi: number) => void,
): (() => void) => {
  const overlay = document.createElement('div');
  overlay.style.cssText =
    'position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.65);';
  const panel = document.createElement('div');
  panel.style.cssText = `position:relative;width:min(92vw,1100px);padding:36px 16px 16px;background:${bgHex};border:1px solid ${fgHex};border-radius:8px;box-shadow:0 10px 40px rgba(0,0,0,.6);`;
  const close = document.createElement('button');
  close.textContent = '×';
  close.setAttribute('aria-label', 'Close game');
  close.style.cssText = `position:absolute;top:4px;right:10px;background:none;border:0;color:${fgHex};font-size:24px;line-height:1;cursor:pointer;`;
  const title = document.createElement('div');
  title.textContent = 'trex';
  title.style.cssText = `position:absolute;top:10px;left:16px;color:${fgHex};font-size:12px;opacity:.7;`;
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'display:block;width:100%;aspect-ratio:600/160;touch-action:none;';
  panel.append(title, close, canvas);
  overlay.append(panel);
  document.body.append(overlay);

  let finished = false;
  let stopGame: () => void = () => undefined;
  const finish = (score: number, hi: number) => {
    if (finished) return;
    finished = true;
    stopGame();
    overlay.remove();
    onExit(score, hi);
  };
  let latest = { score: 0, hi: 0 };
  stopGame = startTrex(canvas, fgHex, bgHex, (score, hi) => finish(score, hi));
  const track = (score: number, hi: number) => (latest = { score, hi });
  canvas.addEventListener('trex-score', (e: CustomEvent) => track(e.detail.score, e.detail.hi));
  close.addEventListener('click', () => finish(latest.score, latest.hi));
  overlay.addEventListener('pointerdown', (e) => {
    if (e.target === overlay) finish(latest.score, latest.hi);
  });

  return () => finish(latest.score, latest.hi);
};
