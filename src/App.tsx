import { useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import Home from './components/Home';
import Workspace from './components/Workspace';
import { dataProvider } from './data';
import type { DiseaseInfo } from './lib/supabase';
import { getDiseases } from './services/diseaseService';

const currentRoute = () => window.location.hash.replace(/^#\/?/, '');

export default function App() {
  const [diseases, setDiseases] = useState<DiseaseInfo[] | null>(null);
  const [route, setRoute] = useState(currentRoute);

  useEffect(() => {
    getDiseases()
      .then(setDiseases)
      .catch((error) => {
        console.error('Failed to load diseases:', error);
        setDiseases([]);
      });
  }, []);

  useEffect(() => {
    const update = () => {
      setRoute(currentRoute());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  const disease = diseases?.find((d) => d.disease_type === route);

  return (
    <div className="flex min-h-screen flex-col bg-[#f6f5f1] text-stone-900">
      <header className="sticky top-0 z-10 border-b border-stone-200 bg-[#f6f5f1]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 px-4 py-3 sm:px-6">
          <a href="#/" className="flex items-center gap-2 font-semibold tracking-tight">
            <Activity className="h-5 w-5" />
            Disease Risk Models
          </a>
          <nav aria-label="Models" className="-mx-1 flex flex-wrap gap-0.5 text-xs sm:gap-1 sm:text-sm">
            {diseases?.map((d) => (
              <a
                key={d.id}
                href={`#/${d.disease_type}`}
                aria-current={d === disease ? 'page' : undefined}
                className={`whitespace-nowrap rounded-full px-2 py-1.5 sm:px-3 ${
                  d === disease ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-200'
                }`}
              >
                {d.name}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <div className="flex-1">
        {diseases === null ? (
          <p className="py-24 text-center text-stone-500">Loading…</p>
        ) : diseases.length === 0 ? (
          <p className="py-24 text-center text-stone-600">The models could not be loaded. Reload the page.</p>
        ) : disease ? (
          <Workspace key={disease.id} disease={disease} />
        ) : (
          <Home diseases={diseases} />
        )}
      </div>

      <footer className="border-t border-stone-200">
        <div className="mx-auto max-w-6xl px-4 py-6 text-xs text-stone-500 sm:px-6">
          <p>
            Small statistical models trained on old public datasets, for education only. Not medical advice or a
            diagnosis.
          </p>
          <p className="mt-1">{dataProvider.label}.</p>
        </div>
      </footer>
    </div>
  );
}
