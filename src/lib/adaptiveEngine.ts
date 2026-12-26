import type { ExamTask, LearningPathStep, MasteryStatus, TopicMastery } from '../types';

export interface MasteryEvidenceInput {
  current?: Pick<TopicMastery, 'masteryScore' | 'evidenceCount' | 'correctCount' | 'incorrectCount'>;
  correctInAttempt: number;
  totalInAttempt: number;
}

export function computeUpdatedMastery(input: MasteryEvidenceInput): {
  masteryScore: number;
  confidence: 'low' | 'medium' | 'high';
  evidenceCount: number;
  correctCount: number;
  incorrectCount: number;
  status: MasteryStatus;
} {
  const prevTotal = input.current?.evidenceCount ?? 0;
  const prevCorrect = input.current?.correctCount ?? 0;
  const prevIncorrect = input.current?.incorrectCount ?? 0;
  const prevScore = input.current?.masteryScore ?? 0;

  const addedTotal = Math.max(0, Math.round(input.totalInAttempt));
  const addedCorrect = Math.min(addedTotal, Math.max(0, Math.round(input.correctInAttempt)));
  const addedIncorrect = addedTotal - addedCorrect;

  const evidenceCount = prevTotal + addedTotal;
  const correctCount = prevCorrect + addedCorrect;
  const incorrectCount = prevIncorrect + addedIncorrect;

  const attemptPct = addedTotal > 0 ? (addedCorrect / addedTotal) * 100 : prevScore;
  const rawScore = prevTotal === 0 ? attemptPct : prevScore * 0.45 + attemptPct * 0.55;
  const masteryScore = Math.max(0, Math.min(100, Math.round(rawScore)));

  const confidence: 'low' | 'medium' | 'high' =
    evidenceCount >= 6 ? 'high' : evidenceCount >= 3 ? 'medium' : 'low';

  let status: MasteryStatus = 'not_started';
  if (evidenceCount === 0) {
    status = 'not_started';
  } else if (evidenceCount >= 2 && masteryScore < 60) {
    status = 'needs_revision';
  } else if (evidenceCount >= 3 && masteryScore >= 80) {
    status = 'demonstrated';
  } else {
    status = 'in_progress';
  }

  return {
    masteryScore,
    confidence,
    evidenceCount,
    correctCount,
    incorrectCount,
    status,
  };
}

/**
 * Multi-evidence rule: NEVER falsely diagnose a knowledge gap from a single wrong answer.
 * Requires at least 2 evidence items and either low mastery (<60%) or repeated incorrect answers (>=2).
 */
export function shouldFlagKnowledgeGap(record: {
  masteryScore: number;
  evidenceCount: number;
  incorrectCount: number;
}): { flag: boolean; reason: string; confidence: 'low' | 'medium' | 'high' } {
  if (record.evidenceCount < 2) {
    return {
      flag: false,
      reason: 'Insufficient evidence (fewer than 2 recorded responses).',
      confidence: 'low',
    };
  }
  if (record.masteryScore < 60 && record.incorrectCount >= 2) {
    return {
      flag: true,
      reason: `Repeated difficulty across ${record.evidenceCount} checks (${record.incorrectCount} missed, estimated mastery ${record.masteryScore}%).`,
      confidence: record.evidenceCount >= 5 ? 'high' : 'medium',
    };
  }
  if (record.incorrectCount >= 3 && record.masteryScore < 72) {
    return {
      flag: true,
      reason: `Consistent error pattern detected (${record.incorrectCount} missed out of ${record.evidenceCount} attempts).`,
      confidence: 'medium',
    };
  }
  return {
    flag: false,
    reason: 'Understanding is progressing within expected bounds.',
    confidence: record.evidenceCount >= 4 ? 'high' : 'medium',
  };
}

export function buildAdaptiveLearningPathSteps(params: {
  subject: string;
  masteries: Array<Pick<TopicMastery, 'topic' | 'masteryScore' | 'evidenceCount' | 'status'>>;
  fallbackTopics: string[];
}): LearningPathStep[] {
  const sorted = [...params.masteries].sort((a, b) => a.masteryScore - b.masteryScore);
  const steps: LearningPathStep[] = [];

  for (const m of sorted.slice(0, 6)) {
    const activity =
      m.masteryScore < 55
        ? 'Study concept breakdown with AI Tutor and create revision notes'
        : m.masteryScore < 80
          ? 'Review flashcards and complete a targeted 5-question check'
          : 'Complete a timed synthesis practice problem';
    steps.push({
      id: `step_${steps.length + 1}`,
      topic: m.topic,
      what: `Strengthen "${m.topic}" in ${params.subject}.`,
      why:
        m.status === 'needs_revision'
          ? 'Repeated errors indicate foundational gaps that should be resolved before advancing.'
          : m.masteryScore < 80
            ? 'Partial mastery estimated — targeted practice will solidify retention.'
            : 'Demonstrated mastery — keep sharp with spaced synthesis.',
      evidence: `${m.evidenceCount} recorded checks · ${m.masteryScore}% estimated mastery`,
      activity,
      nextStep: m.masteryScore < 80 ? 'Reassess with a short quiz to verify improvement.' : 'Proceed to dependent topics.',
      completed: false,
    });
  }

  for (const topic of params.fallbackTopics) {
    if (steps.length >= 6) break;
    if (steps.some((s) => s.topic.toLowerCase() === topic.toLowerCase())) continue;
    steps.push({
      id: `step_${steps.length + 1}`,
      topic,
      what: `Build initial foundation in "${topic}".`,
      why: 'No assessment evidence collected yet for this syllabus topic.',
      evidence: '0 recorded checks · starting baseline',
      activity: 'Generate summary notes and ask AI Tutor for step-by-step examples',
      nextStep: 'Take a short diagnostic check to establish mastery evidence.',
      completed: false,
    });
  }

  return steps;
}

export function generateExamScheduleTasks(params: {
  topics: string[];
  examDate: string;
  dailyHours: number;
  todayIso?: string;
}): ExamTask[] {
  const cleanTopics = params.topics.map((t) => t.trim()).filter(Boolean);
  if (cleanTopics.length === 0) return [];

  const today = params.todayIso ? new Date(`${params.todayIso}T00:00:00Z`) : new Date();
  today.setUTCHours(0, 0, 0, 0);
  const exam = new Date(`${params.examDate}T00:00:00Z`);
  const diffDays = Math.max(2, Math.min(60, Math.ceil((exam.getTime() - today.getTime()) / 86_400_000)));
  const tasks: ExamTask[] = [];
  const sessionHours = Number(Math.max(0.5, Math.min(4, params.dailyHours / 2)).toFixed(1));

  cleanTopics.forEach((topic, idx) => {
    const learnDayOffset = Math.min(diffDays - 2, Math.floor((idx / Math.max(1, cleanTopics.length)) * Math.max(1, diffDays - 2)));
    const learnDate = new Date(today.getTime() + learnDayOffset * 86_400_000).toISOString().slice(0, 10);
    tasks.push({
      id: `task_learn_${idx + 1}`,
      date: learnDate,
      topic,
      kind: 'learn',
      hours: sessionHours,
      completed: false,
    });

    const revOffset = Math.min(diffDays - 1, learnDayOffset + Math.max(1, Math.floor(diffDays / 4)));
    const revDate = new Date(today.getTime() + revOffset * 86_400_000).toISOString().slice(0, 10);
    tasks.push({
      id: `task_rev_${idx + 1}`,
      date: revDate,
      topic,
      kind: idx % 2 === 0 ? 'practice' : 'revise',
      hours: sessionHours,
      completed: false,
    });
  });

  const mockDate = new Date(today.getTime() + Math.max(1, diffDays - 1) * 86_400_000).toISOString().slice(0, 10);
  tasks.push({
    id: 'task_mock_final',
    date: mockDate,
    topic: 'Full Syllabus Mock Assessment & Gap Check',
    kind: 'mock',
    hours: Number(Math.max(1, Math.min(3, params.dailyHours)).toFixed(1)),
    completed: false,
  });

  return tasks.sort((a, b) => a.date.localeCompare(b.date));
}
