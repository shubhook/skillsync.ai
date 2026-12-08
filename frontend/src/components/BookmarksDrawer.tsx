import { KeyboardEvent, useEffect, useRef, useState } from 'react';
import { useBookmarks } from '../context/BookmarksContext';
import { useToast } from '../context/ToastContext';
import { STATUS_OPTIONS } from '../data/catalog';
import { bookmarksToMarkdown, downloadText } from '../lib/markdown';
import type { BookmarkStatus } from '../types';
import ProjectCard from './ProjectCard';
import Action from './ui/Action';
import Segmented from './ui/Segmented';
import { BookmarkIcon, CloseIcon, DownloadIcon } from './icons';

interface BookmarksDrawerProps {
  open: boolean;
  onClose: () => void;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function BookmarksDrawer({ open, onClose }: BookmarksDrawerProps) {
  const { bookmarks, removeBookmark, restoreBookmarks, setStatus, clearAllBookmarks } = useBookmarks();
  const toast = useToast();
  const panelRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<BookmarkStatus | 'all'>('all');
  // Stays mounted for the exit animation after `open` turns false.
  const [mounted, setMounted] = useState(open);
  const closing = mounted && !open;

  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const timer = window.setTimeout(() => setMounted(false), 200);
    return () => window.clearTimeout(timer);
  }, [open]);

  // Lock page scroll, focus the panel, and give focus back to the opener on close.
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    panelRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    return () => {
      document.body.style.overflow = overflow;
      opener?.focus();
    };
  }, [open]);

  if (!mounted && !open) return null;

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== 'Tab' || !panelRef.current) return;
    // Keep Tab focus inside the dialog.
    const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => !el.closest('[hidden]'));
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const visible = filter === 'all' ? bookmarks : bookmarks.filter((b) => b.status === filter);
  const count = (status: BookmarkStatus) => bookmarks.filter((b) => b.status === status).length;

  const clearAll = () => {
    const previous = bookmarks;
    clearAllBookmarks();
    toast({ message: `Removed ${previous.length} ${previous.length === 1 ? 'bookmark' : 'bookmarks'}`, action: { label: 'Undo', onClick: () => restoreBookmarks(previous) } });
  };

  const remove = (id: string) => {
    const removed = bookmarks.find((b) => b.id === id);
    removeBookmark(id);
    if (removed) toast({ message: 'Removed from bookmarks', action: { label: 'Undo', onClick: () => restoreBookmarks([removed]) } });
  };

  const exportMarkdown = () => {
    downloadText('skillsync-projects.md', bookmarksToMarkdown(bookmarks));
    toast({ message: 'Downloaded skillsync-projects.md' });
  };

  const filters: { value: BookmarkStatus | 'all'; label: string; tone?: BookmarkStatus; count: number }[] = [
    { value: 'all', label: 'All', count: bookmarks.length },
    ...STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label, tone: o.tone, count: count(o.value) })),
  ];

  return (
    // While closing, the drawer ignores input so a fast second click lands on the page.
    <div className={`fixed inset-0 z-50 ${closing ? 'pointer-events-none' : ''}`} onKeyDown={onKeyDown} inert={closing}>
      <div className={`absolute inset-0 bg-black/40 ${closing ? 'animate-fade-out' : 'animate-fade-in'}`} onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bookmarks-title"
        className={`absolute inset-y-0 right-0 flex w-full max-w-xl flex-col border-l border-border bg-bg pr-[env(safe-area-inset-right,0px)] pt-[env(safe-area-inset-top,0px)] shadow-pop ${closing ? 'animate-slide-out' : 'animate-slide-in'}`}
      >
        <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-4">
          <div className="min-w-0">
            <h2 id="bookmarks-title" className="text-[17px] font-medium text-fg">Bookmarks</h2>
            <p className="text-[13px] text-muted">
              {bookmarks.length} {bookmarks.length === 1 ? 'project' : 'projects'}
            </p>
          </div>
          <div className="flex flex-none items-center gap-2">
            {bookmarks.length > 0 && (
              <>
                <Action variant="ghost" onClick={exportMarkdown} aria-label="Export as Markdown" className="max-sm:w-8 max-sm:px-0">
                  <DownloadIcon className="h-4 w-4 text-muted" /> <span className="max-sm:hidden">Export</span>
                </Action>
                <Action variant="ghost" onClick={clearAll} className="whitespace-nowrap">Clear all</Action>
              </>
            )}
            <Action variant="icon" onClick={onClose} aria-label="Close bookmarks" title="Close">
              <CloseIcon className="h-4 w-4" />
            </Action>
          </div>
        </div>

        {bookmarks.length > 0 && (
          <div className="overflow-x-auto overscroll-x-contain border-b border-border px-5 pb-4">
            <Segmented
              label="Filter by status"
              hideLabel
              includeAny={false}
              options={filters}
              value={filter}
              onChange={(value) => setFilter(value ?? 'all')}
            />
          </div>
        )}

        <div className="flex-1 overflow-y-auto overscroll-contain p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]">
          {bookmarks.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <BookmarkIcon className="mb-3 h-6 w-6 text-faint" />
              <h3 className="text-[15px] font-medium text-fg">No bookmarks yet</h3>
              <p className="mt-1 max-w-xs text-[13px] text-muted">Save an idea with the bookmark button, then mark it Building or Done as you go.</p>
            </div>
          ) : visible.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted">Nothing marked as {STATUS_OPTIONS.find((o) => o.value === filter)?.label.toLowerCase()} yet.</p>
          ) : (
            <div className="space-y-3">
              {visible.map((bookmark) => (
                <ProjectCard
                  key={bookmark.id}
                  mode="bookmark"
                  project={bookmark}
                  onStatusChange={(status) => setStatus(bookmark.id, status)}
                  onRemove={() => remove(bookmark.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
