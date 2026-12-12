import { MouseEvent, useSyncExternalStore } from 'react';

// Three pages don't need a router library. Paths go through the History API, and
// navigate() fires popstate so every useLocation() caller re-renders.
export type Route = 'home' | 'ideas' | 'saved';

export function routeOf(pathname: string): Route {
  const path = pathname.replace(/\/+$/, '') || '/';
  return path === '/ideas' ? 'ideas' : path === '/saved' ? 'saved' : 'home';
}

const subscribe = (onChange: () => void) => {
  window.addEventListener('popstate', onChange);
  return () => window.removeEventListener('popstate', onChange);
};
const snapshot = () => window.location.pathname + window.location.search;

// The current path and query string, e.g. "/ideas?stack=Go".
export function useLocation(): string {
  return useSyncExternalStore(subscribe, snapshot);
}

export function navigate(to: string, { replace = false }: { replace?: boolean } = {}) {
  if (to === snapshot()) return;
  window.history[replace ? 'replaceState' : 'pushState'](null, '', to);
  window.dispatchEvent(new PopStateEvent('popstate'));
  // A new page starts at the top. Back and forward keep the browser's own scroll handling.
  if (!replace) window.scrollTo({ top: 0, behavior: 'instant' });
}

// For <a href> elements inside the app: a plain left click navigates without a reload.
// Cmd/Ctrl/Shift clicks and middle clicks keep their usual new-tab behavior.
export function onLinkClick(e: MouseEvent<HTMLAnchorElement>) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const url = new URL(e.currentTarget.href);
  if (url.origin !== window.location.origin) return;
  e.preventDefault();
  navigate(url.pathname + url.search);
}
