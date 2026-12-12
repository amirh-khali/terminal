import config from '../../../config.json';

export const resume = async (args: string[]): Promise<string> => {
  setTimeout(function () {
    window.open(config.resumePageUrl);
  }, 1000);

  return 'Opening Resume...';
};
