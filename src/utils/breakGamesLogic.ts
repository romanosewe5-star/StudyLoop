export type MathOperator = '+' | '-' | '×' | '÷';

export interface MathQuestion {
  prompt: string;
  answer: number;
  operator: MathOperator;
  choices: number[];
}

export const MATH_QUESTION_SECONDS = 15;

export function getMathStreakMultiplier(streak: number): number {
  return Math.min(5, 1 + Math.floor(Math.max(0, streak) / 3));
}

export function calculateMathPoints(streakBeforeAnswer: number, secondsLeft: number): number {
  const multiplier = getMathStreakMultiplier(streakBeforeAnswer);
  const speedBonus = Math.max(0, Math.min(MATH_QUESTION_SECONDS, Math.floor(secondsLeft)));
  return (10 + speedBonus) * multiplier;
}

function buildMathChoices(answer: number, rng: () => number): number[] {
  const candidates = new Set<number>([answer]);
  const offsets = [-10, -4, -2, -1, 1, 2, 3, 5, 10, 12];

  let safety = 0;
  while (candidates.size < 4 && safety < 40) {
    safety += 1;
    const offset = offsets[Math.floor(rng() * offsets.length)];
    const candidate = answer + offset;
    if (candidate >= 0 && candidate !== answer) {
      candidates.add(candidate);
    }
  }

  let fallback = 1;
  while (candidates.size < 4) {
    if (!candidates.has(answer + fallback)) {
      candidates.add(answer + fallback);
    }
    fallback += 1;
  }

  const list = Array.from(candidates);
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function generateMathQuestion(
  streak: number = 0,
  rng: () => number = Math.random,
): MathQuestion {
  const operators: MathOperator[] = ['+', '-', '×', '÷'];
  const operator = operators[Math.floor(rng() * operators.length)];
  const tierBoost = Math.min(20, Math.floor(Math.max(0, streak) / 2) * 3);

  let a = 0;
  let b = 0;
  let answer = 0;

  if (operator === '+') {
    a = 4 + Math.floor(rng() * (18 + tierBoost));
    b = 3 + Math.floor(rng() * (16 + tierBoost));
    answer = a + b;
  } else if (operator === '-') {
    const low = 3 + Math.floor(rng() * (14 + tierBoost));
    const diff = 2 + Math.floor(rng() * (16 + tierBoost));
    a = low + diff;
    b = low;
    answer = diff;
  } else if (operator === '×') {
    const maxFactor = Math.min(14, 9 + Math.floor(streak / 4));
    a = 2 + Math.floor(rng() * (maxFactor - 1));
    b = 2 + Math.floor(rng() * (maxFactor - 1));
    answer = a * b;
  } else {
    const maxDiv = Math.min(12, 8 + Math.floor(streak / 4));
    b = 2 + Math.floor(rng() * (maxDiv - 1));
    answer = 2 + Math.floor(rng() * (maxDiv - 1));
    a = b * answer;
  }

  return {
    prompt: `${a} ${operator} ${b}`,
    answer,
    operator,
    choices: buildMathChoices(answer, rng),
  };
}

export interface ScrambleWordItem {
  word: string;
  category: string;
  clue: string;
}

export const SCRAMBLE_WORD_BANK: ScrambleWordItem[] = [
  { word: 'ALGEBRA', category: 'Mathematics', clue: 'Branch of math using symbols and equations' },
  { word: 'MITOSIS', category: 'Biology', clue: 'Cell division creating two identical cells' },
  { word: 'NEUTRON', category: 'Physics', clue: 'Subatomic particle with zero electric charge' },
  { word: 'GRAVITY', category: 'Physics', clue: 'Force attracting masses toward each other' },
  { word: 'OSMOSIS', category: 'Biology', clue: 'Water movement across a semipermeable membrane' },
  { word: 'SYNAPSE', category: 'Neuroscience', clue: 'Junction between two nerve cells' },
  { word: 'CATALYST', category: 'Chemistry', clue: 'Substance that speeds up a chemical reaction' },
  { word: 'ISOTOPE', category: 'Chemistry', clue: 'Atom variant with a different neutron count' },
  { word: 'THEOREM', category: 'Mathematics', clue: 'Mathematical statement proven from axioms' },
  { word: 'ECOLOGY', category: 'Biology', clue: 'Study of organisms and their environment' },
  { word: 'VOLTAGE', category: 'Physics', clue: 'Electrical potential difference between two points' },
  { word: 'SPECTRUM', category: 'Science', clue: 'Band of colors produced by separated light' },
  { word: 'FORMULA', category: 'Mathematics', clue: 'Rule written with mathematical symbols' },
  { word: 'GENOME', category: 'Biology', clue: 'Complete set of genetic material in an organism' },
  { word: 'PHOTON', category: 'Physics', clue: 'Elementary particle of light energy' },
  { word: 'HISTORY', category: 'Humanities', clue: 'Study of past events and civilizations' },
  { word: 'CLIMATE', category: 'Geography', clue: 'Long-term weather pattern of a region' },
  { word: 'GALAXY', category: 'Astronomy', clue: 'Massive system of stars, dust, and dark matter' },
  { word: 'COMPASS', category: 'Navigation', clue: 'Instrument pointing toward magnetic north' },
  { word: 'SCHOLAR', category: 'Education', clue: 'Dedicated student or academic researcher' },
  { word: 'JOURNAL', category: 'Study', clue: 'Notebook or academic publication of records' },
  { word: 'LIBRARY', category: 'Study', clue: 'Quiet collection of books and study resources' },
  { word: 'PRISM', category: 'Optics', clue: 'Glass shape that refracts white light into colors' },
  { word: 'ENZYME', category: 'Biology', clue: 'Protein that speeds up biochemical reactions' },
];

export function scrambleWord(word: string, rng: () => number = Math.random): string {
  const upper = word.trim().toUpperCase();
  const letters = upper.split('');
  if (letters.length < 2 || new Set(letters).size < 2) {
    return upper;
  }

  for (let attempt = 0; attempt < 8; attempt++) {
    const copy = [...letters];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    const result = copy.join('');
    if (result !== upper) {
      return result;
    }
  }

  return `${letters.slice(1).join('')}${letters[0]}`;
}

export function getShuffledScrambleDeck(rng: () => number = Math.random): ScrambleWordItem[] {
  const copy = [...SCRAMBLE_WORD_BANK];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function revealNextHintIndex(word: string, revealedIndices: number[]): number | null {
  const revealed = new Set(revealedIndices);
  for (let i = 0; i < word.length; i++) {
    if (!revealed.has(i)) {
      return i;
    }
  }
  return null;
}

export function isScrambleGuessCorrect(guess: string, targetWord: string): boolean {
  return guess.trim().toUpperCase() === targetWord.trim().toUpperCase();
}

export function calculateScramblePoints(
  wordLength: number,
  hintsUsed: number,
  streak: number,
): number {
  const base = Math.max(10, wordLength * 5 - hintsUsed * 8);
  const multiplier = Math.min(4, 1 + Math.floor(Math.max(0, streak) / 2));
  return base * multiplier;
}

export function getReflexComboMultiplier(combo: number): number {
  return Math.min(5, 1 + Math.floor(Math.max(0, combo) / 3));
}

export function getReflexTargetDurationMs(combo: number): number {
  return Math.max(750, 1500 - Math.max(0, combo) * 55);
}

export type SimonColorId = 0 | 1 | 2 | 3;

export interface SimonTileMeta {
  id: SimonColorId;
  label: string;
  freq: number;
  idleClass: string;
  activeClass: string;
  keyHint: string;
}

export const SIMON_TILES: SimonTileMeta[] = [
  {
    id: 0,
    label: 'Blue',
    freq: 329.63,
    idleClass: 'border-[#1d4ed8] bg-[#2563eb] text-white',
    activeClass: 'border-white bg-[#93c5fd] text-[#1e3a8a]',
    keyHint: '1',
  },
  {
    id: 1,
    label: 'Teal',
    freq: 392.0,
    idleClass: 'border-[#0f766e] bg-[#0d9488] text-white',
    activeClass: 'border-white bg-[#5eead4] text-[#134e4a]',
    keyHint: '2',
  },
  {
    id: 2,
    label: 'Amber',
    freq: 440.0,
    idleClass: 'border-[#b45309] bg-[#d97706] text-white',
    activeClass: 'border-white bg-[#fcd34d] text-[#78350f]',
    keyHint: '3',
  },
  {
    id: 3,
    label: 'Rose',
    freq: 523.25,
    idleClass: 'border-[#be123c] bg-[#e11d48] text-white',
    activeClass: 'border-white bg-[#fda4af] text-[#881337]',
    keyHint: '4',
  },
];

export function nextSimonSequence(
  current: SimonColorId[],
  rng: () => number = Math.random,
): SimonColorId[] {
  const nextTile = Math.floor(rng() * 4) as SimonColorId;
  return [...current, nextTile];
}

export function evaluateSimonInput(
  sequence: SimonColorId[],
  inputIndex: number,
  pressedTile: SimonColorId,
): 'match' | 'round_complete' | 'mismatch' {
  if (inputIndex < 0 || inputIndex >= sequence.length) {
    return 'mismatch';
  }
  if (sequence[inputIndex] !== pressedTile) {
    return 'mismatch';
  }
  if (inputIndex === sequence.length - 1) {
    return 'round_complete';
  }
  return 'match';
}
