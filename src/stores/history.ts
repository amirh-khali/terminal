import { writable } from 'svelte/store';
import type { Command } from '../interfaces/command';

export const history = writable<Array<Command>>(
  JSON.parse(localStorage.getItem('history') || '[]'),
);

history.subscribe((value) => {
  localStorage.setItem('history', JSON.stringify(value));
});

// Lines recalled with the arrow keys; kept apart so clearing the screen does not forget them.
export const commandHistory = writable<string[]>(
  JSON.parse(localStorage.getItem('commandHistory') || '[]'),
);

commandHistory.subscribe((value) => {
  localStorage.setItem('commandHistory', JSON.stringify(value));
});
