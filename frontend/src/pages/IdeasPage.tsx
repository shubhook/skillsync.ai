import { forwardRef, Fragment, useEffect, useMemo, useState } from 'react';
import Results from '../components/Results';
import Action from '../components/ui/Action';
import type { Generator } from '../hooks/useGenerator';
import { onLinkClick } from '../lib/router';
import { techsFromNames } from '../lib/stack';
import { readUrlState, stateKey, writeUrlState } from '../lib/urlState';
import type { Batch } from '../types';

interface IdeasPageProps {
  // The query string of /ideas: the stack and preferences to show ideas for.
  search: string;
  generator: Generator;
  onClear: () => void;
}

// Techs named in the header before the rest collapse into "+N more".
const HEADER_TECHS = 5;

const batchKey = (batch: Batch) => stateKey({ stack: batch.techs.map((t) => t.name), preferences: batch.preferences });

// /ideas?stack=...: shows ideas for the stack in the URL. Arriving with a stack and
// preferences that already have a run this session reuses that run instead of calling
// Gemini again, so refresh, back and forward don't spend the 5-a-minute limit.
const IdeasPage = forwardRef<HTMLHeadingElement, IdeasPageProps>(function IdeasPage({ search, generator, onClear }, headingRef) {
  const { batches, activeBatchId, pending, generate, setActiveBatchId } = generator;
  const urlState = useMemo(() => readUrlState(search), [search]);
  const urlTechs = useMemo(() => techsFromNames(urlState.stack), [urlState]);
  const key = urlTechs.length ? stateKey({ stack: urlTechs.map((t) => t.name), preferences: urlState.preferences }) : null;
  // The URL key the arrival effect has handled. Until it catches up, the page renders what
  // the effect is about to do (the reused run, or loading cells), so the first frame
  // doesn't flash the empty state or another run's ideas and then jump.
  const [attemptedKey, setAttemptedKey] = useState<string | null>(null);
  const [arrivedAt] = useState(() => Date.now());
  // The run reused on arrival, so the page can say no request was made.
  const [reusedId, setReusedId] = useState<string | null>(null);
  const match = useMemo(() => (key ? [...batches].reverse().find((b) => batchKey(b) === key) : undefined), [key, batches]);
  const arriving = key !== null && attemptedKey !== key;

  useEffect(() => {
    if (!key || pending || attemptedKey === key) return;
    setAttemptedKey(key);
    if (match) {
      setActiveBatchId(match.id);
      setReusedId(match.id);
    } else {
      generate(urlTechs, urlState.preferences);
    }
    // Once per URL. Retry and New ideas call generate() themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, !!pending]);

  const shownBatchId = arriving && match ? match.id : activeBatchId;
  const shownPending = pending ?? (arriving && !match ? { startedAt: arrivedAt, count: 3 } : null);
  const activeBatch = batches.find((b) => b.id === shownBatchId) ?? batches.at(-1);
  // Without a stack in the URL (the Ideas nav link), the page shows the latest run.
  const techs = urlTechs.length ? urlTechs : activeBatch?.techs ?? [];
  const preferences = urlTechs.length ? urlState.preferences : activeBatch?.preferences ?? urlState.preferences;
  const editHref = `/${writeUrlState({ stack: techs.map((t) => t.name), preferences })}`;
  const showReused = !pending && reusedId !== null && activeBatch?.id === reusedId;

  const newIdeas = () => {
    setReusedId(null);
    generate(techs, preferences);
  };

  const pad = 'px-4 sm:px-6 lg:px-10';
  // A full 20-tech stack runs 12 lines on a phone. Show the first few and a count;
  // the full list is one click away and always in Edit stack.
  const [showAllTechs, setShowAllTechs] = useState(false);
  const techsKey = techs.map((t) => t.name).join('\n');
  const [expandedFor, setExpandedFor] = useState(techsKey);
  if (expandedFor !== techsKey) {
    setExpandedFor(techsKey);
    setShowAllTechs(false);
  }
  const shownTechs = showAllTechs ? techs : techs.slice(0, HEADER_TECHS);
  const hiddenTechs = techs.length - shownTechs.length;

  return (
    <>
      <div className={`flex flex-wrap items-end justify-between gap-4 pb-6 pt-8 lg:pt-10 ${pad}`}>
        {/* Focus lands here after a run finishes, so screen readers start at the stack. */}
        <h1 ref={headingRef} tabIndex={-1} className="min-w-0 focus:outline-none">
          <span className="block text-[13px] font-normal text-muted">Ideas for</span>
          <span className="block text-[22px] font-semibold leading-snug tracking-[-0.02em] text-fg [overflow-wrap:break-word]">
            {techs.length
              ? shownTechs.map((t, i) => (
                  <Fragment key={t.name}>
                    {/* Real spaces around the slash, so lines break between names, never inside one. */}
                    {i > 0 && <> <span className="font-normal text-border-strong" aria-hidden="true">/</span> </>}
                    {t.name}
                  </Fragment>
                ))
              : 'No stack yet'}
            {hiddenTechs > 0 && (
              <>
                {' '}
                <button
                  type="button"
                  onClick={() => setShowAllTechs(true)}
                  className="whitespace-nowrap text-base font-normal tracking-normal text-muted underline decoration-border-strong underline-offset-4 hover:text-fg"
                >
                  +{hiddenTechs} more
                </button>
              </>
            )}
            {preferences.level && <span className="ml-2 whitespace-nowrap text-sm font-normal tracking-normal text-muted">{preferences.level}</span>}
          </span>
        </h1>
        <div className="flex gap-2">
          <Action as="a" variant="ghost" href={editHref} onClick={onLinkClick}>Edit stack</Action>
          <Action variant="solid" onClick={newIdeas} disabled={!!pending || generator.limited || techs.length === 0} className="!h-8 [@media(pointer:coarse)]:!h-10">
            New ideas
          </Action>
        </div>
      </div>

      {showReused && (
        <div role="status" className={`flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-2 py-3 text-sm text-fg ${pad}`}>
          <span>You ran this exact stack earlier, so these are the same ideas. Nothing was sent to Gemini.</span>
          <Action variant="ghost" onClick={newIdeas}>Get new ones</Action>
        </div>
      )}

      {techs.length > 0 || shownPending ? (
        <>
          <Results
            batches={batches}
            activeBatchId={shownBatchId}
            pending={shownPending}
            refining={generator.refining}
            error={generator.error}
            rateLimit={generator.rateLimit}
            completedCount={generator.completedCount}
            onSelectBatch={(id) => {
              setReusedId(null);
              setActiveBatchId(id);
            }}
            onRefine={generator.refine}
            onRetry={newIdeas}
            onDismissError={generator.dismissError}
            onClear={onClear}
          />
          {batches.length === 0 && !shownPending && !generator.error && !generator.rateLimit && (
            <p className={`frame-section py-16 text-center text-muted ${pad}`}>No ideas for this stack yet. Press New ideas to ask Gemini for three.</p>
          )}
        </>
      ) : (
        <div className={`frame-section py-16 text-center text-muted ${pad}`}>
          <p>No ideas yet. Pick a stack and press Get three ideas.</p>
          <Action as="a" variant="ghost" href="/" onClick={onLinkClick} className="mt-4">Pick a stack</Action>
        </div>
      )}
    </>
  );
});

export default IdeasPage;
