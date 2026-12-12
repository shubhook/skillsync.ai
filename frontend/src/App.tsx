import { useEffect, useRef, useState } from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import BuilderPanel from "./components/BuilderPanel";
import Results from "./components/Results";
import BookmarksDrawer from "./components/BookmarksDrawer";
import ErrorBoundary from "./components/ErrorBoundary";
import { BookmarksProvider } from "./context/BookmarksProvider";
import { ToastProvider } from "./context/ToastProvider";
import { useToast } from "./context/ToastContext";
import { useGenerator } from "./hooks/useGenerator";
import { techsFromNames } from "./lib/stack";
import { readUrlState, writeUrlState } from "./lib/urlState";
import type { Preferences, Tech } from "./types";
import DataToggle from "./dev/DataToggle";
import { activeFixture } from "./dev/fixtures";

const fixtureStack = () => (import.meta.env.DEV ? activeFixture()?.stack : undefined);

// Below the lg breakpoint the results sit under the builder, so we scroll to them.
const isSingleColumn = () => window.matchMedia("(max-width: 1023px)").matches;

function AppContent() {
  const [initial] = useState(() => readUrlState(window.location.search));
  const [techs, setTechs] = useState<Tech[]>(() => techsFromNames(fixtureStack() ?? initial.stack));
  const [preferences, setPreferences] = useState<Preferences>(initial.preferences);
  const [bookmarksOpen, setBookmarksOpen] = useState(false);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);
  const generator = useGenerator();
  const toast = useToast();

  // Keep the stack and preferences in the URL so refresh and shared links restore them.
  useEffect(() => {
    let query = writeUrlState({ stack: techs.map((t) => t.name), preferences });
    // Dev only: keep the fixture choice (?data=) across URL rewrites.
    const data = import.meta.env.DEV ? new URLSearchParams(window.location.search).get("data") : null;
    if (data) query += `${query ? "&" : "?"}data=${encodeURIComponent(data)}`;
    window.history.replaceState(null, "", `${window.location.pathname}${query}`);
  }, [techs, preferences]);

  // After a batch lands, move focus to the results so keyboard and screen reader users follow along.
  useEffect(() => {
    if (generator.completedCount > 0 && isSingleColumn()) {
      resultsHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [generator.completedCount]);

  useEffect(() => {
    if (generator.refineError) toast({ message: generator.refineError.message, tone: "error" });
  }, [generator.refineError, toast]);

  const generate = (forTechs: Tech[] = techs) => {
    generator.generate(forTechs, preferences);
    if (isSingleColumn()) {
      resultsHeadingRef.current?.scrollIntoView({ block: "start" });
    }
  };

  const tryExample = (names: string[]) => {
    const exampleTechs = techsFromNames(names);
    setTechs(exampleTechs);
    generate(exampleTechs);
  };

  const clearHistory = () => {
    const previous = generator.clearBatches();
    toast({ message: "Cleared results", action: { label: "Undo", onClick: () => generator.restoreBatches(previous) } });
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-tight focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-ink">
        Skip to content
      </a>
      <Navbar onOpenBookmarks={() => setBookmarksOpen(true)} />
      <BookmarksDrawer open={bookmarksOpen} onClose={() => setBookmarksOpen(false)} />

      <main id="main" className="frame frame-section flex-1 px-4 pb-16 pt-6 sm:px-6 lg:px-10 lg:pt-12">
        <div className="mb-6 max-w-xl animate-rise lg:mb-8">
          <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.03em] text-fg sm:text-[32px]">Find your next project</h1>
          <p className="mt-2 text-[15px] text-muted">
            Three project ideas for the stack you already know, each with a difficulty, a time estimate and links to start.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start lg:gap-10">
          {/* Capped to the viewport so the Generate button stays reachable on short screens. */}
          <div className="min-w-0 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:rounded-soft">
            <BuilderPanel
              techs={techs}
              preferences={preferences}
              generating={!!generator.pending}
              onTechsChange={setTechs}
              onPreferencesChange={setPreferences}
              onGenerate={() => generate()}
              onTryExample={tryExample}
            />
          </div>

          <ErrorBoundary onReset={() => generator.clearBatches()}>
            <Results
              ref={resultsHeadingRef}
              batches={generator.batches}
              activeBatchId={generator.activeBatchId}
              pending={generator.pending}
              refining={generator.refining}
              error={generator.error}
              completedCount={generator.completedCount}
              onSelectBatch={generator.setActiveBatchId}
              onRefine={generator.refine}
              onRetry={() => generate()}
              onDismissError={generator.dismissError}
              onClear={clearHistory}
            />
          </ErrorBoundary>
        </div>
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
