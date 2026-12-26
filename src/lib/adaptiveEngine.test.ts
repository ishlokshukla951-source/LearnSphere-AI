import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAdaptiveLearningPathSteps,
  computeUpdatedMastery,
  generateExamScheduleTasks,
  shouldFlagKnowledgeGap,
} from './adaptiveEngine.ts';

test('computeUpdatedMastery initializes score and stays in_progress on first attempt', () => {
  const res = computeUpdatedMastery({ correctInAttempt: 1, totalInAttempt: 1 });
  assert.equal(res.masteryScore, 100);
  assert.equal(res.evidenceCount, 1);
  assert.equal(res.confidence, 'low');
  assert.equal(res.status, 'in_progress');
});

test('computeUpdatedMastery marks needs_revision after repeated low scores', () => {
  const first = computeUpdatedMastery({ correctInAttempt: 1, totalInAttempt: 3 });
  const second = computeUpdatedMastery({ current: first, correctInAttempt: 0, totalInAttempt: 2 });
  assert.equal(second.status, 'needs_revision');
  assert.ok(second.masteryScore < 60);
  assert.equal(second.evidenceCount, 5);
  assert.equal(second.confidence, 'medium');
});

test('shouldFlagKnowledgeGap NEVER flags a gap from a single wrong answer', () => {
  const singleWrong = shouldFlagKnowledgeGap({
    masteryScore: 0,
    evidenceCount: 1,
    incorrectCount: 1,
  });
  assert.equal(singleWrong.flag, false);
  assert.equal(singleWrong.confidence, 'low');
});

test('shouldFlagKnowledgeGap flags gap on multi-evidence repeated mistakes', () => {
  const flagged = shouldFlagKnowledgeGap({
    masteryScore: 44,
    evidenceCount: 5,
    incorrectCount: 3,
  });
  assert.equal(flagged.flag, true);
  assert.equal(flagged.confidence, 'high');
});

test('buildAdaptiveLearningPathSteps prioritizes lowest mastery topics first', () => {
  const steps = buildAdaptiveLearningPathSteps({
    subject: 'Mathematics',
    masteries: [
      { topic: 'Limits', masteryScore: 90, evidenceCount: 5, status: 'demonstrated' },
      { topic: 'Integration', masteryScore: 40, evidenceCount: 4, status: 'needs_revision' },
    ],
    fallbackTopics: ['Differential Equations'],
  });
  assert.equal(steps.length, 3);
  assert.equal(steps[0].topic, 'Integration');
  assert.equal(steps[1].topic, 'Limits');
  assert.equal(steps[2].topic, 'Differential Equations');
});

test('generateExamScheduleTasks creates learn, practice/revise, and mock tasks ordered by date', () => {
  const tasks = generateExamScheduleTasks({
    topics: ['Limits', 'Derivatives', 'Integrals'],
    examDate: '2027-01-20',
    dailyHours: 2,
    todayIso: '2027-01-01',
  });
  assert.equal(tasks.length, 7); // 3 learn + 3 revise/practice + 1 mock
  assert.equal(tasks[tasks.length - 1].kind, 'mock');
  for (let i = 1; i < tasks.length; i += 1) {
    assert.ok(tasks[i].date >= tasks[i - 1].date);
  }
});
