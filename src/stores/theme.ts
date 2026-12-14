import { writable } from 'svelte/store';
import themes from '../../themes.json';
import config from '../../config.json';
import type { Theme } from '../interfaces/theme';
import { load, save } from '../utils/storage';

const defaultColorscheme: Theme =
  themes.find((t) => t.name.toLowerCase() === config.theme.toLowerCase()) ??
  themes.find((t) => t.name === 'GruvboxDark')!;

const savedColorscheme = (): Theme => {
  const saved = load<Theme | null>('colorscheme', null);

  return saved?.background && saved?.foreground ? saved : defaultColorscheme;
};

export const theme = writable<Theme>(savedColorscheme());

theme.subscribe((value) => save('colorscheme', value));
