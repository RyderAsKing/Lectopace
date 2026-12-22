import { StrictMode, useEffect, useLayoutEffect, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/nunito';
import './app.css';
import { nextIdea } from './core/ideas';
import { matchBars } from './lib/device';
import { onReminderTap, planReminders } from './lib/remind';
import { openStore } from './store';
import { Provider, go, readAll, useApp, useRoute, type Route } from './ui/app';
import { Goal } from './ui/Goal';
import { Home } from './ui/Home';
import { Idea, useToday } from './ui/Idea';
import { Laps } from './ui/Laps';
import { Library } from './ui/Library';
import { Progress } from './ui/Progress';
import { Reader } from './ui/Reader';
import { Settings } from './ui/Settings';
import { Speed } from './ui/Speed';
import { Why } from './ui/Why';

const SCREENS: Record<Route, ComponentType<{ param: string }>> = { home: Home, idea: Idea, laps: Laps, read: Reader, library: Library, progress: Progress, settings: Settings, speed: Speed, goal: Goal, why: Why };

function Shell() {
  const { settings, known, error } = useApp();
  const { route, param } = useRoute();
  const Screen = SCREENS[route];
  useLayoutEffect(() => {
    const d = document.documentElement.dataset;
    d.type = String(settings.type);
    if (settings.theme === 'auto') delete d.theme; else d.theme = settings.theme;
    matchBars(settings.theme);
  }, [settings.type, settings.theme]);
  const title = nextIdea(known, settings.series)?.title ?? null, done = useToday();
  useEffect(() => { planReminders(settings.remind, title, done); }, [settings.remind, title, done]);
  useEffect(() => onReminderTap(() => go('idea', 'next')), []);
  return <>{error && <p className="alert" role="alert">{error}</p>}<Screen key={`${route}/${param}`} param={param} /></>;
}

const root = createRoot(document.getElementById('root')!);
try {
  const store = await openStore();
  const [first] = await Promise.all([readAll(store), document.fonts.load('500 20px "Nunito Variable"')]);
  root.render(<StrictMode><Provider store={store} first={first}><Shell /></Provider></StrictMode>);
} catch (e) {
  console.error(e);
  root.render(<div className="center"><div className="col mid"><h1>Storage is switched off</h1><p>Lectopace keeps your progress on this device, and this browser won’t let it. Private windows often block this. Open it in a normal window and try again.</p></div></div>);
}
