import { useState } from 'react';
import IdeaGrid from '../components/IdeaGrid';
import ProjectCard from '../components/ProjectCard';
import Action from '../components/ui/Action';
import Segmented from '../components/ui/Segmented';
import { BookmarkIcon, DownloadIcon } from '../components/icons';
import { useBookmarks } from '../context/BookmarksContext';
import { useToast } from '../context/ToastContext';
import { STATUS_OPTIONS } from '../data/catalog';
import { onLinkClick } from '../lib/router';
import { bookmarksToMarkdown, downloadText } from '../lib/markdown';
import type { BookmarkStatus } from '../types';

const pad = 'px-4 sm:px-6 lg:px-10';
// Cells are tall, so a long list renders in pages instead of all at once.
const PAGE_SIZE = 24;

// /saved: the ideas you kept, filtered by status, each with a status switch.
export default function SavedPage() {
  const { bookmarks, removeBookmark, restoreBookmarks, setStatus, clearAllBookmarks } = useBookmarks();
  const toast = useToast();
  const [filter, setFilter] = useState<BookmarkStatus | 'all'>('all');
  const [limit, setLimit] = useState(PAGE_SIZE);

  const matching = filter === 'all' ? bookmarks : bookmarks.filter((b) => b.status === filter);
  const visible = matching.slice(0, limit);
  const remaining = matching.length - visible.length;
  const count = (status: BookmarkStatus) => bookmarks.filter((b) => b.status === status).length;
  const filters: { value: BookmarkStatus | 'all'; label: string; tone?: BookmarkStatus; count: number }[] = [
    { value: 'all', label: 'All', count: bookmarks.length },
    ...STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label, tone: o.tone, count: count(o.value) })),
  ];

  const remove = (id: string) => {
    const removed = bookmarks.find((b) => b.id === id);
    removeBookmark(id);
    if (removed) toast({ message: 'Removed from saved', action: { label: 'Undo', onClick: () => restoreBookmarks([removed]) } });
  };

  const clearAll = () => {
    const previous = bookmarks;
    clearAllBookmarks();
    setFilter('all');
    toast({ message: `Removed ${previous.length} saved ${previous.length === 1 ? 'idea' : 'ideas'}`, action: { label: 'Undo', onClick: () => restoreBookmarks(previous) } });
  };

  const exportMarkdown = () => {
    downloadText('skillsync-projects.md', bookmarksToMarkdown(bookmarks));
    toast({ message: 'Downloaded skillsync-projects.md' });
  };

  return (
    <>
      <div className={`flex flex-wrap items-end justify-between gap-4 pb-6 pt-8 lg:pt-10 ${pad}`}>
        <h1 className="min-w-0">
          {bookmarks.length > 0 && (
            <span className="block text-[13px] font-normal text-muted">
              {bookmarks.length} {bookmarks.length === 1 ? 'idea' : 'ideas'}
            </span>
          )}
          <span className="block text-[22px] font-semibold leading-snug tracking-[-0.02em] text-fg">Saved ideas</span>
        </h1>
        {bookmarks.length > 0 && (
          <div className="flex gap-2">
            <Action variant="ghost" onClick={exportMarkdown}>
              <DownloadIcon className="h-4 w-4 text-muted" /> Export Markdown
            </Action>
            <Action variant="ghost" onClick={clearAll}>Clear all</Action>
          </div>
        )}
      </div>

      {bookmarks.length > 0 && (
        <div className={`overflow-x-auto overscroll-x-contain border-t border-border py-4 ${pad}`}>
          <div className="max-w-lg">
            <Segmented
              label="Filter by status"
              hideLabel
              includeAny={false}
              options={filters}
              value={filter}
              onChange={(value) => {
                setFilter(value ?? 'all');
                setLimit(PAGE_SIZE);
              }}
            />
          </div>
        </div>
      )}

      {bookmarks.length === 0 ? (
        <div className={`frame-section flex flex-col items-center py-16 text-center ${pad}`}>
          <BookmarkIcon className="mb-3 h-6 w-6 text-faint" />
          <h2 className="text-[15px] font-medium text-fg">Nothing saved yet</h2>
          <p className="mt-1 max-w-xs text-[13px] text-muted">Save an idea with its bookmark button, then mark it Building or Done as you go.</p>
          <Action as="a" variant="ghost" href="/" onClick={onLinkClick} className="mt-4">Pick a stack</Action>
        </div>
      ) : visible.length === 0 ? (
        <p className={`frame-section py-16 text-center text-sm text-muted ${pad}`}>
          Nothing marked {STATUS_OPTIONS.find((o) => o.value === filter)?.label.toLowerCase()} yet.
        </p>
      ) : (
        <IdeaGrid>
          {visible.map((bookmark) => (
            <div key={bookmark.id} className="grid min-w-0 grid-cols-1">
              <ProjectCard
                mode="bookmark"
                project={bookmark}
                onStatusChange={(status) => setStatus(bookmark.id, status)}
                onRemove={() => remove(bookmark.id)}
              />
            </div>
          ))}
        </IdeaGrid>
      )}

      {remaining > 0 && (
        <div className={`frame-section flex justify-center py-6 ${pad}`}>
          <Action variant="ghost" onClick={() => setLimit((n) => n + PAGE_SIZE)}>
            Show {Math.min(PAGE_SIZE, remaining)} more <span className="text-muted">of {remaining}</span>
          </Action>
        </div>
      )}
    </>
  );
}
