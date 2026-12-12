import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { get } from 'svelte/store';
import { openTrex, startTrex } from '../../src/utils/trex';
import { commands } from '../../src/utils/commands';
import { history } from '../../src/stores/history';

let frame: FrameRequestCallback = () => {};
const fillText = vi.fn();
const overlay = () => document.querySelector('[role="dialog"]');
const key = (type: 'keydown' | 'keyup', init: KeyboardEventInit) => window.dispatchEvent(new KeyboardEvent(type, init));
const tick = (ms = 16) => frame(performance.now() + ms);

describe('trex', () => {
  beforeEach(() => {
    vi.mocked(localStorage.getItem).mockReturnValue(null);
    vi.stubGlobal('requestAnimationFrame', vi.fn((callback: FrameRequestCallback) => ((frame = callback), 1)));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      new Proxy({ fillText }, { get: (target: Record<string, unknown>, k: string) => target[k] ?? vi.fn(), set: () => true }) as any
    );
    fillText.mockClear();
  });

  afterEach(() => {
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('opens a modal that closes on Escape and reports the score', () => {
    const onExit = vi.fn();
    openTrex('#fff', '#000', onExit);
    expect(overlay()).not.toBeNull();

    key('keydown', { key: 'Escape' });

    expect(overlay()).toBeNull();
    expect(onExit).toHaveBeenCalledWith(0, 0);
  });

  it('closes on Ctrl+X, the close button and a click outside', () => {
    const onExit = vi.fn();
    openTrex('#fff', '#000', onExit);
    key('keydown', { key: 'x', ctrlKey: true });

    openTrex('#fff', '#000', onExit);
    (document.querySelector('button[aria-label="Close game"]') as HTMLButtonElement).click();

    openTrex('#fff', '#000', onExit);
    overlay()!.dispatchEvent(new Event('pointerdown'));

    expect(onExit).toHaveBeenCalledTimes(3);
    expect(overlay()).toBeNull();
  });

  it('does not close when clicking inside the game', () => {
    openTrex('#fff', '#000', vi.fn());
    document.querySelector('canvas')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));

    expect(overlay()).not.toBeNull();
  });

  it('shows the start screen, then runs and scores', () => {
    const canvas = document.createElement('canvas');
    const game = startTrex(canvas, '#fff', '#000', vi.fn());
    tick();
    expect(fillText).toHaveBeenCalledWith(expect.stringContaining('to start'), expect.anything(), expect.anything());

    key('keydown', { code: 'Space', key: ' ' });
    key('keyup', { code: 'Space', key: ' ' });
    for (let i = 0; i < 30; i++) tick(i * 16);

    expect(game.score().score).toBeGreaterThan(0);
    game.stop();
  });

  it('ends the game on a collision and saves the high score', () => {
    const canvas = document.createElement('canvas');
    const game = startTrex(canvas, '#fff', '#000', vi.fn());
    key('keydown', { key: 'ArrowUp' });
    key('keyup', { key: 'ArrowUp' });
    key('keydown', { key: 'ArrowDown' });
    for (let i = 0; i < 2000 && !fillText.mock.calls.some(([t]) => t === 'G A M E   O V E R'); i++) tick(i * 16);

    expect(fillText).toHaveBeenCalledWith('G A M E   O V E R', expect.anything(), expect.anything());
    expect(localStorage.setItem).toHaveBeenCalledWith('trex-hi', String(game.score().hi));
    game.stop();
  });

  it('appends the final score to the trex history entry', () => {
    history.set([]);
    const output = commands.trex([]);
    history.update((entries) => [...entries, { command: 'trex', outputs: [output as string] }]);

    key('keydown', { key: 'Escape' });

    expect(get(history)).toEqual([
      { command: 'trex', outputs: ['Starting trex... (Esc, × or click outside to close)', 'Game Over! Score: 0 | HI: 0'] }
    ]);
  });
});
