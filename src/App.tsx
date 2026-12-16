import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Dumbbell,
  GraduationCap,
  Home as HomeIcon,
  Moon,
  MoreHorizontal,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import Home from './pages/Home';
import Sleep from './pages/Sleep';
import Deen from './pages/Deen';
import Fitness from './pages/Fitness';
import Study from './pages/Study';
import { MoreMenu, MoreView } from './pages/More';
import { useSettings } from './lib/hooks';
import { MORE_ITEMS, type Route } from './lib/types';

const TABS: { id: Route; label: string; icon: LucideIcon }[] = [
  { id: 'home', label: 'Home', icon: HomeIcon },
  { id: 'sleep', label: 'Sleep', icon: Moon },
  { id: 'deen', label: 'Deen', icon: Sparkles },
  { id: 'fitness', label: 'Fitness', icon: Dumbbell },
  { id: 'study', label: 'Study', icon: GraduationCap },
  { id: 'more', label: 'More', icon: MoreHorizontal },
];

const isMoreSub = (r: Route) => MORE_ITEMS.some((m) => m.id === r);

export default function App() {
  const { settings } = useSettings();
  const [route, setRoute] = useState<Route>('home');

  // Apply the theme by toggling the "dark" class on <html>. "system" follows the OS.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = settings.theme === 'dark' || (settings.theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    if (settings.theme === 'system') {
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [settings.theme]);

  const sub = isMoreSub(route);
  const activeTab: Route = sub ? 'more' : route;
  const title =
    route === 'more'
      ? 'More'
      : sub
        ? MORE_ITEMS.find((m) => m.id === route)?.label ?? ''
        : TABS.find((t) => t.id === route)?.label ?? '';

  let body;
  if (route === 'home') body = <Home go={setRoute} />;
  else if (route === 'sleep') body = <Sleep />;
  else if (route === 'deen') body = <Deen />;
  else if (route === 'fitness') body = <Fitness />;
  else if (route === 'study') body = <Study />;
  else if (route === 'more') body = <MoreMenu go={setRoute} />;
  else body = <MoreView id={route} />;

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col pb-28">
      <header className="flex items-center justify-between gap-3 px-5 pb-4 pt-7">
        <div className="min-w-0">
          <div className="text-[10px] font-semibold uppercase tracking-[0.32em] text-accent">RISE 2027</div>
          <h1 className="truncate text-2xl font-semibold tracking-tight">{title}</h1>
        </div>
        {sub && (
          <button className="btn-ghost flex shrink-0 items-center gap-1.5" onClick={() => setRoute('more')}>
            <ArrowLeft size={15} />
            More
          </button>
        )}
      </header>

      <main className="flex-1 space-y-4 px-4">{body}</main>

      <nav
        className="fixed bottom-0 left-1/2 z-10 flex w-full max-w-md -translate-x-1/2 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)]"
        aria-label="Main navigation"
      >
        {TABS.map((t) => {
          const active = activeTab === t.id;
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setRoute(t.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                active ? 'text-accent' : 'text-muted hover:text-fg'
              }`}
            >
              <Icon size={20} strokeWidth={active ? 2.4 : 1.8} />
              {t.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
