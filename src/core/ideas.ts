import { SERIES, type Idea, type SeriesId } from '../ideas';
import { addDays } from './training';

/** What is remembered about an idea once its text has been read. */
export interface Known {
  id: string;
  at: string; // last change, ISO time
  stage: 'explain' | 'apply' | 'done'; // what comes next, or done
  day: string | null; // the day it was finished
  own: string; // the reader's own explanation, may be empty
  right: boolean | null; // the first answer to the apply question
  due: string | null; // the day to ask about it again, null once it has stuck
  seen: string | null; // the last day it was asked about again
}
export type KnownMap = Record<string, Known>;

export const REVIEW_AFTER = 3; // days
export const begun = (id: string): Known => ({ id, at: new Date().toISOString(), stage: 'explain', day: null, own: '', right: null, due: null, seen: null });
export const isDone = (k?: Known) => k?.stage === 'done';

/** The chosen series first, then the rest. */
export const order = (chosen: SeriesId | null): Idea[] => [...SERIES].sort((a, b) => Number(b.id === chosen) - Number(a.id === chosen)).flatMap((s) => s.ideas);

/** The first unfinished idea. It waits for the reader, so a missed day skips nothing. */
export const nextIdea = (known: KnownMap, chosen: SeriesId | null): Idea | null => order(chosen).find((i) => !isDone(known[i.id])) ?? null;

export const doneToday = (known: KnownMap, today: string) => Object.values(known).some((k) => k.day === today);

/** One older idea to ask about again, at most one a day, longest waiting first. */
export function reviewFor(known: KnownMap, today: string): Known | null {
  const all = Object.values(known).filter(isDone);
  if (all.some((k) => k.seen === today)) return null;
  return all.filter((k) => k.due && k.due <= today).sort((a, b) => a.due!.localeCompare(b.due!))[0] ?? null;
}

export const finished = (k: Known, right: boolean, today: string): Known => ({ ...k, stage: 'done', day: today, right, due: addDays(today, REVIEW_AFTER) });
/** A right answer means it has stuck. A wrong one brings it back. */
export const reviewed = (k: Known, right: boolean, today: string): Known => ({ ...k, seen: today, due: right ? null : addDays(today, REVIEW_AFTER) });

const RANK = { explain: 0, apply: 1, done: 2 };
/** Which of two records to keep when a backup is restored: the one that is further along, then the newer. */
export const further = (a: Known, b: Known) => (RANK[a.stage] !== RANK[b.stage] ? (RANK[a.stage] > RANK[b.stage] ? a : b) : a.at >= b.at ? a : b);

/** Reminder times: the next few days only, so an app that is left alone goes quiet. */
export function reminderTimes(time: string, now: Date, skipToday: boolean, days = 5): Date[] {
  const [h, m] = time.split(':').map(Number);
  const first = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
  const from = skipToday || first <= now ? 1 : 0;
  return Array.from({ length: days }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + from + i, h, m));
}
