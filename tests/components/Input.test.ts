import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { get } from 'svelte/store';
import { commandHistory, history } from '../../src/stores/history';
import { theme } from '../../src/stores/theme';
import type { Theme } from '../../src/interfaces/theme';
import Input from '../../src/components/Input.svelte';

describe('Input', () => {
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
    commandHistory.set([]);
  });

  it('should render input field', () => {
    render(Input);
    const input = screen.getByRole('textbox');
    expect(input).toBeInTheDocument();
  });

  it('should have correct aria-label', () => {
    render(Input);
    const input = screen.getByLabelText('Command input');
    expect(input).toBeInTheDocument();
  });

  it('should execute command on Enter key', async () => {
    render(Input);
    const input = screen.getByLabelText('Command input');
    await userEvent.type(input, 'echo hello');
    await fireEvent.keyDown(input, { key: 'Enter' });

    let currentHistory: any[] = [];
    history.subscribe((value) => {
      currentHistory = value;
    })();

    expect(currentHistory).toHaveLength(1);
    expect(currentHistory[0].command).toBe('echo hello');
    expect(input).toHaveValue('');
  });

  it('should navigate history with ArrowUp', async () => {
    commandHistory.set(['first', 'second']);

    render(Input);
    const input = screen.getByLabelText('Command input') as HTMLInputElement;
    await fireEvent.keyDown(input, { key: 'ArrowUp' });

    expect(input.value).toBe('second');
  });

  it('should navigate history with ArrowDown', async () => {
    commandHistory.set(['first']);

    render(Input);
    const input = screen.getByLabelText('Command input') as HTMLInputElement;
    await fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.value).toBe('first');

    await fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.value).toBe('');
  });

  it('should autocomplete on Tab key', async () => {
    render(Input);
    const input = screen.getByLabelText('Command input') as HTMLInputElement;
    await userEvent.type(input, 'hel');
    await fireEvent.keyDown(input, { key: 'Tab' });

    expect(input.value).toBe('help');
  });

  it('should clear history on Ctrl+L', async () => {
    history.set([{ command: 'test', outputs: ['output'] }]);

    render(Input);
    const input = screen.getByLabelText('Command input');
    await fireEvent.keyDown(input, { key: 'l', ctrlKey: true });

    let currentHistory: any[] = [];
    history.subscribe((value) => {
      currentHistory = value;
    })();

    expect(currentHistory).toHaveLength(0);
  });

  it('should colour only a recognised command word', async () => {
    const { container } = render(Input);
    const input = screen.getByLabelText('Command input') as HTMLInputElement;
    const mirror = container.querySelector('.mirror')!;
    // The mirror also holds the suggestion and the block cursor; the typed line is everything else.
    const line = () =>
      [...mirror.childNodes]
        .filter((node) => !(node instanceof Element && (node.classList.contains('dim') || node.classList.contains('cursor'))))
        .map((node) => node.textContent)
        .join('');
    const coloured = () => mirror.querySelector('span:not(.dim):not(.cursor)');

    expect(coloured()).toBeNull();

    await userEvent.type(input, 'theme set dracula');
    expect(line()).toBe('theme set dracula');
    expect(coloured()!.textContent).toBe('theme');
    expect(coloured()!.style.color).toBe('rgb(255, 255, 0)');

    await userEvent.clear(input);
    await userEvent.type(input, 'foo bar');
    expect(line()).toBe('foo bar');
    expect(coloured()).toBeNull();
  });

  it('should keep the input text and caret transparent over the mirror', () => {
    render(Input);
    const input = screen.getByLabelText('Command input') as HTMLInputElement;
    expect(input.style.color).toBe('transparent');
    expect(input.style.caretColor).toBe('transparent');
  });

  it('should draw a block cursor that shows the covered character inverted', async () => {
    const { container } = render(Input);
    const input = screen.getByLabelText('Command input') as HTMLInputElement;
    await userEvent.type(input, 'echo');
    await userEvent.keyboard('{ArrowLeft}');

    const cursor = container.querySelector('.cursor') as HTMLElement;
    expect(cursor.textContent).toBe('o');
    expect(cursor.getAttribute('style')).toContain('left: 3ch');
    expect(cursor.getAttribute('style')).toContain('background: #ffffff');
  });

  it('should suggest a completion and take it with the right arrow', async () => {
    const { container } = render(Input);
    const input = screen.getByLabelText('Command input') as HTMLInputElement;
    await userEvent.type(input, 'git l');

    expect(container.querySelector('.dim')!.textContent).toBe('og --oneline');

    await userEvent.keyboard('{ArrowRight}');
    expect(input.value).toBe('git log --oneline');
    expect(container.querySelector('.dim')!.textContent).toBe('');
  });

  it('should echo the typed line with ^C on Ctrl+C without running it', async () => {
    history.set([{ command: 'echo hi', outputs: ['hi'] }]);
    commandHistory.set(['echo hi']);
    render(Input);
    const input = screen.getByLabelText('Command input') as HTMLInputElement;
    await userEvent.type(input, 'echo bye');
    await fireEvent.keyDown(input, { key: 'c', ctrlKey: true });

    expect(input.value).toBe('');
    expect(get(history).at(-1)).toEqual({ command: 'echo bye', outputs: [], cancelled: true });

    await fireEvent.keyDown(input, { key: 'c', ctrlKey: true });
    expect(get(history).at(-1)).toEqual({ command: '', outputs: [], cancelled: true });

    await fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.value).toBe('echo hi');
  });

  it('should keep the arrow-key history when the screen is cleared', async () => {
    render(Input);
    const input = screen.getByLabelText('Command input') as HTMLInputElement;
    for (const line of ['echo one', 'echo two', 'clear', 'cls']) {
      await userEvent.type(input, line);
      await fireEvent.keyDown(input, { key: 'Enter' });
    }
    await fireEvent.keyDown(input, { key: 'l', ctrlKey: true });

    expect(get(history)).toEqual([]);
    expect(get(commandHistory)).toEqual(['echo one', 'echo two']);
    expect(localStorage.setItem).toHaveBeenCalledWith('commandHistory', JSON.stringify(['echo one', 'echo two']));

    await fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.value).toBe('echo two');
    await fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.value).toBe('echo one');
  });

  it('should leave Ctrl+C to copy when text is selected', async () => {
    render(Input);
    const input = screen.getByLabelText('Command input') as HTMLInputElement;
    await userEvent.type(input, 'echo');
    input.setSelectionRange(0, 4);
    await fireEvent.keyDown(input, { key: 'c', ctrlKey: true });

    expect(input.value).toBe('echo');
    expect(get(history)).toEqual([]);
  });

  it('should not record cls in history', async () => {
    history.set([{ command: 'test', outputs: ['output'] }]);
    render(Input);
    const input = screen.getByLabelText('Command input') as HTMLInputElement;
    await userEvent.type(input, 'cls');
    await fireEvent.keyDown(input, { key: 'Enter' });

    expect(get(history)).toHaveLength(0);
  });

  it('should focus on click anywhere in window', async () => {
    render(Input);
    const input = screen.getByLabelText('Command input') as HTMLInputElement;
    input.blur();

    await fireEvent.click(document.body);
    expect(document.activeElement).toBe(input);
  });

  it('should have correct aria-label', () => {
    render(Input);
    const input = screen.getByLabelText('Command input');
    expect(input).toBeInTheDocument();
  });

  it('should not execute clear command in history', async () => {
    render(Input);
    const input = screen.getByLabelText('Command input') as HTMLInputElement;
    await userEvent.type(input, 'clear');
    await fireEvent.keyDown(input, { key: 'Enter' });

    let currentHistory: any[] = [];
    history.subscribe((value) => {
      currentHistory = value;
    })();

    expect(currentHistory).toHaveLength(0);
  });

  it('fuck should re-run the previous command with a typo fixed', async () => {
    history.set([{ command: 'ecoh hi', outputs: ['ecoh: command not found'] }]);
    render(Input);
    const input = screen.getByLabelText('Command input') as HTMLInputElement;
    await userEvent.type(input, 'fuck');
    await fireEvent.keyDown(input, { key: 'Enter' });

    expect(get(history).at(-1)).toEqual({ command: 'fuck', outputs: ['echo hi [enter]'] });
    await vi.waitFor(() => expect(get(history).at(-1)).toEqual({ command: 'echo hi', outputs: ['hi'], html: false }));
  });

  it('fuck should refuse when nothing is close', async () => {
    history.set([{ command: 'xyzzyplugh', outputs: ['xyzzyplugh: command not found'] }]);
    render(Input);
    const input = screen.getByLabelText('Command input') as HTMLInputElement;
    await userEvent.type(input, 'fuck');
    await fireEvent.keyDown(input, { key: 'Enter' });

    expect(get(history).at(-1)?.outputs).toEqual(["No fucks given: nothing close to 'xyzzyplugh'."]);
  });
});
