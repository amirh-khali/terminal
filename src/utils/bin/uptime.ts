import { getResume } from '../../api';

export const uptime = async (args?: string[]): Promise<string> => {
  const { work } = await getResume();
  const first = [...work].sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
  const [year, month] = first.startDate.split('-').map(Number);
  const now = new Date();
  const months = (now.getFullYear() - year) * 12 + now.getMonth() + 1 - month;
  const companies = new Set(work.map((w) => w.name)).size;
  const started = new Date(year, month - 1).toLocaleString('en', { month: 'short', year: 'numeric' });

  return ` ${now.toTimeString().slice(0, 8)} up ${Math.floor(months / 12)} years, ${months % 12} months since first commit at ${first.name} (${started}), ${companies} companies, load average: Kotlin 0.92, Kafka 0.88, Kubernetes 0.75`;
};
