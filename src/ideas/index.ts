import { PHONE } from './phone';
import { CHATBOT } from './chatbot';

export interface Ask { ask: string; options: string[]; why: string } // options[0] is right
export interface Idea {
  id: string;
  title: string; // always a question
  paras: string[];
  point: string; // one good answer to the title, in one sentence
  apply: Ask; // uses the idea somewhere new, straight after reading
  again: Ask; // a different question, asked some days later
  hook: string; // the open question that the next idea answers
}
export interface Series { id: SeriesId; title: string; about: string; ideas: Idea[] }
export type SeriesId = 'phone' | 'chatbot';

export const SERIES: Series[] = [
  { id: 'phone', title: 'Inside your phone', about: 'What really happens between a tap and a buzz.', ideas: PHONE },
  { id: 'chatbot', title: 'Inside a chatbot', about: 'How a machine that guesses words can seem to think.', ideas: CHATBOT },
];
export const seriesOf = (ideaId: string) => SERIES.find((s) => s.ideas.some((i) => i.id === ideaId));
export const ideaById = (id: string) => SERIES.flatMap((s) => s.ideas).find((i) => i.id === id);
