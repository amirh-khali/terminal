import { getWeather } from '../../api';

export const weather = async (args: string[]): Promise<string> => {
  const city = args.join('+');

  if (!city) {
    return 'Usage: weather [city]. Example: weather casablanca';
  }

  // The 3-day forecast table is ~125 columns wide; phones get today's conditions only.
  const narrow = window.innerWidth < 640;
  const weather = await getWeather(city, narrow);

  return `<div style="white-space: pre; overflow-x: auto;">${weather}</div>`;
};
