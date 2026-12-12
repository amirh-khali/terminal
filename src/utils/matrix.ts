// Full-screen "digital rain" that ends by revealing the owner's name; any key, click or tap closes it.
export const openMatrix = (color: string, background: string, onExit: () => void): (() => void) => {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = `position:fixed;inset:0;z-index:1000;width:100vw;height:100vh;background:${background};cursor:pointer;`;
  document.body.append(canvas);

  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  const size = 16;
  const glyphs = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789{}<>/=+*KOTLINKAFKA';
  const drops = Array.from({ length: Math.ceil(w / size) }, () => Math.random() * -50);
  const started = performance.now();
  let raf = 0;
  let closed = false;

  const frame = (now: number) => {
    const elapsed = now - started;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = color;
    ctx.font = `${size}px CascadiaCode, monospace`;
    drops.forEach((y, i) => {
      ctx.fillText(glyphs[Math.floor(Math.random() * glyphs.length)], i * size, y * size);
      drops[i] = y * size > h && Math.random() > 0.975 ? 0 : y + 1;
    });

    if (elapsed > 3500) {
      const alpha = Math.min(1, (elapsed - 3500) / 1500);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.fillRect(w / 2 - 260, h / 2 - 70, 520, 140);
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.font = `bold ${Math.min(40, w / 16)}px CascadiaCode, monospace`;
      ctx.fillText('AMIRHOSSEIN AHMADI', w / 2, h / 2 - 5);
      ctx.font = '16px CascadiaCode, monospace';
      ctx.fillText('Software Engineer  ·  press any key', w / 2, h / 2 + 35);
      ctx.textAlign = 'start';
      ctx.globalAlpha = 1;
    }
    raf = requestAnimationFrame(frame);
  };

  const close = () => {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKey);
    canvas.remove();
    onExit();
  };
  const onKey = (e: KeyboardEvent) => {
    e.preventDefault();
    close();
  };

  // Defer: the Enter keydown that ran `matrix` is still bubbling and would close it instantly.
  setTimeout(() => !closed && window.addEventListener('keydown', onKey), 0);
  canvas.addEventListener('pointerdown', close);
  raf = requestAnimationFrame(frame);
  return close;
};
