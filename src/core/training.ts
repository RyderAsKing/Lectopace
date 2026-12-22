export type Understood = 'yes' | 'partly' | 'no' | null;
export interface Session {
  id: string;
  at: string; // ISO time
  day: string; // local date, YYYY-MM-DD
  mode: 'idea' | 'laps' | 'free' | 'natural'; // laps = a timed book session, natural = unpaced speed check
  bookId: string;
  title: string;
  words: number;
  ms: number;
  pace: number; // the pace being trained, or the measured speed
  top: number; // fastest pace in the session
  check: 'question' | 'recall' | 'none';
  understood: Understood;
  questionId?: string;
  hard?: boolean; // read at the pace for harder texts
}
export interface Settings {
  pace: number;
  minutes: 5 | 10;
  size: number; // words highlighted together
  type: number; // text size step, 0-3
  theme: 'auto' | 'light' | 'dark';
  bookId: string;
  ready: boolean; // starting speed has been set
  series: 'phone' | 'chatbot' | null; // the ideas being read, null until one is picked
  remind: string | null; // daily reminder, HH:MM
  goal: number | null; // the pace being trained towards
  from: number; // the pace when the goal was set
  hard: number | null; // the pace for harder texts, null until it moves away from the main one
  hardIds: string[]; // books and PDFs marked as harder
}
export const DEFAULTS: Settings = { pace: 220, minutes: 5, size: 4, type: 1, theme: 'auto', bookId: 'alice', ready: false, series: null, remind: null, goal: null, from: 220, hard: null, hardIds: [] };
export const MIN_PACE = 100;
export const MAX_PACE = 700;
export const clampPace = (n: number) => Math.min(MAX_PACE, Math.max(MIN_PACE, Math.round(n / 5) * 5));

export const STEP = 10; // how much one understood session adds
const round25 = (n: number) => Math.round(n / 25) * 25;
/** A goal is always above the current pace, unless that is already the fastest there is. */
export const clampGoal = (n: number, pace: number) => Math.min(MAX_PACE, Math.max(Math.floor(pace / 25) * 25 + 25, round25(n)));
/** About a third faster: ambitious, and still near what people manage while following the text. */
export const suggestGoal = (pace: number) => clampGoal(pace * 1.35, pace);
export const isStretch = (goal: number, pace: number) => goal > pace * 1.5;

export const isHard = (s: Settings, id?: string) => !!id && s.hardIds.includes(id);
export const paceFor = (s: Settings, id?: string) => (isHard(s, id) ? s.hard ?? clampPace(s.pace * 0.8) : s.pace);
export const withPace = (s: Settings, id: string | undefined, pace: number): Partial<Settings> => (isHard(s, id) ? { hard: clampPace(pace) } : { pace: clampPace(pace) });
/** Long words slow everyone down, so they are a fair first guess at a harder text. */
export const looksHard = (words: string[]) => { const w = words.map((x) => x.replace(/[^\p{L}]/gu, '').length).filter(Boolean); return w.length > 0 && w.reduce((a, b) => a + b, 0) / w.length >= 5.1; };

/** How far along the way to the goal, from 0 to 1. */
export const goalShare = (s: Settings) => (!s.goal ? 0 : s.pace >= s.goal ? 1 : Math.min(1, Math.max(0, (s.pace - s.from) / Math.max(1, s.goal - s.from))));
/** Settings after the first speed check: training starts there, and a goal already behind it is dropped. */
export const startAt = (measured: number, goal: number | null) => { const pace = clampPace(measured); return { ready: true, pace, from: pace, goal: goal && goal > pace ? goal : null }; };
export const toGoal = (pace: number, goal: number | null) => (!goal ? '' : pace >= goal ? ` That’s your goal of ${goal} reached.` : ` Your goal is ${goal}.`);

export const LAPS = [
  { name: 'Warm up', hint: 'Read along at an easy pace. Tap anywhere to pause.', share: 0.25, factor: 0.9 },
  { name: 'Sprint', hint: 'A little faster now. Let the words come to you.', share: 0.35, factor: 1.3 },
  { name: 'Steady', hint: 'Back to a comfortable pace. Take it all in.', share: 0.4, factor: 1 },
] as const;
export const lapMs = (minutes: number, lap: number) => minutes * 60000 * LAPS[lap].share;
export const lapPace = (pace: number, lap: number) => Math.min(MAX_PACE, Math.round(pace * LAPS[lap].factor));

export const wpm = (words: number, ms: number) => (ms > 0 ? Math.round(words / (ms / 60000)) : 0);

/** Speed only rises when the reading was understood. Two misses in a row ease it off. */
export function nextPace(pace: number, understood: Understood, earlier: Session[], hard = false): number {
  if (understood === 'yes') return clampPace(pace + STEP);
  if (understood === 'no') {
    const last = earlier.filter((s) => (s.mode === 'laps' || s.mode === 'idea') && s.understood && !!s.hard === hard).sort((a, b) => a.at.localeCompare(b.at)).at(-1);
    if (last?.understood === 'no') return clampPace(pace - STEP);
  }
  return pace;
}

export const dayOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (day: string, n: number) => {
  const [y, m, d] = day.split('-').map(Number);
  return dayOf(new Date(y, m - 1, d + n, 12));
};

/** A real training session: at least a minute, or a whole idea however fast it was read. */
export const counts = (s: Session) => s.mode !== 'natural' && (s.ms >= 60000 || (s.mode === 'idea' && s.check === 'question'));

/** Days in a row with reading, ending today, or yesterday if today is still open. */
export function streak(sessions: Session[], today: string): number {
  const days = new Set(sessions.filter(counts).map((s) => s.day));
  let day = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(day)) { n++; day = addDays(day, -1); }
  return n;
}

export function totals(sessions: Session[]) {
  const read = sessions.filter((s) => s.mode !== 'natural');
  const asked = sessions.filter((s) => s.check === 'question');
  return {
    minutes: Math.round(read.reduce((n, s) => n + s.ms, 0) / 60000),
    words: read.reduce((n, s) => n + s.words, 0),
    asked: asked.length,
    right: asked.filter((s) => s.understood === 'yes').length,
    natural: sessions.filter((s) => s.mode === 'natural').sort((a, b) => a.at.localeCompare(b.at)),
  };
}
