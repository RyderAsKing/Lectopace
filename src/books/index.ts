import { find, type Doc } from '../core/text';

export interface Included { id: string; title: string; author: string; words: number; load: () => Promise<{ default: string[] }> }
export const INCLUDED: Included[] = [
  { id: 'alice', title: 'Alice in Wonderland', author: 'Lewis Carroll', words: 26500, load: () => import('./alice.json') },
  { id: 'time-machine', title: 'The Time Machine', author: 'H. G. Wells', words: 32500, load: () => import('./time-machine.json') },
  { id: 'jekyll', title: 'Jekyll and Hyde', author: 'Robert Louis Stevenson', words: 25600, load: () => import('./jekyll.json') },
  { id: 'sherlock', title: 'Sherlock Holmes', author: 'Arthur Conan Doyle', words: 104500, load: () => import('./sherlock.json') },
];

export interface Question { id: string; ask: string; options: string[] } // options[0] is right
interface Anchored extends Question { after: string } // the phrase that gives the answer

export const QUESTIONS: Record<string, Anchored[]> = {
  alice: [
    { id: 'a1', after: 'to her great disappointment it was empty', ask: 'What was wrong with the marmalade jar?', options: ['It was empty', 'It was cracked', 'It was stuck to the shelf'] },
    { id: 'a2', after: 'beautifully printed on it in large letters', ask: 'What did the label on the little bottle say?', options: ['Drink me', 'Open me', 'Keep out'] },
    { id: 'a3', after: 'handed them round as prizes', ask: 'What did Alice hand round as prizes?', options: ['Comfits from her pocket', 'Pebbles from the shore', 'Gloves from the hall'] },
    { id: 'a4', after: 'the other side will make you grow shorter', ask: 'What could the mushroom do to Alice?', options: ['Change her height', 'Send her to sleep', 'Make her invisible'] },
    { id: 'a5', after: 'the other two were using it as a cushion', ask: 'Who was asleep at the tea table?', options: ['The Dormouse', 'The Hatter', 'The March Hare'] },
    { id: 'a6', after: 'the mallets live flamingoes', ask: 'What were the croquet balls?', options: ['Live hedgehogs', 'Rolled-up cards', 'Painted roses'] },
  ],
  'time-machine': [
    { id: 't1', after: 'an argumentative person with red hair', ask: 'Who was the argumentative man with red hair?', options: ['Filby', 'The Psychologist', 'The Medical Man'] },
    { id: 't2', after: 'and a fourth, Time', ask: 'What did the Time Traveller call the fourth dimension?', options: ['Time', 'Light', 'Thought'] },
    { id: 't3', after: 'faintly glittering brass and ivory; and it was gone', ask: 'What happened when the lever of the model was turned?', options: ['The model vanished', 'The model caught fire', 'Nothing at all'] },
    { id: 't4', after: 'Save me some of that mutton', ask: 'What did the hungry Time Traveller ask his guests to save?', options: ['Some mutton', 'Some wine', 'Some bread'] },
    { id: 't5', after: 'upon these were heaps of fruits', ask: 'What was heaped on the stone tables?', options: ['Fruit', 'Books', 'Flowers'] },
    { id: 't6', after: 'found that her name was Weena', ask: 'What was the name of his small new friend?', options: ['Weena', 'Wilma', 'Elena'] },
  ],
  jekyll: [
    { id: 'j1', after: 'neither bell nor knocker', ask: 'What was missing from the strange door?', options: ['A bell and a knocker', 'A lock', 'A step'] },
    { id: 'j2', after: 'trampled calmly over the child’s body', ask: 'What did the man do when he met the child at the corner?', options: ['He trampled over her', 'He hid from her', 'He gave her a coin'] },
    { id: 'j3', after: 'Dr. Jekyll’s Will', ask: 'What did Mr. Utterson take out of his safe?', options: ['Dr. Jekyll’s will', 'A bundle of banknotes', 'A map of Soho'] },
    { id: 'j4', after: 'this is Sir Danvers Carew', ask: 'Whom did Mr. Utterson recognise?', options: ['Sir Danvers Carew', 'Mr. Enfield', 'Dr. Lanyon'] },
  ],
  sherlock: [
    { id: 's1', after: 'When you raise your cry of fire', ask: 'What was Watson told to shout?', options: ['Fire', 'Murder', 'Police'] },
    { id: 's2', after: 'elderly gentleman with fiery red hair', ask: 'What stood out about the visitor talking to Holmes?', options: ['His fiery red hair', 'His wooden leg', 'His foreign accent'] },
    { id: 's3', after: 'copy out the Encyclopædia Britannica', ask: 'What was the odd job?', options: ['Copying an encyclopaedia', 'Guarding an empty house', 'Sorting old letters'] },
    { id: 's4', after: 'a usual signal between my father and myself', ask: 'Who used the cry of “Cooee” as a signal?', options: ['A father and son', 'Two gamekeepers', 'Holmes and Watson'] },
    { id: 's5', after: 'it is not even attached to a wire', ask: 'What did Holmes find odd about the rope?', options: ['It wasn’t attached to a wire', 'It had been cut in two', 'It was brand new silk'] },
  ],
};

/** The latest unanswered question whose answer lies in the words just read. */
export function questionFor(bookId: string, doc: Doc, from: number, to: number, used: Set<string>): Question | null {
  return (QUESTIONS[bookId] ?? []).filter((q) => {
    const at = find(doc, q.after);
    return at > from && at <= to && !used.has(q.id);
  }).at(-1) ?? null;
}

// Written for Lectopace: used to measure an unpaced, natural reading speed.
export const PASSAGES: { id: string; title: string; paras: string[]; question: Question }[] = [
  {
    id: 'lens', title: 'The lens that saved light', paras: [
      'Before 1823, a lighthouse was mostly a hopeful fire. Keepers burned coal, candles or oil, and much of the light drifted up into the empty sky. In bad weather, ships sometimes met the rocks before they saw the lamp.',
      'Augustin Fresnel, a French engineer, looked at the glass instead of the flame. One huge lens could gather the light, but it would be far too thick and heavy to lift into a tower.',
      'So he kept only the curved surface and cut it into rings, like ripples around a dropped stone. Each ring bent its share of the light toward the horizon. The lens became thin, light and astonishingly bright.',
      'In 1823 his first great lens was lit at Cordouan, off the Atlantic coast of France. Sailors could see it from around thirty kilometres away. Most of the gain came from wasting less light.',
    ], question: { id: 'n1', ask: 'How did Fresnel make a powerful lens light enough to lift?', options: ['He cut it into thin rings', 'He used a smaller flame', 'He made the tower shorter'] },
  },
  {
    id: 'bread', title: 'Bread that raises itself', paras: [
      'Mix flour and water, leave the bowl on a warm shelf, and within a week it will begin to breathe. Bubbles rise through the paste. It smells of apples, then of yoghurt. Nobody has added anything, yet something has moved in.',
      'What moved in was already there. Wild yeast lives on grain, and so do helpful bacteria. In the wet flour both wake up and start to feed. The yeast makes the gas that lifts the dough. The bacteria make the acids that give sourdough its tang, and those same acids keep most moulds away.',
      'The baker’s job is mostly patience. Each day some of the mixture is thrown out and fresh flour goes in, so that the hungry crowd never runs short of food. After a week or two the starter rises and falls like clockwork.',
      'Looked after this way, a starter can outlive the person who began it. Some bakeries feed one that is older than anyone in the building.',
    ], question: { id: 'n2', ask: 'Where does the yeast in a sourdough starter come from?', options: ['It already lives on the grain', 'It is stirred in from a packet', 'It drifts in from ripe apples'] },
  },
  {
    id: 'map', title: 'The empty part of the map', paras: [
      'A map is a promise that someone has been there first. For centuries, map makers hated to leave a blank, so they filled the gaps with guesses. They drew rivers that joined up neatly, mountains in tidy rows, and now and then an island that no sailor could find twice.',
      'Some of those islands lasted a very long time. One captain would report land in the fog, a map maker would copy it down, and every later map would copy that one. Ships went looking, found only open sea, and were told they had missed it.',
      'Removing an island turned out to be harder than adding one. To add it, you needed a single sighting. To remove it, you had to prove that nothing was there, in every kind of weather, over a wide stretch of water.',
      'In the end the honest map was the one with more white on it. An empty space told the next traveller something useful: here, you will have to look for yourself.',
    ], question: { id: 'n3', ask: 'Why was it hard to take a false island off the map?', options: ['You had to prove nothing was there', 'Captains owned the islands', 'The ink could not be removed'] },
  },
];
