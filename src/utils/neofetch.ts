import packageJson from '../../package.json';
import resume from '../../resume.json';
import type { Theme } from '../interfaces/theme';

type Platform = 'Unknown' | 'Windows' | 'MacOS' | 'Linux';

const MACOS = `
                    'c.
                 ,xNMM.
               .OMMMMo
               OMMM0,
     .;loddo:' loolloddol;.
   cKMMMMMMMMMMNWMMMMMMMMMM0:
 .KMMMMMMMMMMMMMMMMMMMMMMMWd.
 XMMMMMMMMMMMMMMMMMMMMMMMX.
;MMMMMMMMMMMMMMMMMMMMMMMM:
:MMMMMMMMMMMMMMMMMMMMMMMM:
.MMMMMMMMMMMMMMMMMMMMMMMMX.
 kMMMMMMMMMMMMMMMMMMMMMMMMWd.
 .XMMMMMMMMMMMMMMMMMMMMMMMMMMk
  .XMMMMMMMMMMMMMMMMMMMMMMMMK.
    kMMMMMMMMMMMMMMMMMMMMMMd
     ;KMMMMMMMWXXWMMMMMMMk.
       .cooc,.    .,coo:.
`;
const WINDOWS = `
                                ..,
                    ....,,:;+ccllll
      ...,,+:;  cllllllllllllllllll
,cclllllllllll  lllllllllllllllllll
llllllllllllll  lllllllllllllllllll
llllllllllllll  lllllllllllllllllll
llllllllllllll  lllllllllllllllllll
llllllllllllll  lllllllllllllllllll
llllllllllllll  lllllllllllllllllll

llllllllllllll  lllllllllllllllllll
llllllllllllll  lllllllllllllllllll
llllllllllllll  lllllllllllllllllll
llllllllllllll  lllllllllllllllllll
llllllllllllll  lllllllllllllllllll
\`'ccllllllllll  lllllllllllllllllll
       \`' *::  :ccllllllllllllllll
                       \`\`\`\`''*::cll
`;
const LINUX = `
            .-/+oossssoo+/-.
        \`:+ssssssssssssssssss+:\`
      -+ssssssssssssssssssyyssss+-
    .ossssssssssssssssssdMMMNysssso.
   /ssssssssssshdmmNNmmyNMMMMhssssss/
  +ssssssssshmydMMMMMMMNddddyssssssss+
 /sssssssshNMMMyhhyyyyhmNMMMNhssssssss/
.ssssssssdMMMNhsssssssssshNMMMdssssssss.
+sssshhhyNMMNyssssssssssssyNMMMysssssss+
ossyNMMMNyMMhsssssssssssssshmmmhssssssso
ossyNMMMNyMMhsssssssssssssshmmmhssssssso
+sssshhhyNMMNyssssssssssssyNMMMysssssss+
.ssssssssdMMMNhsssssssssshNMMMdssssssss.
 /sssssssshNMMMyhhyyyyhdNMMMNhssssssss/
  +sssssssssdmydMMMMMMMMddddyssssssss+
   /ssssssssssshdmNNNNmyNMMMMhssssss/
    .ossssssssssssssssssdMMMNysssso.
      -+sssssssssssssssssyyyssss+-
        \`:+ssssssssssssssssss+:\`
            .-/+oossssoo+/-.
`;

const loadedAt = Date.now();

const getPlatform = (): Platform => {
  const { userAgent } = navigator;

  if (userAgent.includes('Mac')) {
    return 'MacOS';
  }

  if (userAgent.includes('Win')) {
    return 'Windows';
  }

  if (userAgent.includes('Linux')) {
    return 'Linux';
  }

  return 'Unknown';
};

const ART: Record<Platform, string> = { MacOS: MACOS, Windows: WINDOWS, Linux: LINUX, Unknown: LINUX };

const since = (time: number): string => {
  const seconds = Math.floor((Date.now() - time) / 1000);

  if (seconds < 60) {
    return `${seconds} seconds`;
  }

  if (seconds < 3600) {
    return `${Math.floor(seconds / 60)} minutes`;
  }

  return `${Math.floor(seconds / 3600)} hours`;
};

export const neofetch = (theme: Theme): string => {
  const platform = getPlatform();
  const color = { MacOS: theme.cyan, Windows: theme.blue, Linux: theme.red, Unknown: theme.red }[platform];
  const packages = Object.keys(packageJson.devDependencies).length;
  const info = [
    ['Host', window.location.hostname],
    ['OS', platform],
    ['Packages', `${packages} (npm)`],
    ['Resolution', `${window.screen.availWidth}x${window.screen.availHeight}`],
    ['Shell', 'm4tt72-web'],
    ['Theme', theme.name],
    ['License', packageJson.license],
    ['Version', packageJson.version],
    ['Repo', `<a href="${packageJson.repository.url}" target="_blank">${packageJson.repository.url}</a>`],
    ['Uptime', since(loadedAt)],
    ['Author', `${resume.basics.name} (${resume.basics.email})`]
  ]
    .map(([label, value]) => `<span style="color: ${color}">${label}</span>: ${value}`)
    .join('\n');

  return `<table><tr><td class="nf-logo hidden sm:table-cell align-middle pr-4" style="color: ${color}">${ART[platform]}</td><td class="align-middle">${info}</td></tr></table>`;
};
