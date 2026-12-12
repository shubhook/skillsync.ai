import { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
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

const batchKey = (batch: Batch) => stateKey({ stack: batch.techs.map((t) => t.name), preferences: batch.preferences });

// /ideas?stack=...: shows ideas for the stack in the URL. Arriving with a stack and
// preferences that already have a run this session reuses that run instead of calling
// Gemini again, so refresh, back and forward don't spend the 5-a-minute limit.
const IdeasPage = forwardRef<HTMLHeadingElement, IdeasPageProps>(function IdeasPage({ search, generator, onClear }, headingRef) {
  const { batches, activeBatchId, pending, generate, setActiveBatchId } = generator;
  const urlState = useMemo(() => readUrlState(search), [search]);
  const urlTechs = useMemo(() => techsFromNames(urlState.stack), [urlState]);
  const key = urlTechs.length ? stateKey({ stack: urlTechs.map((t) => t.name), preferences: urlState.preferences }) : null;
  const attempted = useRef<string | null>(null);
  // The run reused on arrival, so the page can say no request was made.
  const [reusedId, setReusedId] = useState<string | null>(null);

  useEffect(() => {
    if (!key || pending || attempted.current === key) return;
    attempted.current = key;
    const match = [...batches].reverse().find((b) => batchKey(b) === key);
    if (match) {
      setActiveBatchId(match.id);
      setReusedId(match.id);
    } else {
      generate(urlTechs, urlState.preferences);
    }
    // Once per URL. Retry and New ideas call generate() themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, !!pending]);

  const activeBatch = batches.find((b) => b.id === activeBatchId) ?? batches.at(-1);
  // Without a stack in the URL (the Ideas nav link), the page shows the latest run.
  const techs = urlTechs.length ? urlTechs : activeBatch?.techs ?? [];
  const preferences = urlTechs.length ? urlState.preferences : activeBatch?.preferences ?? urlState.preferences;
  const editHref = `/${writeUrlState({ stack: techs.map((t) => t.name), preferences })}`;
  const showReused = !pending && reusedId !== null && activeBatch?.id === reusedId;

  const newIdeas = () => {
    setReusedId(null);
    generate(techs, preferences);
  };

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 animate-rise">
        <div className="min-w-0">
          <p className="text-[13px] text-muted">Ideas for</p>
          <p className="text-[22px] font-semibold leading-snug tracking-[-0.02em] text-fg [overflow-wrap:anywhere]">
            {techs.length ? techs.map((t) => t.name).join(' / ') : 'No stack yet'}
          </p>
        </div>
        <div className="flex gap-2">
          <Action as="a" variant="ghost" href={editHref} onClick={onLinkClick}>Edit stack</Action>
          <Action variant="solid" onClick={newIdeas} disabled={!!pending || techs.length === 0} className="!h-8 [@media(pointer:coarse)]:!h-10">
            New ideas
          </Action>
        </div>
      </div>

      {showReused && (
        <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-mid bg-surface-2 px-4 py-3 text-sm text-fg">
          <span>You ran this exact stack earlier, so these are the same ideas. Nothing was sent to Gemini.</span>
          <Action variant="ghost" onClick={newIdeas}>Get new ones</Action>
        </div>
      )}

      {techs.length > 0 || pending ? (
        <Results
          ref={headingRef}
          batches={batches}
          activeBatchId={activeBatchId}
          pending={pending}
          refining={generator.refining}
          error={generator.error}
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
      ) : (
        <div className="py-16 text-center text-muted">
          <p>No ideas yet. Pick a stack and press Generate.</p>
          <Action as="a" variant="ghost" href="/" onClick={onLinkClick} className="mt-4">Pick a stack</Action>
        </div>
      )}
    </>
  );
});

export default IdeasPage;
