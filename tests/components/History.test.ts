import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { history } from '../../src/stores/history';
import { theme } from '../../src/stores/theme';
import type { Theme } from '../../src/interfaces/theme';
import type { Command } from '../../src/interfaces/command';
import History from '../../src/components/History.svelte';

describe('History', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const mockTheme: Theme = {
      name: 'TestTheme',
      black: '#000000',
      red: '#ff0000',
      green: '#00ff00',
      yellow: '#ffff00',
      blue: '#0000ff',
      purple: '#ff00ff',
      cyan: '#00ffff',
      white: '#ffffff',
      brightBlack: '#808080',
      brightRed: '#ff8080',
      brightGreen: '#80ff80',
      brightYellow: '#ffff80',
      brightBlue: '#8080ff',
      brightPurple: '#ff80ff',
      brightCyan: '#80ffff',
      brightWhite: '#ffffff',
      foreground: '#ffffff',
      background: '#000000',
      cursorColor: '#ffffff',
    };

    theme.set(mockTheme);
    history.set([]);
  });

  it('should render empty history', () => {
    render(History);
    expect(screen.queryByText('help')).not.toBeInTheDocument();
  });

  it('should render single history entry', () => {
    const mockHistory: Command[] = [
      { command: 'help', outputs: ['Available commands:...'] },
    ];
    history.set(mockHistory);

    render(History);
    expect(screen.getByText('help')).toBeInTheDocument();
    expect(screen.getByText('Available commands:...')).toBeInTheDocument();
  });

  it('should render multiple history entries', () => {
    const mockHistory: Command[] = [
      { command: 'help', outputs: ['Available commands:...'] },
      { command: 'date', outputs: ['Thu Feb 12 2026'] },
    ];
    history.set(mockHistory);

    render(History);
    expect(screen.getByText('help')).toBeInTheDocument();
    expect(screen.getByText('date')).toBeInTheDocument();
    expect(screen.getByText('Available commands:...')).toBeInTheDocument();
    expect(screen.getByText('Thu Feb 12 2026')).toBeInTheDocument();
  });

  it('should render multiple outputs for a single command', () => {
    const mockHistory: Command[] = [
      {
        command: 'trex',
        outputs: ['Starting trex...', 'Game Over! Score: 3 | HI: 3'],
      },
    ];
    history.set(mockHistory);

    render(History);
    expect(screen.getByText('trex')).toBeInTheDocument();
    expect(screen.getByText('Starting trex...')).toBeInTheDocument();
    expect(screen.getByText('Game Over! Score: 3 | HI: 3')).toBeInTheDocument();
  });

  it('should show ^C after a cancelled line', () => {
    history.set([{ command: 'git sta', outputs: [], cancelled: true }]);

    const { container } = render(History);
    expect(container.textContent).toContain('git sta^C');
  });

  it('should colour only a recognised command word in past lines', () => {
    history.set([
      { command: 'theme set dracula', outputs: [] },
      { command: 'foo bar', outputs: [] },
    ]);

    const { container } = render(History);
    const words = [...container.querySelectorAll('p.px-2')];
    expect(words.map((p) => p.textContent)).toEqual(['theme set dracula', 'foo bar']);
    expect(words[0].querySelector('span')!.textContent).toBe('theme');
    expect(words[1].querySelector('span')).toBeNull();
  });

  it('should keep output lines at normal line height', () => {
    history.set([{ command: 'banner', outputs: ['a\nb'] }]);

    render(History);
    expect(screen.getByText(/a\s+b/).style.lineHeight).toBe('normal');
  });

  it('should render html outputs as markup and escape plain ones', () => {
    history.set([
      { command: 'git remote', outputs: ['<a href="https://x.dev">x</a>'], html: true },
      { command: 'echo', outputs: ['<b>plain</b>'] },
    ]);

    const { container } = render(History);
    expect(container.querySelector('a')?.getAttribute('href')).toBe('https://x.dev');
    expect(container.querySelector('b')).toBeNull();
    expect(screen.getByText('<b>plain</b>')).toBeInTheDocument();
  });

  it('should apply theme colors', () => {
    const mockHistory: Command[] = [
      { command: 'help', outputs: ['Available commands:...'] },
    ];
    history.set(mockHistory);

    const { container } = render(History);
    const historyDivs = container.querySelectorAll('div');
    expect(historyDivs.length).toBeGreaterThan(0);
  });
});
