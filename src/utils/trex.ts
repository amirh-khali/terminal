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
export const VIEW_HEIGHT = H;
export const DESKTOP_VIEW_WIDTH = W;
// Phones see half the world width, so everything is drawn twice as large.
export const PHONE_VIEW_WIDTH = 300;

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
const DINO_DEAD_HEAD = 2;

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
  units: { w: number; h: number }[];
  flap: number;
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

interface Game {
  stop: () => void;
  score: () => { score: number; hi: number };
}

export const startTrex = (
  canvas: HTMLCanvasElement,
  fgHex: string,
  bgHex: string,
  onExit: (score: number, hi: number) => void,
  surface: HTMLElement = canvas,
  viewWidth = W
): Game => {
  // A narrower view zooms in; world motion slows by the same factor so obstacles take as long to arrive.
  const pace = viewWidth / W;
  const ctx = canvas.getContext('2d')!;
  // Re-run on resize and rotation so the drawing stays crisp at any size and pixel ratio.
  const fit = () => {
    const scale = (canvas.clientWidth / viewWidth) * (window.devicePixelRatio || 1);
    canvas.width = Math.round(viewWidth * scale);
    canvas.height = Math.round(H * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = false;
  };
  fit();
  const isPhone = () => viewWidth < W;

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
      return;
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
  let dinoY = 0;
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
      obstacles.push({ kind: 'bird', x: viewWidth, y: tops[Math.floor(Math.random() * 3)], ...size, units: [], flap: 0 });
      return;
    }
    const large = Math.random() < 0.5;
    const maxCount = speed > 8 ? 3 : speed > 6.5 ? 2 : 1;
    const count = 1 + Math.floor(Math.random() * maxCount);
    const units = Array.from({ length: count }, () => (large ? { w: 24, h: 48 } : { w: 16, h: 34 }));
    const w = units.reduce((sum, u) => sum + u.w + 2, -2);
    const h = Math.max(...units.map((u) => u.h));
    obstacles.push({ kind: 'cactus', x: viewWidth, y: GROUND_Y - h, w, h, units, flap: 0 });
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
    groundOffset = (groundOffset + speed * pace * f) % 24;
    clouds.forEach((c) => (c.x -= 0.4 * f));
    clouds = clouds.filter((c) => c.x > -60);
    if (clouds.length < 3 && Math.random() < 0.005 * f) clouds.push({ x: viewWidth, y: rand(15, 70) });

    obstacles.forEach((o) => {
      o.x -= (o.kind === 'bird' ? speed + 0.8 : speed) * pace * f;
      if (o.kind === 'bird') o.flap += f;
    });
    obstacles = obstacles.filter((o) => o.x + o.w > 0);

    const lastObstacle = obstacles[obstacles.length - 1];
    const framesApart = Math.max(42, 110 - score * 0.06) * rand(0.8, 1.3);
    const gap = Math.max(framesApart * speed, 140) * pace;
    if (!lastObstacle || lastObstacle.x + lastObstacle.w < viewWidth - gap) spawnObstacle();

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
    ctx.fillRect(0, 0, viewWidth, H);
    ctx.fillStyle = fg;

    clouds.forEach(drawCloud);

    ctx.fillRect(0, GROUND_Y, viewWidth, 1);
    for (let x = -groundOffset; x < viewWidth; x += 24) {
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
    ctx.fillText(`HI ${pad(hi)}`, viewWidth - 70, 18);
    ctx.globalAlpha = 1;
    if (!flashing) ctx.fillText(pad(score), viewWidth - 12, 18);

    ctx.textAlign = 'center';
    if (state === 'waiting') {
      ctx.fillText(isPhone() ? 'Tap to start' : 'Press SPACE / ↑ to start  ·  ↓ to duck  ·  Esc to exit', viewWidth / 2, 60);
    } else if (state === 'over') {
      ctx.font = '16px CascadiaCode, monospace';
      ctx.fillText('G A M E   O V E R', viewWidth / 2, 60);
      ctx.font = '11px CascadiaCode, monospace';
      ctx.fillText(isPhone() ? 'Tap to play again' : 'SPACE to play again  ·  Esc to exit', viewWidth / 2, 82);
    }
  };

  const loop = (now: number) => {
    // rAF timestamps can be older than the performance.now() taken at start
    const f = Math.max(0, Math.min(now - last, 50)) / (1000 / 60);
    last = now;
    update(f);
    draw();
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
    if ((e.target as Element).closest?.('button')) return;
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
    window.removeEventListener('resize', fit);
    surface.removeEventListener('touchstart', touchStart);
    surface.removeEventListener('touchend', touchEnd);
    audio?.close().catch(() => undefined);
  };

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  window.addEventListener('resize', fit);
  surface.addEventListener('touchstart', touchStart, { passive: false });
  surface.addEventListener('touchend', touchEnd);
  raf = requestAnimationFrame(loop);

  return { stop, score: () => ({ score, hi }) };
};
