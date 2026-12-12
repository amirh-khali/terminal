import themes from '../../themes.json';
import config from '../../config.json';

// localStorage can hold a stale or foreign 'theme' value (e.g. from another app on the same origin).
export const currentTheme = () => {
  const byName = (name: string | null) => themes.find((t) => t.name.toLowerCase() === name);
  return byName(localStorage.getItem('theme')) || byName(config.theme) || themes[0];
};
