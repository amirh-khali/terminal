import axios from 'axios';
import config from '../../config.json';

export const getProjects = async () => {
  const { data } = await axios.get(
    `https://api.github.com/users/${config.social.github}/repos`,
  );

  return data;
};

export const getWeather = async (city: string, currentOnly = false) => {
  const { data } = await axios.get(`https://wttr.in/${city}?ATm${currentOnly ? '0' : ''}`);

  return data;
};

export const getQuote = async () => {
  const { data } = await axios.get('https://api.quotable.io/random');

  return {
    quote: `“${data.content}” — ${data.author}`,
  };
};

// Shared resume data (JSON Resume format) published by the website repo.
let resumeCache: Promise<any> | null = null;
export const getResume = () => {
  const url = process.env.NEXT_PUBLIC_RESUME_URL || config.resumeUrl;
  // Falls back to the bundled example so the terminal also runs on its own (offline, or in a fresh fork).
  resumeCache =
    resumeCache ||
    axios
      .get(url)
      .then(({ data }) => data)
      .catch(() => axios.get('resume.example.json').then(({ data }) => data));
  return resumeCache;
};
