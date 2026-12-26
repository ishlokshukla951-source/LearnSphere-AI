import assert from 'node:assert/strict';
import test from 'node:test';
import { gradeObjectiveQuestion, summarizeScores } from './assessmentGrader.ts';

test('grades MCQ case-insensitively with trim', () => {
  const r = gradeObjectiveQuestion(
    { id: 'q1', type: 'mcq', prompt: 'd/dx sin(x)', options: ['cos(x)', '-cos(x)'], correctAnswer: 'cos(x)', explanation: '', topic: 'Derivatives', points: 1 },
    '  COS(x) ',
  );
  assert.equal(r?.isCorrect, true);
  assert.equal(r?.awardedPoints, 1);
});

test('grades numerical answer within 2% tolerance', () => {
  const r = gradeObjectiveQuestion(
    { id: 'q2', type: 'numerical', prompt: 'EMF magnitude', correctAnswer: '3.0', explanation: '', topic: 'Induction', points: 2 },
    '3.05',
  );
  assert.equal(r?.isCorrect, true);
  assert.equal(r?.awardedPoints, 2);

  const wrong = gradeObjectiveQuestion(
    { id: 'q2', type: 'numerical', prompt: 'EMF magnitude', correctAnswer: '3.0', explanation: '', topic: 'Induction', points: 2 },
    '3.5',
  );
  assert.equal(wrong?.isCorrect, false);
  assert.equal(wrong?.awardedPoints, 0);
});

test('returns null for open-ended questions requiring AI evaluation', () => {
  const r = gradeObjectiveQuestion(
    { id: 'q3', type: 'descriptive', prompt: 'Explain Lenz law', correctAnswer: 'Opposes change', explanation: '', topic: 'Induction', points: 3 },
    'It opposes magnetic flux change.',
  );
  assert.equal(r, null);
});

test('summarizeScores calculates totals and percentage safely', () => {
  const sum = summarizeScores([
    { questionId: 'q1', awardedPoints: 2, maxPoints: 2, isCorrect: true, feedback: 'ok' },
    { questionId: 'q2', awardedPoints: 1, maxPoints: 3, isCorrect: false, feedback: 'partial' },
  ]);
  assert.equal(sum.score, 3);
  assert.equal(sum.maxScore, 5);
  assert.equal(sum.percent, 60);
});
