import { writable } from 'svelte/store';
import themes from '../../themes.json';
import config from '../../config.json';
import type { Theme } from '../interfaces/theme';

const defaultColorscheme: Theme =
  themes.find((t) => t.name.toLowerCase() === config.theme.toLowerCase()) ??
  themes.find((t) => t.name === 'GruvboxDark')!;

const savedColorscheme = (): Theme => {
  try {
    const saved = JSON.parse(localStorage.getItem('colorscheme') || 'null');

    return saved?.background && saved?.foreground ? saved : defaultColorscheme;
  } catch {
    return defaultColorscheme;
  }
};

export const theme = writable<Theme>(savedColorscheme());

theme.subscribe((value) => {
  localStorage.setItem('colorscheme', JSON.stringify(value));
});
