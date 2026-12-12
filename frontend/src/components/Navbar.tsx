import { useBookmarks } from '../context/BookmarksContext';
import { onLinkClick, Route } from '../lib/router';
import LogoMark from './LogoMark';
import { BookmarkIcon } from './icons';

interface NavbarProps {
  route: Route;
}

export default function Navbar({ route }: NavbarProps) {
  const { bookmarks } = useBookmarks();

  return (
    <header>
      <nav className="mx-auto flex h-16 max-w-page items-center justify-between px-4 sm:px-6" aria-label="Main">
        <a href="/" onClick={onLinkClick} className="flex items-center gap-2 rounded-tight text-base font-semibold tracking-[-0.01em] text-fg">
          <LogoMark className="h-6 w-6 shrink-0" />
          SkillSync
        </a>
        <div className="flex items-center gap-1">
          <a
            href="/ideas"
            onClick={onLinkClick}
            aria-current={route === 'ideas' ? 'page' : undefined}
            className="rounded-tight px-3 py-1.5 text-[13px] text-muted transition-colors hover:text-fg aria-[current=page]:text-fg"
          >
            Ideas
          </a>
          <a
            href="/saved"
            onClick={onLinkClick}
            aria-current={route === 'saved' ? 'page' : undefined}
            aria-label={bookmarks.length > 0 ? `Saved, ${bookmarks.length} ${bookmarks.length === 1 ? 'idea' : 'ideas'}` : 'Saved'}
            className="action aria-[current=page]:border-fg"
            data-variant="ghost"
          >
            <BookmarkIcon className="h-4 w-4 text-muted" />
            <span className="hidden sm:inline">Saved</span>
            {bookmarks.length > 0 && <span className="font-mono text-xs tabular-nums text-muted">{bookmarks.length}</span>}
          </a>
          <a
            href="https://github.com/shubhook/skillsync.ai"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden rounded-tight px-3 py-1.5 text-[13px] text-muted transition-colors hover:text-fg sm:inline"
          >
            GitHub
          </a>
        </div>
      </nav>
    </header>
  );
}
