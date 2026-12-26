export type ReviewQuality = 'again' | 'hard' | 'good' | 'easy';

export interface Sm2State {
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  nextReviewDate: string;
  lastResult: ReviewQuality;
}

const QUALITY_SCORE: Record<ReviewQuality, number> = {
  again: 1,
  hard: 3,
  good: 4,
  easy: 5,
};

export function scheduleNextSm2Review(
  current: { intervalDays: number; easeFactor: number; repetitions: number },
  quality: ReviewQuality,
  todayIso?: string,
): Sm2State {
  const q = QUALITY_SCORE[quality];
  let repetitions = current.repetitions;
  let intervalDays = current.intervalDays;
  let easeFactor = current.easeFactor;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = 4;
    } else {
      const mult = quality === 'hard' ? 1.2 : quality === 'easy' ? 1.35 : 1.0;
      intervalDays = Math.max(1, Math.round(intervalDays * easeFactor * mult));
    }
    repetitions += 1;
  }

  easeFactor = Math.max(
    1.3,
    Math.min(4.0, Number((easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(2))),
  );

  const base = todayIso ? new Date(`${todayIso}T00:00:00Z`) : new Date();
  base.setUTCHours(0, 0, 0, 0);
  const next = new Date(base.getTime() + intervalDays * 86_400_000).toISOString().slice(0, 10);

  return {
    intervalDays,
    easeFactor,
    repetitions,
    nextReviewDate: next,
    lastResult: quality,
  };
}
