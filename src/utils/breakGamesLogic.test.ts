import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMathPoints,
  calculateScramblePoints,
  evaluateSimonInput,
  generateMathQuestion,
  getMathStreakMultiplier,
  getReflexComboMultiplier,
  getReflexTargetDurationMs,
  isScrambleGuessCorrect,
  MATH_QUESTION_SECONDS,
  nextSimonSequence,
  revealNextHintIndex,
  SCRAMBLE_WORD_BANK,
  scrambleWord,
  type SimonColorId,
} from './breakGamesLogic';

test('Speed Math Blitz generates valid arithmetic equations and 4 unique choices', () => {
  const sequence = [0.1, 0.35, 0.6, 0.85, 0.25, 0.75, 0.45, 0.9];
  let idx = 0;
  const rng = () => {
    const val = sequence[idx % sequence.length];
    idx += 1;
    return val;
  };

  for (let i = 0; i < 12; i++) {
    const q = generateMathQuestion(i, rng);
    assert.equal(q.choices.length, 4);
    assert.equal(new Set(q.choices).size, 4);
    assert.ok(q.choices.includes(q.answer));

    const [leftStr, op, rightStr] = q.prompt.split(' ');
    const left = Number(leftStr);
    const right = Number(rightStr);

    if (op === '+') assert.equal(left + right, q.answer);
    if (op === '-') {
      assert.ok(left >= right);
      assert.equal(left - right, q.answer);
    }
    if (op === '×') assert.equal(left * right, q.answer);
    if (op === '÷') {
      assert.ok(right >= 2);
      assert.equal(left / right, q.answer);
      assert.equal(Number.isInteger(q.answer), true);
    }
  }
});

test('Speed Math Blitz streak multiplier and speed bonus scale cleanly', () => {
  assert.equal(getMathStreakMultiplier(0), 1);
  assert.equal(getMathStreakMultiplier(3), 2);
  assert.equal(getMathStreakMultiplier(6), 3);
  assert.equal(getMathStreakMultiplier(15), 5);

  assert.equal(calculateMathPoints(0, MATH_QUESTION_SECONDS), 25);
  assert.equal(calculateMathPoints(3, 10), 40);
});

test('Word Scramble shuffles letters without matching original and supports 1-letter hints', () => {
  assert.ok(SCRAMBLE_WORD_BANK.length >= 20);
  for (const item of SCRAMBLE_WORD_BANK) {
    const scrambled = scrambleWord(item.word, () => 0.42);
    assert.notEqual(scrambled, item.word);
    assert.equal(
      scrambled.split('').sort().join(''),
      item.word.split('').sort().join(''),
    );
  }

  assert.equal(revealNextHintIndex('ATOM', []), 0);
  assert.equal(revealNextHintIndex('ATOM', [0, 1]), 2);
  assert.equal(revealNextHintIndex('ATOM', [0, 1, 2, 3]), null);

  assert.equal(isScrambleGuessCorrect('  mitosis ', 'MITOSIS'), true);
  assert.equal(isScrambleGuessCorrect('meiosis', 'MITOSIS'), false);
  assert.ok(calculateScramblePoints(7, 0, 2) > calculateScramblePoints(7, 1, 0));
});

test('Reflex Target Tap target duration shrinks as combo grows and multiplier caps at x5', () => {
  assert.equal(getReflexComboMultiplier(0), 1);
  assert.equal(getReflexComboMultiplier(6), 3);
  assert.equal(getReflexComboMultiplier(20), 5);

  assert.equal(getReflexTargetDurationMs(0), 1500);
  assert.ok(getReflexTargetDurationMs(5) < getReflexTargetDurationMs(0));
  assert.equal(getReflexTargetDurationMs(30), 750);
});

test('Simon Sequence appends tiles and validates step-by-step recall', () => {
  let seq: SimonColorId[] = [];
  seq = nextSimonSequence(seq, () => 0.1); // 0
  seq = nextSimonSequence(seq, () => 0.6); // 2
  seq = nextSimonSequence(seq, () => 0.9); // 3
  assert.deepEqual(seq, [0, 2, 3]);

  assert.equal(evaluateSimonInput(seq, 0, 0), 'match');
  assert.equal(evaluateSimonInput(seq, 1, 2), 'match');
  assert.equal(evaluateSimonInput(seq, 2, 3), 'round_complete');
  assert.equal(evaluateSimonInput(seq, 1, 1), 'mismatch');
});
