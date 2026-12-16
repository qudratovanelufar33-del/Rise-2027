import { useEffect, useState, type CSSProperties } from 'react';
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
import { useRecords, useSettings } from './lib/hooks';
import { blocksFor, hm } from './lib/blocks';
import { dateKey } from './lib/utils';
import { Reminders } from './components/Reminders';
import { makeT } from './lib/i18n';
import { MORE_ITEMS, type Route } from './lib/types';

const TABS: { id: Route; icon: LucideIcon }[] = [
  { id: 'home', icon: HomeIcon },
  { id: 'sleep', icon: Moon },
  { id: 'deen', icon: Sparkles },
  { id: 'fitness', icon: Dumbbell },
  { id: 'study', icon: GraduationCap },
  { id: 'more', icon: MoreHorizontal },
];

const SOFT: CSSProperties = { background: 'color-mix(in srgb, var(--accent) 16%, transparent)' };
const isMoreSub = (r: Route) => MORE_ITEMS.some((m) => m.id === r);

export default function App() {
  const { settings } = useSettings();
  const rows = useRecords();
  const t = makeT(settings.language);
  const [route, setRoute] = useState<Route>('home');
  // Welcome screen: about 3 s on launch with a gentle staggered entrance. Tap to skip.
  const [intro, setIntro] = useState<'show' | 'leave' | 'done'>('show');

  useEffect(() => {
    const a = setTimeout(() => setIntro('leave'), 2800);
    const b = setTimeout(() => setIntro('done'), 3400);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, []);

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

  const introBlocks = blocksFor(rows, dateKey()).slice(0, 3);

  const sub = isMoreSub(route);
  const activeTab: Route = sub ? 'more' : route;
  const title = sub ? t(`more.${route}`) : t(`tab.${route}`);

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
      <Reminders />
      {intro !== 'done' && (
        <div
          onClick={() => setIntro('done')}
          className={`fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center gap-6 bg-bg px-8 text-center transition-opacity duration-500 ${
            intro === 'leave' ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div className="anim-rise" style={{ animationDelay: '0ms' }}>
            {settings.avatar ? (
              <img src={settings.avatar} alt="" className="h-28 w-28 rounded-full object-cover ring-4 ring-accent/30" />
            ) : (
              <div className="flex h-28 w-28 items-center justify-center rounded-full text-4xl font-semibold text-accent" style={SOFT}>
                R
              </div>
            )}
          </div>
          <div className="anim-rise" style={{ animationDelay: '180ms' }}>
            <div className="text-2xl font-semibold">
              {settings.displayName ? t('app.welcome', { name: settings.displayName }) : t('app.welcomePlain')}
            </div>
            <div className="mt-1 text-sm text-muted">{t('app.slogan')}</div>
          </div>
          <div className="anim-rise w-full max-w-xs" style={{ animationDelay: '360ms' }}>
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">{t('intro.today')}</div>
            {introBlocks.length === 0 ? (
              <p className="text-sm text-muted">{t('intro.none')}</p>
            ) : (
              <div className="space-y-2">
                {introBlocks.map((b, i) => (
                  <div
                    key={b.id}
                    className="anim-rise flex items-center justify-between rounded-xl bg-card px-3 py-2.5 text-left text-sm"
                    style={{ borderLeft: `4px solid ${b.color}`, animationDelay: `${480 + i * 140}ms` }}
                  >
                    <span className="truncate font-medium">{b.title}</span>
                    <span className="ml-3 shrink-0 text-xs tabular-nums" style={{ color: b.color }}>
                      {hm(b.start)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <header className="flex items-center justify-between gap-3 px-5 pb-4 pt-7">
        <div className="min-w-0">
          <div className="text-[10px] font-semibold uppercase tracking-[0.32em] text-accent">RISE 2027</div>
          <h1 className="truncate text-2xl font-semibold tracking-tight">{title}</h1>
        </div>
        {sub && (
          <button className="btn-ghost flex shrink-0 items-center gap-1.5" onClick={() => setRoute('more')}>
            <ArrowLeft size={15} />
            {t('tab.more')}
          </button>
        )}
      </header>

      <main className="flex-1 space-y-4 px-4">{body}</main>

      <nav
        className="fixed bottom-0 left-1/2 z-10 flex w-full max-w-md -translate-x-1/2 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)]"
        aria-label="Main navigation"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setRoute(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                active ? 'text-accent' : 'text-muted hover:text-fg'
              }`}
            >
              <Icon size={20} strokeWidth={active ? 2.4 : 1.8} />
              {t(`tab.${tab.id}`)}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
