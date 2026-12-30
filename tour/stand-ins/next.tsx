// next/navigation without a server: the page is kept in memory.
const history = [new URLSearchParams(location.search).get('page') ?? '/'];
const listeners = new Set<() => void>();
const changed = () => {
  window.scrollTo(0, 0);
  listeners.forEach((tell) => tell());
};
const clean = (to: string) => to.split('?')[0];

export const currentPath = () => history[history.length - 1];
export const onPath = (tell: () => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};

const router = {
  push: (to: string) => { history.push(clean(to)); changed(); },
  replace: (to: string) => { history[history.length - 1] = clean(to); changed(); },
  back: () => { if (history.length > 1) history.pop(); else history[0] = '/'; changed(); },
};
export const useRouter = () => router;
export const usePathname = () => currentPath();
export const useSearchParams = () => new URLSearchParams();
