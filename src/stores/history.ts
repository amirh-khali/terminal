import { writable } from 'svelte/store';
import type { Command } from '../interfaces/command';
import { load, save } from '../utils/storage';

export const history = writable<Array<Command>>(load('history', []));

history.subscribe((value) => save('history', value));

// Lines recalled with the arrow keys; kept apart so clearing the screen does not forget them.
export const commandHistory = writable<string[]>(load('commandHistory', []));

commandHistory.subscribe((value) => save('commandHistory', value));

// Who the prompt belongs to: the homepage intro types as the owner before handing over to the guest.
export const promptUser = writable('guest');
