import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { openMatrix } from '../../src/utils/matrix';

const canvas = () => document.querySelector('canvas');

describe('openMatrix', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      new Proxy({}, { get: (target: Record<string, unknown>, key: string) => target[key] ?? vi.fn(), set: () => true }) as any
    );
  });

  afterEach(() => {
    document.body.innerHTML = '';
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('opens a full screen canvas', () => {
    openMatrix('#0f0', '#000', 'Jane Doe');

    expect(canvas()).not.toBeNull();
    expect(canvas()!.style.position).toBe('fixed');
    expect(canvas()!.getAttribute('aria-label')).toContain('Jane Doe');
  });

  it('ignores the keydown that opened it and closes on the next key', () => {
    const onExit = vi.fn();
    openMatrix('#0f0', '#000', 'Jane Doe', onExit);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(canvas()).not.toBeNull();

    vi.runAllTimers();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    expect(canvas()).toBeNull();
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('closes on click and restores focus', () => {
    const input = document.createElement('input');
    document.body.append(input);
    input.focus();
    const onExit = vi.fn();
    openMatrix('#0f0', '#000', 'Jane Doe', onExit);
    expect(document.activeElement).not.toBe(input);

    canvas()!.dispatchEvent(new Event('pointerdown'));

    expect(canvas()).toBeNull();
    expect(document.activeElement).toBe(input);
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('reveals the title after the rain', () => {
    let frame: FrameRequestCallback = () => {};
    vi.stubGlobal('requestAnimationFrame', vi.fn((callback: FrameRequestCallback) => ((frame = callback), 1)));
    const fillText = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      new Proxy({ fillText }, { get: (target: Record<string, unknown>, key: string) => target[key] ?? vi.fn(), set: () => true }) as any
    );
    openMatrix('#0f0', '#000', 'Jane Doe');

    frame(performance.now());
    expect(fillText).not.toHaveBeenCalledWith('JANE DOE', expect.anything(), expect.anything(), expect.anything());

    frame(performance.now() + 6000);
    expect(fillText).toHaveBeenCalledWith('JANE DOE', expect.anything(), expect.anything(), expect.anything());
  });
});
