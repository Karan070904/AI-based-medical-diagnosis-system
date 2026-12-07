import { useEffect, useState, type ReactNode } from 'react';
import { Activity } from 'lucide-react';
import type { ModelSummary } from '../../shared/types';
import { api } from './api';
import History from './components/History';
import Home from './components/Home';
import Workspace from './components/Workspace';
import Xray from './components/Xray';

const currentRoute = () => window.location.hash.replace(/^#\/?/, '');

function NavLink({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <a
      href={href}
      aria-current={active ? 'page' : undefined}
      className={`whitespace-nowrap rounded-full px-2 py-1.5 sm:px-3 ${
        active ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-200'
      }`}
    >
      {children}
    </a>
  );
}

export default function App() {
  const [diseases, setDiseases] = useState<ModelSummary[] | null>(null);
  const [route, setRoute] = useState(currentRoute);

  useEffect(() => {
    api
      .models()
      .then(setDiseases)
      .catch((error) => {
        console.error('Failed to load models:', error);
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
              <NavLink key={d.id} href={`#/${d.disease_type}`} active={d === disease}>
                {d.name}
              </NavLink>
            ))}
            <NavLink href="#/chest_xray" active={route === 'chest_xray'}>
              Lung X-ray
            </NavLink>
            <NavLink href="#/history" active={route === 'history'}>
              Saved
            </NavLink>
          </nav>
        </div>
      </header>

      <div className="flex-1">
        {diseases === null ? (
          <p className="py-24 text-center text-stone-500">Loading…</p>
        ) : diseases.length === 0 ? (
          <p className="py-24 text-center text-stone-600">The server could not be reached. Start it, then reload the page.</p>
        ) : route === 'chest_xray' ? (
          <Xray />
        ) : route === 'history' ? (
          <History models={diseases} />
        ) : disease ? (
          <Workspace key={disease.id} disease={disease} />
        ) : (
          <Home diseases={diseases} />
        )}
      </div>

      <footer className="border-t border-stone-200">
        <div className="mx-auto max-w-6xl px-4 py-6 text-xs text-stone-500 sm:px-6">
          <p>
            Models trained on public datasets, for education only. Not medical advice or a
            diagnosis.
          </p>
          <p className="mt-1">
            Values and X-rays are sent to this app's server to be analysed. They are stored only when you press Save.
          </p>
        </div>
      </footer>
    </div>
  );
}
