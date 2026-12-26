import type { AssessmentEvaluation, AssessmentQuestion } from '../types';

export function gradeObjectiveQuestion(
  question: AssessmentQuestion,
  rawAnswer: string,
): AssessmentEvaluation | null {
  const answer = (rawAnswer || '').trim();
  const expected = (question.correctAnswer || '').trim();

  if (question.type === 'mcq' || question.type === 'true_false') {
    const isCorrect = answer.length > 0 && answer.toLowerCase() === expected.toLowerCase();
    return {
      questionId: question.id,
      awardedPoints: isCorrect ? question.points : 0,
      maxPoints: question.points,
      isCorrect,
      feedback: isCorrect ? 'Correct answer.' : `Expected: ${expected}. ${question.explanation}`,
    };
  }

  if (question.type === 'numerical') {
    const studentNum = parseFloat(answer.replace(/,/g, ''));
    const expectedNum = parseFloat(expected.replace(/,/g, ''));
    if (!Number.isNaN(studentNum) && !Number.isNaN(expectedNum)) {
      const tolerance = Math.max(0.01, Math.abs(expectedNum) * 0.02);
      const isCorrect = Math.abs(studentNum - expectedNum) <= tolerance;
      return {
        questionId: question.id,
        awardedPoints: isCorrect ? question.points : 0,
        maxPoints: question.points,
        isCorrect,
        feedback: isCorrect ? 'Correct within numerical tolerance.' : `Expected approximately ${expected}. ${question.explanation}`,
      };
    }
    return {
      questionId: question.id,
      awardedPoints: 0,
      maxPoints: question.points,
      isCorrect: false,
      feedback: `Please enter a numerical answer. Expected: ${expected}.`,
    };
  }

  return null; // short / descriptive evaluated via Gemini API
}

export function summarizeScores(evaluations: AssessmentEvaluation[]): {
  score: number;
  maxScore: number;
  percent: number;
} {
  const score = Number(evaluations.reduce((sum, e) => sum + e.awardedPoints, 0).toFixed(2));
  const maxScore = Number(evaluations.reduce((sum, e) => sum + e.maxPoints, 0).toFixed(2));
  const percent = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  return { score, maxScore, percent };
}
