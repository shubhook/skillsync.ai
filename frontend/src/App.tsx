import { useEffect, useRef, useState } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import BookmarksDrawer from './components/BookmarksDrawer';
import ErrorBoundary from './components/ErrorBoundary';
import { BookmarksProvider } from './context/BookmarksProvider';
import { ToastProvider } from './context/ToastProvider';
import { useToast } from './context/ToastContext';
import { useGenerator } from './hooks/useGenerator';
import { navigate, routeOf, useLocation } from './lib/router';
import { techsFromNames } from './lib/stack';
import { readUrlState, writeUrlState } from './lib/urlState';
import HomePage from './pages/HomePage';
import IdeasPage from './pages/IdeasPage';
import type { Preferences, Tech } from './types';
import DataToggle from './dev/DataToggle';
import { activeFixture } from './dev/fixtures';

const fixtureStack = () => (import.meta.env.DEV ? activeFixture()?.stack : undefined);

// Dev only: keep the fixture choice (?data=) across URL rewrites.
function withDataParam(query: string) {
  const data = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('data') : null;
  return data ? `${query}${query ? '&' : '?'}data=${encodeURIComponent(data)}` : query;
}

function AppContent() {
  const location = useLocation();
  const route = routeOf(window.location.pathname);
  const [initial] = useState(() => readUrlState(window.location.search));
  const [techs, setTechs] = useState<Tech[]>(() => techsFromNames(fixtureStack() ?? initial.stack));
  const [preferences, setPreferences] = useState<Preferences>(initial.preferences);
  const [bookmarksOpen, setBookmarksOpen] = useState(false);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);
  const generator = useGenerator();
  const toast = useToast();

  // On the home page the stack and preferences live in the URL, so refresh and shared links restore them.
  useEffect(() => {
    if (route !== 'home') return;
    const query = withDataParam(writeUrlState({ stack: techs.map((t) => t.name), preferences }));
    window.history.replaceState(null, '', `/${query}`);
  }, [route, techs, preferences]);

  // A shared /ideas link carries its own stack. The builder follows it, so Edit stack starts from there.
  useEffect(() => {
    if (route !== 'ideas') return;
    const state = readUrlState(window.location.search);
    if (state.stack.length === 0) return;
    setTechs(techsFromNames(state.stack));
    setPreferences(state.preferences);
  }, [route, location]);

  // After a batch lands, move focus to the results so keyboard and screen reader users follow along.
  useEffect(() => {
    if (generator.completedCount > 0) resultsHeadingRef.current?.focus({ preventScroll: true });
  }, [generator.completedCount]);

  useEffect(() => {
    if (generator.refineError) toast({ message: generator.refineError.message, tone: 'error' });
  }, [generator.refineError, toast]);

  // Generating means going to /ideas for this stack. The ideas page decides whether to call the API.
  const showIdeas = (forTechs: Tech[] = techs) => {
    navigate(`/ideas${withDataParam(writeUrlState({ stack: forTechs.map((t) => t.name), preferences }))}`);
  };

  const tryExample = (names: string[]) => {
    const exampleTechs = techsFromNames(names);
    setTechs(exampleTechs);
    showIdeas(exampleTechs);
  };

  const clearHistory = () => {
    const previous = generator.clearBatches();
    toast({ message: 'Cleared results', action: { label: 'Undo', onClick: () => generator.restoreBatches(previous) } });
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-tight focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-ink">
        Skip to content
      </a>
      <Navbar route={route} onOpenBookmarks={() => setBookmarksOpen(true)} />
      <BookmarksDrawer open={bookmarksOpen} onClose={() => setBookmarksOpen(false)} />

      <main id="main" className="frame flex-1">
        {route === 'home' ? (
          <HomePage
            techs={techs}
            preferences={preferences}
            onTechsChange={setTechs}
            onPreferencesChange={setPreferences}
            onGenerate={() => showIdeas()}
            onTryExample={tryExample}
          />
        ) : (
          <div className="frame-section px-4 pb-16 pt-6 sm:px-6 lg:px-10 lg:pt-12">
            <ErrorBoundary onReset={() => generator.clearBatches()}>
              <IdeasPage ref={resultsHeadingRef} search={window.location.search} generator={generator} onClear={clearHistory} />
            </ErrorBoundary>
          </div>
        )}
      </main>

      <div className="frame">
        <Footer />
      </div>
      {import.meta.env.DEV && <DataToggle />}
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <BookmarksProvider>
        <AppContent />
      </BookmarksProvider>
    </ToastProvider>
  );
}
