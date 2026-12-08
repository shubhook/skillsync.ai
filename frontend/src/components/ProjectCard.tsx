import { ReactNode, useId, useState } from 'react';
import { useBookmarks } from '../context/BookmarksContext';
import { useToast } from '../context/ToastContext';
import { STATUS_OPTIONS } from '../data/catalog';
import { projectToMarkdown } from '../lib/markdown';
import { isSafeUrl } from '../lib/url';
import type { BookmarkedProject, BookmarkStatus, Project, RefineDirection, ResultProject } from '../types';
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
  | { mode: 'bookmark'; project: BookmarkedProject; onStatusChange: (status: BookmarkStatus) => void; onRemove: () => void }
  | { mode: 'sample'; project: Project };

// A project brief: what it takes (difficulty, time), what it is, what it's built with.
// Details hold what you'll learn, resources, and the README copy.
export default function ProjectCard(props: ProjectCardProps) {
  const { project, mode } = props;
  const detailsId = useId();
  const [expanded, setExpanded] = useState(false);
  const { isBookmarked, toggleBookmark, restoreBookmarks } = useBookmarks();
  const toast = useToast();
  const saved = isBookmarked(project);

  const variationOf = mode === 'result' ? props.project.variationOf : undefined;
  const refining = mode === 'result' ? props.refining : undefined;
  const starter = project.resources.find((r) => isSafeUrl(r.url));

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
    <Card density={mode === 'bookmark' ? 'compact' : 'default'}>
      <div className="flex items-center justify-between gap-3">
        <p className="flex min-w-0 items-center gap-1.5 text-[13px] text-muted">
          <DifficultyMeter difficulty={project.difficulty} />
          <span className="ml-0.5 text-fg">{project.difficulty}</span>
          {[project.estimatedTime, mode === 'sample' && 'Example'].filter(Boolean).map((part) => (
            <span key={String(part)} className="flex min-w-0 items-center gap-1.5">
              <span className="text-faint" aria-hidden="true">·</span>
              <span className="truncate" title={String(part)}>{part}</span>
            </span>
          ))}
        </p>
        {mode === 'result' && (
          <Action
            variant="icon"
            onClick={toggleSave}
            aria-pressed={saved}
            aria-label={saved ? `Remove ${project.title} from bookmarks` : `Save ${project.title} to bookmarks`}
            title={saved ? 'Saved' : 'Save'}
            className="-my-1 -mr-2"
          >
            <BookmarkIcon className="h-4 w-4" filled={saved} />
          </Action>
        )}
        {mode === 'bookmark' && (
          <Action variant="icon" onClick={props.onRemove} aria-label={`Remove ${project.title} from bookmarks`} title="Remove" className="-my-1 -mr-2">
            <TrashIcon className="h-4 w-4" />
          </Action>
        )}
      </div>

      <h3 className={`mt-2 font-medium leading-snug text-fg [overflow-wrap:anywhere] ${mode === 'bookmark' ? 'text-base' : 'text-[17px]'}`}>{project.title}</h3>

      {variationOf && (
        <p className="mt-1 flex items-center gap-1 text-xs text-muted">
          <CornerDownRightIcon className="h-3.5 w-3.5 flex-none text-faint" />
          <span className="truncate" title={variationOf.title}>{DIRECTION_LABELS[variationOf.direction]} "{variationOf.title}"</span>
        </p>
      )}

      {project.description && (
        <p className={`mt-2 text-sm leading-relaxed text-muted [overflow-wrap:anywhere] ${expanded ? '' : 'line-clamp-3'}`}>{project.description}</p>
      )}

      {project.techStack.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs text-muted" aria-label="Tech stack">
          {project.techStack.map((tech, i) => <li key={i} className="min-w-0 [overflow-wrap:anywhere]">{tech}</li>)}
        </ul>
      )}

      <div id={detailsId} hidden={!expanded} className="mt-4 space-y-5 border-t border-border pt-4">
        {project.learningOutcomes.length > 0 && (
          <div>
            <h4 className="mb-2 text-[13px] font-medium text-fg">What you'll learn</h4>
            <ul className="space-y-1.5">
              {project.learningOutcomes.map((outcome, i) => (
                <li key={i} className="flex gap-2.5 text-sm text-muted">
                  <span className="mt-2 h-1 w-1 flex-none rounded-full bg-faint" aria-hidden="true" />
                  <span className="min-w-0 [overflow-wrap:anywhere]">{outcome}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {project.resources.length > 0 && (
          <div>
            <h4 className="mb-2 text-[13px] font-medium text-fg">Resources</h4>
            <ul className="divide-y divide-border rounded-mid border border-border">
              {project.resources.map((resource, i) => (
                <li key={i} className="flex items-center justify-between gap-3 px-3 py-2.5">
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
        {mode !== 'sample' && (
          <Action variant="ghost" onClick={copyMarkdown}>
            <CopyIcon className="h-4 w-4 text-muted" /> Copy as README
          </Action>
        )}
      </div>

      <div className="mt-4 flex min-w-0 flex-wrap items-center gap-2">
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

        {mode === 'result' && (
          <Menu
            disabled={!!refining}
            trigger={<><SlidersIcon className="h-4 w-4 text-muted" /> Adjust</>}
            items={[
              { label: 'More like this', icon: <LayersIcon className="h-4 w-4" />, onSelect: () => props.onRefine('similar') },
              { label: 'Easier version', icon: <ArrowDownIcon className="h-4 w-4" />, onSelect: () => props.onRefine('easier'), disabled: project.difficulty === 'Beginner' },
              { label: 'Harder version', icon: <ArrowUpIcon className="h-4 w-4" />, onSelect: () => props.onRefine('harder') },
            ]}
          />
        )}

        {starter && mode !== 'bookmark' && (
          <Action as="a" variant="link" href={starter.url} target="_blank" rel="noopener noreferrer" className="ml-auto">
            Starter docs <ArrowUpRightIcon className="h-3.5 w-3.5" />
            <span className="sr-only"> for {project.title}: {starter.name} (opens in a new tab)</span>
          </Action>
        )}
      </div>

    </Card>
  );
}

// Placeholder for a result card. Each row has the height of the matching row in ProjectCard
// (meta, one title line, three clamped description lines, tech stack, actions),
// so the card that replaces it doesn't push the page around. `status` replaces the meta row.
export function SkeletonCard({ status }: { status?: ReactNode }) {
  const bar = 'rounded-[4px] bg-[linear-gradient(90deg,rgb(var(--c-surface-2))_0%,rgb(var(--c-border))_50%,rgb(var(--c-surface-2))_100%)] bg-[length:200%_100%] animate-shimmer';
  const line = (height: string, width: string, bar_ = 'h-3') => (
    <div className={`flex ${height} items-center`} aria-hidden="true"><div className={`${bar_} ${width} ${bar}`} /></div>
  );
  return (
    <Card as="div">
      {status ? (
        <p role="status" className="flex h-6 items-center gap-2 text-[13px] text-muted">{status}</p>
      ) : (
        line('h-6', 'w-36')
      )}
      <div className="mt-2">{line('h-[23.4px]', 'w-3/4', 'h-4')}</div>
      <div className="mt-2">
        {line('h-[22.75px]', 'w-full')}
        {line('h-[22.75px]', 'w-full')}
        {line('h-[22.75px]', 'w-2/3')}
      </div>
      <div className="mt-3">{line('h-4', 'w-48')}</div>
      <div className="mt-4 flex gap-2" aria-hidden="true">
        <div className={`h-8 w-24 rounded-tight [@media(pointer:coarse)]:h-10 ${bar}`} />
        <div className={`h-8 w-24 rounded-tight [@media(pointer:coarse)]:h-10 ${bar}`} />
      </div>
    </Card>
  );
}
