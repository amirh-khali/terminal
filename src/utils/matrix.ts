const GLYPHS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789{}<>/=+*';
const SIZE = 16;
const REVEAL_AFTER = 3500;
const FADE_IN = 1500;

export const openMatrix = (
  color: string,
  background: string,
  title: string,
  onExit: () => void = () => {}
): (() => void) => {
  const previousFocus = document.activeElement as HTMLElement | null;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-label', `${title}. Press any key to close.`);
  // jsdom drops the whole cssText when cursor follows background, so keep background last
  canvas.style.cssText = `position:fixed;inset:0;z-index:1000;width:100vw;height:100vh;cursor:pointer;background:${background};`;
  document.body.append(canvas);
  previousFocus?.blur();

  const dpr = window.devicePixelRatio || 1;
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(dpr, dpr);

  const drops = Array.from({ length: Math.ceil(width / SIZE) }, () => Math.random() * -50);
  const started = performance.now();
  let frameId = 0;
  let closed = false;

  const drawTitle = (alpha: number) => {
    const boxWidth = Math.min(520, width - 32);

    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.fillRect((width - boxWidth) / 2, height / 2 - 70, boxWidth, 140);
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.font = `bold ${Math.min(40, width / 16)}px 'Cascadia Code', monospace`;
    ctx.fillText(title.toUpperCase(), width / 2, height / 2 - 5, boxWidth - 24);
    ctx.font = `16px 'Cascadia Code', monospace`;
    ctx.fillText('press any key', width / 2, height / 2 + 35);
    ctx.textAlign = 'start';
    ctx.globalAlpha = 1;
  };

  const frame = (now: number) => {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = color;
    ctx.font = `${SIZE}px 'Cascadia Code', monospace`;
    drops.forEach((y, i) => {
      ctx.fillText(GLYPHS[Math.floor(Math.random() * GLYPHS.length)], i * SIZE, y * SIZE);
      drops[i] = y * SIZE > height && Math.random() > 0.975 ? 0 : y + 1;
    });

    const elapsed = now - started;

    if (elapsed > REVEAL_AFTER) {
      drawTitle(Math.min(1, (elapsed - REVEAL_AFTER) / FADE_IN));
    }

    frameId = requestAnimationFrame(frame);
  };

  const close = () => {
    if (closed) {
      return;
    }

    closed = true;
    cancelAnimationFrame(frameId);
    window.removeEventListener('keydown', onKey);
    canvas.remove();
    previousFocus?.focus();
    onExit();
  };

  const onKey = (event: KeyboardEvent) => {
    event.preventDefault();
    close();
  };

  setTimeout(() => !closed && window.addEventListener('keydown', onKey), 0);
  canvas.addEventListener('pointerdown', close);
  frameId = requestAnimationFrame(frame);

  return close;
};
