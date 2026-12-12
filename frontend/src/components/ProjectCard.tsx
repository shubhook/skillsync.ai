import { ReactNode, useId, useState } from 'react';
import { useBookmarks } from '../context/BookmarksContext';
import { useToast } from '../context/ToastContext';
import { STATUS_OPTIONS } from '../data/catalog';
import { projectToMarkdown } from '../lib/markdown';
import { isSafeUrl } from '../lib/url';
import type { BookmarkedProject, BookmarkStatus, RefineDirection, ResultProject } from '../types';
import Action from './ui/Action';
import Card from './ui/Card';
import DifficultyMeter from './ui/DifficultyMeter';
import Menu from './ui/Menu';
import Segmented from './ui/Segmented';
import {
  ArrowDownIcon, ArrowUpIcon, ArrowUpRightIcon, BookmarkIcon, ChevronDownIcon, CopyIcon, CornerDownRightIcon, LayersIcon, SlidersIcon, TrashIcon,
} from './icons';

const DIRECTION_LABELS: Record<RefineDirection, string> = {
  similar: 'Like',
  easier: 'Easier version of',
  harder: 'Harder version of',
};

type ProjectCardProps =
  | { mode: 'result'; project: ResultProject; refining?: RefineDirection; onRefine: (direction: RefineDirection) => void }
  | { mode: 'bookmark'; project: BookmarkedProject; onStatusChange: (status: BookmarkStatus) => void; onRemove: () => void };

// A project brief: what it takes (difficulty, time), what it is, what it's built with.
// Details hold what you'll learn, resources, and the README copy. Results render as
// cells of the framed idea grid; bookmarks as compact cards.
export default function ProjectCard(props: ProjectCardProps) {
  const { project, mode } = props;
  const detailsId = useId();
  const [expanded, setExpanded] = useState(false);
  const { isBookmarked, toggleBookmark, restoreBookmarks } = useBookmarks();
  const toast = useToast();
  const saved = isBookmarked(project);
  const cell = mode === 'result';

  const variationOf = mode === 'result' ? props.project.variationOf : undefined;
  const refining = mode === 'result' ? props.refining : undefined;

  const copyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(projectToMarkdown(project));
      toast({ message: 'Copied as Markdown, ready to paste into a README' });
    } catch {
      toast({ message: 'Could not copy. Your browser blocked clipboard access.', tone: 'error' });
    }
  };

  const toggleSave = () => {
    const removed = toggleBookmark(project);
    if (removed) {
      toast({ message: 'Removed from bookmarks', action: { label: 'Undo', onClick: () => restoreBookmarks([removed]) } });
    } else {
      toast({ message: 'Saved to bookmarks', action: { label: 'Undo', onClick: () => toggleBookmark(project) } });
    }
  };

  return (
    <Card density={cell ? 'cell' : 'compact'}>
      <div className="flex items-center justify-between gap-3">
        <p className="flex min-w-0 items-center gap-1.5 text-[13px] text-muted">
          <DifficultyMeter difficulty={project.difficulty} />
          <span className="ml-0.5 text-fg">{project.difficulty}</span>
          {project.estimatedTime && (
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="text-faint" aria-hidden="true">·</span>
              <span className="truncate" title={project.estimatedTime}>{project.estimatedTime}</span>
            </span>
          )}
        </p>
        {mode === 'result' && (
          <Menu
            align="end"
            disabled={!!refining}
            trigger={<><SlidersIcon className="h-4 w-4 text-muted" /> Refine</>}
            items={[
              { label: 'More like this', icon: <LayersIcon className="h-4 w-4" />, onSelect: () => props.onRefine('similar') },
              { label: 'Easier version', icon: <ArrowDownIcon className="h-4 w-4" />, onSelect: () => props.onRefine('easier'), disabled: project.difficulty === 'Beginner' },
              { label: 'Harder version', icon: <ArrowUpIcon className="h-4 w-4" />, onSelect: () => props.onRefine('harder'), disabled: project.difficulty === 'Advanced' },
            ]}
          />
        )}
        {mode === 'bookmark' && (
          <Action variant="icon" onClick={props.onRemove} aria-label={`Remove ${project.title} from bookmarks`} title="Remove" className="-my-1 -mr-2">
            <TrashIcon className="h-4 w-4" />
          </Action>
        )}
      </div>

      {variationOf && (
        <p className="mt-3 flex items-center gap-1 text-xs text-accent">
          <CornerDownRightIcon className="h-3.5 w-3.5 flex-none" />
          <span className="truncate" title={variationOf.title}>{DIRECTION_LABELS[variationOf.direction]} "{variationOf.title}"</span>
        </p>
      )}

      <h3
        className={`font-semibold text-fg [overflow-wrap:break-word] ${
          cell ? `${variationOf ? 'mt-1.5' : 'mt-4'} text-[20px] leading-tight tracking-[-0.02em]` : 'mt-2 text-base font-medium leading-snug'
        }`}
      >
        {project.title}
      </h3>

      {project.description && (
        <p className={`mt-2 text-[15px] leading-relaxed text-muted [overflow-wrap:break-word] ${expanded ? '' : 'line-clamp-4'}`}>{project.description}</p>
      )}

      {project.techStack.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Tech stack">
          {project.techStack.map((tech, i) => (
            <li key={i} className="min-w-0 rounded-full border border-border px-2 py-0.5 font-mono text-xs text-muted [overflow-wrap:anywhere]">{tech}</li>
          ))}
        </ul>
      )}

      <div id={detailsId} hidden={!expanded} className="mt-5 space-y-5 border-t border-border pt-4">
        {project.learningOutcomes.length > 0 && (
          <div>
            <h4 className="mb-2 text-[13px] font-medium text-fg">What you'll learn</h4>
            <ul className="space-y-1.5">
              {project.learningOutcomes.map((outcome, i) => (
                <li key={i} className="flex gap-2.5 text-sm text-muted">
                  <span className="mt-2 h-1 w-1 flex-none bg-faint" aria-hidden="true" />
                  <span className="min-w-0 [overflow-wrap:anywhere]">{outcome}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {project.resources.length > 0 && (
          <div>
            <h4 className="mb-2 text-[13px] font-medium text-fg">Resources</h4>
            <ul className="divide-y divide-border border-y border-border">
              {project.resources.map((resource, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-sm leading-snug text-fg [overflow-wrap:anywhere]">{resource.name}</p>
                    <p className="text-xs text-faint">{resource.type}</p>
                  </div>
                  {isSafeUrl(resource.url) ? (
                    <Action as="a" variant="link" href={resource.url} target="_blank" rel="noopener noreferrer" className="shrink-0">
                      Open <ArrowUpRightIcon className="h-3.5 w-3.5" />
                      <span className="sr-only"> {resource.name} (opens in a new tab)</span>
                    </Action>
                  ) : (
                    <span className="shrink-0 text-xs text-faint">No link</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* mt-auto pins the actions to the bottom so cells in a row line up. */}
      <div className={`flex min-w-0 flex-wrap items-center gap-2 ${cell ? 'mt-auto pt-6' : 'mt-4'}`}>
        {mode === 'bookmark' && (
          <div className="min-w-0 max-w-full flex-1 basis-60">
            <Segmented
              label={`Status of ${project.title}`}
              hideLabel
              includeAny={false}
              options={STATUS_OPTIONS}
              value={props.project.status}
              onChange={(status) => status && props.onStatusChange(status)}
            />
          </div>
        )}

        <Action variant="ghost" onClick={() => setExpanded((e) => !e)} aria-expanded={expanded} aria-controls={detailsId}>
          Details
          <ChevronDownIcon className={`h-4 w-4 text-muted transition-transform duration-200 ease-out-soft ${expanded ? 'rotate-180' : ''}`} />
        </Action>

        <div className="ml-auto flex items-center gap-1">
          <Action variant="icon" onClick={copyMarkdown} aria-label={`Copy ${project.title} as a README`} title="Copy as README">
            <CopyIcon className="h-4 w-4" />
          </Action>
          {mode === 'result' && (
            <Action
              variant="icon"
              onClick={toggleSave}
              aria-pressed={saved}
              aria-label={saved ? `Remove ${project.title} from bookmarks` : `Save ${project.title} to bookmarks`}
              title={saved ? 'Saved' : 'Save'}
              className="-mr-2"
            >
              <BookmarkIcon className="h-4 w-4" filled={saved} />
            </Action>
          )}
        </div>
      </div>
    </Card>
  );
}

// A 10 x 3 dot grid that lights up dot by dot, a loader in the same dot-matrix
// language as the hero. Delays come from a fixed scramble so it doesn't read as a sweep.
export function PixelLoader() {
  return (
    <div className="grid w-max grid-cols-[repeat(10,6px)] gap-[3px]" aria-hidden="true">
      {Array.from({ length: 30 }, (_, i) => (
        <span key={i} className="h-1.5 w-1.5 animate-pixel bg-fg" style={{ animationDelay: `${((i * 7) % 30) * 40}ms` }} />
      ))}
    </div>
  );
}

// Placeholder for a result cell while Gemini writes it. `status` says what's being written.
export function SkeletonCard({ status }: { status?: ReactNode }) {
  return (
    <Card as="div" density="cell" className="min-h-[220px] justify-center gap-4 lg:min-h-[360px]">
      <PixelLoader />
      {status && <p role="status" className="text-[13px] text-muted">{status}</p>}
    </Card>
  );
}
