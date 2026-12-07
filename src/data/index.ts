import type { DataProvider } from './types';

// Every file in ./providers is picked up automatically: add or delete files freely.
const modules = import.meta.glob<DataProvider>('./providers/*.ts', {
  eager: true,
  import: 'default',
});

function selectProvider(): DataProvider {
  const all = Object.values(modules);
  const requested = import.meta.env.VITE_DATA_PROVIDER;

  if (requested) {
    const match = all.find((p) => p.id === requested);
    if (match?.isAvailable()) return match;
    throw new Error(`Data provider "${requested}" is unknown or not configured`);
  }

  const best = all.filter((p) => p.isAvailable()).sort((a, b) => b.priority - a.priority)[0];
  if (!best) throw new Error('No data provider is available. See data-plugins/README.md');
  return best;
}

export const dataProvider = selectProvider();
