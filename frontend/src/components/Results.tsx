import { ReactNode, useEffect, useState } from 'react';
import type { PendingBatch, RateLimit } from '../hooks/useGenerator';
import { formatWait } from '../lib/rateLimit';
import { timeAgo } from '../lib/timeAgo';
import type { Batch, RefineDirection, ResultProject } from '../types';
import IdeaGrid from './IdeaGrid';
import ProjectCard, { SkeletonCard } from './ProjectCard';
import Action from './ui/Action';
import { AlertIcon, CloseIcon, RefreshIcon } from './icons';

interface ResultsProps {
  batches: Batch[];
  activeBatchId: string | null;
  pending: PendingBatch | null;
  refining: Record<string, RefineDirection>;
  error: string | null;
  rateLimit: RateLimit | null;
  completedCount: number;
  onSelectBatch: (id: string) => void;
  onRefine: (batchId: string, project: ResultProject, direction: RefineDirection) => void;
  onRetry: () => void;
  onDismissError: () => void;
  onClear: () => void;
}

// A grid cell that rises in once, on mount, if its card is new. The flag and delay are frozen
// at mount, so a re-render mid-animation can't cut the animation short or restart its delay.
function IdeaCell({ fresh, delay, children }: { fresh: boolean; delay: number; children: ReactNode }) {
  const [animate] = useState(fresh);
  const [startDelay] = useState(delay);
  return (
    <div className={`grid min-w-0 grid-cols-1 ${animate ? 'animate-rise' : ''}`} style={animate ? { animationDelay: `${startDelay}ms` } : undefined}>
      {children}
    </div>
  );
}

// Gaps shrink as the cards go (50, 40, 30, 20ms), so the row settles instead of ticking in.
const STAGGER_MS = [0, 50, 90, 120, 140];

const REFINE_STATUS: Record<RefineDirection, string> = {
  similar: 'Writing a similar idea…',
  easier: 'Writing an easier version…',
  harder: 'Writing a harder version…',
};

// Ticks once a second while `active`, for the elapsed counter and the run chips' "4 min ago".
function useNow(active: boolean, intervalMs: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [active, intervalMs]);
  return now;
}

const fullRunLabel = (batch: Batch) =>
  batch.techs.map((t) => t.name).join(', ') + (batch.preferences.level ? `, ${batch.preferences.level}` : '');

// First three techs and a count, so a long stack still leaves room for the time.
const runLabel = (batch: Batch) => {
  const names = batch.techs.slice(0, 3).map((t) => t.name).join(', ');
  const more = batch.techs.length > 3 ? ` +${batch.techs.length - 3}` : '';
  return names + more + (batch.preferences.level ? `, ${batch.preferences.level}` : '');
};

// The ideas grid: three framed cells per run, the error row above it, and earlier runs below.
export default function Results({
  batches, activeBatchId, pending, refining, error, rateLimit, completedCount, onSelectBatch, onRefine, onRetry, onDismissError, onClear,
}: ResultsProps) {
  const now = useNow(true, pending || rateLimit ? 1000 : 30_000);
  const waitLeft = rateLimit ? Math.max(0, Math.ceil((rateLimit.until - now) / 1000)) : 0;
  // Announced once when the limit hits and once when it lifts, not every tick.
  const [waitAnnouncement, setWaitAnnouncement] = useState('');
  const elapsed = pending ? Math.max(0, Math.round((now - pending.startedAt) / 1000)) : 0;
  const activeBatch = pending ? null : batches.find((b) => b.id === activeBatchId) ?? batches.at(-1) ?? null;
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    if (completedCount > 0) {
      const n = batches.at(-1)?.projects.length ?? 0;
      setAnnouncement(`${n} new ${n === 1 ? 'idea' : 'ideas'} ready.`);
    }
    // Only announce when a batch finishes, not when runs are switched.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completedCount]);

  const pad = 'px-4 sm:px-6 lg:px-10';

  // Cards already shown in this view (or on screen when it mounted) don't rise in again,
  // so switching between runs is instant. A new run's cards and a new variation still do.
  const [shownIds] = useState(() => new Set(batches.flatMap((b) => b.projects.map((p) => p.id))));
  useEffect(() => {
    activeBatch?.projects.forEach((p) => shownIds.add(p.id));
  });
  let freshIndex = 0;

  const waiting = waitLeft > 0;
  useEffect(() => {
    if (!rateLimit) return setWaitAnnouncement('');
    setWaitAnnouncement(waiting ? `${rateLimit.message} Retry turns on in ${formatWait(waitLeft)}.` : 'You can run it again now.');
    // Only when the limit starts or lifts. waitLeft changes every second.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rateLimit, waiting]);

  return (
    <section aria-label="Ideas" className="min-w-0">
      <p className="sr-only" aria-live="polite">{announcement}</p>

      {rateLimit && (
        <div className={`flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-2 py-3 text-sm ${pad}`}>
          <p className="sr-only" role="status">{waitAnnouncement}</p>
          {/* The visible copy ticks every second, so it's hidden from screen readers; the status above speaks instead. */}
          <p className="text-fg" aria-hidden="true">
            {waiting ? (
              <>
                {rateLimit.message} Try again in <span className="font-mono tabular-nums">{formatWait(waitLeft)}</span>.
              </>
            ) : (
              'You can run it again now.'
            )}
            {activeBatch && <span className="text-muted"> Your last ideas are still below.</span>}
          </p>
          <Action variant="ghost" onClick={onRetry} disabled={waiting || !!pending} className="flex-none">
            <RefreshIcon className="h-4 w-4 text-muted" /> Retry
          </Action>
        </div>
      )}

      {error && (
        <div role="alert" className={`flex items-center gap-3 border-t border-border bg-danger/5 py-3 text-sm ${pad}`}>
          <AlertIcon className="h-4 w-4 flex-none text-danger" />
          <p className="flex-1 text-fg">{error}</p>
          <Action variant="ghost" onClick={onRetry} className="flex-none">
            <RefreshIcon className="h-4 w-4 text-muted" /> Retry
          </Action>
          <Action variant="icon" onClick={onDismissError} aria-label="Dismiss error">
            <CloseIcon className="h-4 w-4" />
          </Action>
        </div>
      )}

      {(pending || activeBatch) && (
        <IdeaGrid id="batch-panel">
            {pending &&
              Array.from({ length: pending.count }, (_, i) => (
                <SkeletonCard
                  key={i}
                  status={
                    i === 0 && (
                      <>
                        Asking Gemini for {pending.count} ideas
                        <span className="ml-2 font-mono text-xs tabular-nums text-faint">{elapsed}s</span>
                      </>
                    )
                  }
                />
              ))}

            {activeBatch?.projects.map((project) => {
              const fresh = !shownIds.has(project.id);
              const delay = fresh ? STAGGER_MS[Math.min(freshIndex++, STAGGER_MS.length - 1)] : 0;
              return (
                <IdeaCell key={project.id} fresh={fresh} delay={delay}>
                  <ProjectCard
                    mode="result"
                    project={project}
                    refining={refining[project.id]}
                    onRefine={(direction) => onRefine(activeBatch.id, project, direction)}
                  />
                </IdeaCell>
              );
            })}
            {/* Variations are appended, so their loading cells go at the end, where they'll land. */}
            {activeBatch?.projects
              .filter((project) => refining[project.id])
              .map((project) => <SkeletonCard key={`refining-${project.id}`} status={REFINE_STATUS[refining[project.id]]} />)}
        </IdeaGrid>
      )}

      {batches.length > 0 && (
        <div className={`frame-section flex flex-col gap-4 py-6 ${pad}`}>
          {batches.length > 1 && (
            <div>
              <p className="mb-3 text-[13px] text-muted">Earlier runs this session</p>
              <ul className="flex flex-wrap gap-2">
                {[...batches].reverse().map((batch) => {
                  const selected = !pending && batch.id === activeBatch?.id;
                  return (
                    <li key={batch.id} className="min-w-0 max-w-full">
                      <button
                        type="button"
                        aria-pressed={selected}
                        disabled={!!pending}
                        onClick={() => onSelectBatch(batch.id)}
                        title={fullRunLabel(batch)}
                        className="flex h-8 max-w-full items-center rounded-full border border-border px-3 text-[13px] text-muted transition-[transform,color,border-color] duration-150 ease-out-soft hover:text-fg motion-safe:active:scale-[0.97] disabled:opacity-50 aria-pressed:border-fg aria-pressed:text-fg [@media(pointer:coarse)]:h-10"
                      >
                        {/* The stack truncates; the time never does, so runs with the same stack stay tellable apart. */}
                        <span className="min-w-0 truncate">{runLabel(batch)}</span>
                        <span className="shrink-0 whitespace-pre"> · {timeAgo(batch.createdAt, now)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-faint">
            <p>Written by Gemini. Check the details before you start.</p>
            {/* Stays in place (disabled) while a run is writing instead of disappearing. */}
            <Action variant="ghost" onClick={onClear} disabled={!!pending}>Clear history</Action>
          </div>
        </div>
      )}
    </section>
  );
}
