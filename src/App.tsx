import { useEffect, useMemo, useState } from 'react';
import { BuildTable } from './components/BuildTable';
import { IssuesPanel } from './components/IssuesPanel';
import { PartPicker } from './components/PartPicker';
import { SavedBuilds } from './components/SavedBuilds';
import { checkBuild } from './compat/engine';
import { decodeHash, encodeHash, fromIds, toIds } from './builds/storage';
import { ALL_PARTS } from './data';
import type { Build, Category, Part } from './types/parts';

export default function App() {
  const [build, setBuild] = useState<Build>(() => fromIds(decodeHash(window.location.hash)));
  const [picking, setPicking] = useState<Category | null>(null);

  // Keep the URL in sync so the address bar is always a share link.
  useEffect(() => {
    const hash = encodeHash(toIds(build));
    history.replaceState(null, '', hash || window.location.pathname);
  }, [build]);

  // Support back/forward and pasted links.
  useEffect(() => {
    const onHash = () => setBuild(fromIds(decodeHash(window.location.hash)));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const results = useMemo(() => checkBuild(build), [build]);
  const usesSampleData = ALL_PARTS.some((p) => p.sample);

  const choose = (part: Part) => {
    setBuild((b) => ({ ...b, [part.category]: part }));
    setPicking(null);
  };
  const remove = (slot: Category) =>
    setBuild((b) => {
      const next = { ...b };
      delete next[slot];
      return next;
    });

  return (
    <div className="app">
      <header className="header">
        <h1>Rifle Build Planner</h1>
        <p className="tagline">Pick AR-15 upper parts. See what fits, and why.</p>
      </header>

      {usesSampleData && (
        <div className="banner">
          Sample data: these parts are placeholders for testing. Replace them with real, sourced parts before launch.
        </div>
      )}

      <main className="layout">
        <section>
          <BuildTable build={build} results={results} onChoose={setPicking} onRemove={remove} />
          {picking && (
            <PartPicker slot={picking} build={build} onSelect={choose} onClose={() => setPicking(null)} />
          )}
        </section>
        <aside>
          <IssuesPanel results={results} />
          <SavedBuilds build={build} onLoad={setBuild} />
        </aside>
      </main>

      <footer className="footer">
        Compatibility results are guidance, not a guarantee. Always confirm with the manufacturer, and follow federal,
        state and local law. This site does not sell anything.
      </footer>
    </div>
  );
}
