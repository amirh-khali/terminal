// How a terminal is hosted. The full-page terminal uses the defaults; the homepage embeds a small one.
import type { Readable } from 'svelte/store';

export interface TerminalContext {
  embedded: boolean;
  // Commands the embedded terminal runs itself; anything else offers the full terminal.
  allow: string[] | null;
  expand: (command?: string) => void;
  scrollToEnd: () => void;
  // Hint shown in the empty input of the homepage window.
  placeholder?: string;
  // False while the homepage intro is still to play or playing.
  ready: Readable<boolean>;
}
