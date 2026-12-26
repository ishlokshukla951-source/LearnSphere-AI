import assert from 'node:assert/strict';
import test from 'node:test';
import { scheduleNextSm2Review } from './spacedRepetition.ts';

test('SM-2 resets repetitions and schedules 1-day interval on again', () => {
  const res = scheduleNextSm2Review(
    { intervalDays: 10, easeFactor: 2.5, repetitions: 3 },
    'again',
    '2026-12-01',
  );
  assert.equal(res.repetitions, 0);
  assert.equal(res.intervalDays, 1);
  assert.equal(res.nextReviewDate, '2026-12-02');
  assert.ok(res.easeFactor >= 1.3 && res.easeFactor < 2.5);
});

test('SM-2 increases interval and ease on easy rating', () => {
  const res = scheduleNextSm2Review(
    { intervalDays: 6, easeFactor: 2.5, repetitions: 2 },
    'easy',
    '2026-12-01',
  );
  assert.equal(res.repetitions, 3);
  assert.ok(res.intervalDays > 10);
  assert.ok(res.easeFactor > 2.5);
});

test('SM-2 first good review uses 1 day then second good review uses 4 days', () => {
  const r1 = scheduleNextSm2Review({ intervalDays: 0, easeFactor: 2.5, repetitions: 0 }, 'good', '2026-12-01');
  assert.equal(r1.intervalDays, 1);
  const r2 = scheduleNextSm2Review(r1, 'good', '2026-12-02');
  assert.equal(r2.intervalDays, 4);
});
