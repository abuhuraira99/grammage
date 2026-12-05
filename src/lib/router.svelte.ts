/**
 * A small History API router. The site has a handful of routes and no nested
 * layouts, so a dependency would weigh more than it saves.
 */

export type RouteId = 'home' | 'studio' | 'label' | 'grid' | 'claims' | 'compare' | 'method' | 'not-found';

const PATHS: Record<string, RouteId> = {
  '/': 'home',
  '/studio': 'studio',
  '/label': 'label',
  '/grid': 'grid',
  '/claims': 'claims',
  '/compare': 'compare',
  '/method': 'method',
};

export const TITLES: Record<RouteId, string> = {
  home: 'Grammage · The carbon label for software',
  studio: 'Label studio · Grammage',
  label: 'Carbon label · Grammage',
  grid: 'Grid · Grammage',
  claims: 'Claims checker · Grammage',
  compare: 'Totals or intensity · Grammage',
  method: 'Method · Grammage',
  'not-found': 'Not found · Grammage',
};

function resolve(pathname: string): RouteId {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return PATHS[clean] ?? 'not-found';
}

class Router {
  route = $state<RouteId>(resolve(location.pathname));
  hash = $state(location.hash);
  path = $state(location.pathname);

  constructor() {
    addEventListener('popstate', () => this.sync());
    addEventListener('hashchange', () => (this.hash = location.hash));
    document.addEventListener('click', (e) => this.intercept(e));
  }

  private sync() {
    this.route = resolve(location.pathname);
    this.hash = location.hash;
    this.path = location.pathname;
  }

  go(href: string, opts: { replace?: boolean } = {}) {
    const url = new URL(href, location.href);
    if (url.origin !== location.origin) {
      location.href = url.href;
      return;
    }
    const samePage = url.pathname === location.pathname;
    if (opts.replace) history.replaceState(null, '', url);
    else history.pushState(null, '', url);
    this.sync();
    if (!samePage || !url.hash) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }

  private intercept(e: MouseEvent) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.('a');
    if (!a || a.target || a.hasAttribute('download') || a.getAttribute('rel')?.includes('external')) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    const url = new URL(href, location.href);
    if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
    // In-page anchors on the same route scroll natively.
    if (url.pathname === location.pathname && url.hash && !url.hash.startsWith('#t=')) return;
    e.preventDefault();
    this.go(url.pathname + url.search + url.hash);
  }
}

export const router = new Router();
