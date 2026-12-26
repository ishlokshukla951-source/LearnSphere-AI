import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, Loader2, XCircle } from 'lucide-react';
import { callAiEndpoint } from '../../lib/aiClient';
import { gradeObjectiveQuestion, summarizeScores } from '../../lib/assessmentGrader';
import { computeUpdatedMastery, shouldFlagKnowledgeGap } from '../../lib/adaptiveEngine';
import { safeId } from '../../lib/firebase';
import type {
  Assessment,
  AssessmentEvaluation,
  AssessmentQuestion,
  KnowledgeGap,
  QuestionType,
  StudyMaterial,
  TopicMastery,
  TutorLanguage,
} from '../../types';
import { useToast } from '../ToastProvider';

interface Props {
  assessments: Assessment[];
  materials: StudyMaterial[];
  topicMastery: TopicMastery[];
  isPreview: boolean;
  onSaveAssessment: (asm: Assessment, isCreate: boolean) => Promise<void>;
  onUpsertMastery: (tm: TopicMastery, exists: boolean) => Promise<void>;
  onSaveGap: (gap: KnowledgeGap) => Promise<void>;
  onLogSession: (s: { subject: string; activityType: string; durationMinutes: number; date: string }) => Promise<void>;
}

const ALL_TYPES: Array<{ id: QuestionType; label: string }> = [
  { id: 'mcq', label: 'MCQ' },
  { id: 'true_false', label: 'True / False' },
  { id: 'short', label: 'Short Answer' },
  { id: 'descriptive', label: 'Descriptive' },
  { id: 'numerical', label: 'Numerical' },
];

export function AssessmentsView({
  assessments,
  materials,
  topicMastery,
  isPreview,
  onSaveAssessment,
  onUpsertMastery,
  onSaveGap,
  onLogSession,
}: Props) {
  const { notify } = useToast();
  const [subject, setSubject] = useState('Mathematics');
  const [topic, setTopic] = useState('Derivatives');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [count, setCount] = useState(5);
  const [timeLimit, setTimeLimit] = useState(15);
  const [language, setLanguage] = useState<TutorLanguage>('en');
  const [selectedTypes, setSelectedTypes] = useState<QuestionType[]>(['mcq', 'true_false', 'short']);
  const [materialId, setMaterialId] = useState('');
  const [generating, setGenerating] = useState(false);

  const [activeAsm, setActiveAsm] = useState<Assessment | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [qIndex, setQIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [evalResults, setEvalResults] = useState<Record<string, AssessmentEvaluation>>({});

  useEffect(() => {
    if (!activeAsm || activeAsm.status === 'evaluated' || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeAsm, secondsLeft]);

  const toggleType = (id: QuestionType) => {
    setSelectedTypes((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((t) => t !== id) : prev) : [...prev, id],
    );
  };

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    if (isPreview) {
      notify('Sign in with Google to generate custom adaptive assessments with Gemini AI.', 'info');
      return;
    }
    setGenerating(true);
    try {
      const mat = materials.find((m) => m.id === materialId);
      const gen = await callAiEndpoint<{ title: string; questions: AssessmentQuestion[] }>(
        '/api/ai/assessments/generate',
        {
          subject,
          topic,
          difficulty,
          count,
          types: selectedTypes,
          language,
          materialContext: mat ? { title: mat.title, text: mat.extractedText || mat.summary || '' } : null,
        },
      );
      const newAsm: Assessment = {
        id: safeId('asm'),
        ownerUid: '',
        title: gen.title.slice(0, 200),
        subject: subject.slice(0, 100),
        topic: topic.slice(0, 160),
        difficulty,
        timeLimitMinutes: timeLimit,
        questions: gen.questions,
        answers: {},
        status: 'in_progress',
        materialId: mat?.id || '',
      };
      await onSaveAssessment(newAsm, true);
      setActiveAsm(newAsm);
      setAnswers({});
      setEvalResults({});
      setQIndex(0);
      setSecondsLeft(timeLimit * 60);
      notify('Assessment created — good luck!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not generate assessment.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = async () => {
    if (!activeAsm || submitting) return;
    setSubmitting(true);
    try {
      const evaluations: AssessmentEvaluation[] = [];
      const openItems: Array<{ questionId: string; prompt: string; expectedAnswer: string; studentAnswer: string; maxPoints: number }> = [];

      for (const q of activeAsm.questions) {
        const ans = answers[q.id] || '';
        const objEval = gradeObjectiveQuestion(q, ans);
        if (objEval) {
          evaluations.push(objEval);
        } else {
          openItems.push({
            questionId: q.id,
            prompt: q.prompt,
            expectedAnswer: q.correctAnswer,
            studentAnswer: ans || '(no answer provided)',
            maxPoints: q.points,
          });
        }
      }

      let aiSummary = '';
      if (openItems.length > 0 && !isPreview) {
        const aiEval = await callAiEndpoint<{ evaluations: AssessmentEvaluation[]; summary: string }>(
          '/api/ai/assessments/evaluate',
          { items: openItems },
        );
        evaluations.push(...aiEval.evaluations);
        aiSummary = aiEval.summary;
      }

      const { score, maxScore, percent } = summarizeScores(evaluations);
      const evalMap: Record<string, AssessmentEvaluation> = {};
      evaluations.forEach((ev) => { evalMap[ev.questionId] = ev; });
      setEvalResults(evalMap);

      const updatedAsm: Assessment = {
        ...activeAsm,
        answers,
        score,
        maxScore,
        status: 'evaluated',
        feedbackSummary: aiSummary || `Scored ${score}/${maxScore} (${percent}%).`,
      };
      await onSaveAssessment(updatedAsm, false);
      setActiveAsm(updatedAsm);

      // Update topic mastery deterministically
      const topicName = activeAsm.topic || activeAsm.subject;
      const existingMastery = topicMastery.find(
        (tm) => tm.subject.toLowerCase() === activeAsm.subject.toLowerCase() && tm.topic.toLowerCase() === topicName.toLowerCase(),
      );
      const correctCount = evaluations.filter((ev) => ev.isCorrect).length;
      const next = computeUpdatedMastery({
        current: existingMastery,
        correctInAttempt: correctCount,
        totalInAttempt: evaluations.length,
      });
      const masteryDoc: TopicMastery = {
        id: existingMastery?.id || safeId('tm'),
        ownerUid: '',
        subject: activeAsm.subject,
        topic: topicName,
        ...next,
      };
      await onUpsertMastery(masteryDoc, Boolean(existingMastery));

      const gapCheck = shouldFlagKnowledgeGap(next);
      if (gapCheck.flag) {
        await onSaveGap({
          id: safeId('gap'),
          ownerUid: '',
          subject: activeAsm.subject,
          topic: topicName,
          reason: gapCheck.reason,
          confidence: gapCheck.confidence,
          evidenceCount: next.evidenceCount,
          recommendedAction: `Review "${topicName}" with the AI Tutor and retry a targeted practice set.`,
          suggestedMaterialId: activeAsm.materialId || '',
          status: 'open',
        });
      }

      await onLogSession({
        subject: activeAsm.subject,
        activityType: 'Assessment',
        durationMinutes: Math.max(5, Math.round((activeAsm.timeLimitMinutes || 15) * 0.6)),
        date: new Date().toISOString().slice(0, 10),
      });

      notify(`Assessment evaluated: ${score}/${maxScore} (${percent}%)`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Evaluation failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (activeAsm) {
    const q = activeAsm.questions[qIndex];
    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    const isEvaluated = activeAsm.status === 'evaluated';

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5">
          <div>
            <h2 className="font-display font-bold text-lg">{activeAsm.title}</h2>
            <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">
              {activeAsm.subject} · {activeAsm.difficulty} · {activeAsm.questions.length} questions
            </p>
          </div>
          <div className="flex items-center gap-3">
            {!isEvaluated && (
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tabular-nums px-3 py-1.5 rounded-lg bg-[#F0EDFF] dark:bg-[#1F1D3A] text-[#6257E8] dark:text-[#B4A7FF]">
                <Clock className="w-3.5 h-3.5" />
                {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </span>
            )}
            <button
              type="button"
              onClick={() => setActiveAsm(null)}
              className="px-3.5 py-2 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-xs font-semibold"
            >
              Back to list
            </button>
          </div>
        </div>

        {isEvaluated && (
          <div className="bg-[#F0EDFF]/70 dark:bg-[#1F1D3A] border border-[#6257E8]/25 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-display font-bold text-base">
                Score: {activeAsm.score}/{activeAsm.maxScore}
              </p>
              <p className="text-xs text-[#55586E] dark:text-[#C5BDF5] mt-1">{activeAsm.feedbackSummary}</p>
            </div>
            <span className="text-xs text-[#6257E8] dark:text-[#B4A7FF] font-medium">
              Topic mastery &amp; gap checks updated
            </span>
          </div>
        )}

        {q && (
          <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap gap-1.5">
              {activeAsm.questions.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setQIndex(i)}
                  className={`w-8 h-8 rounded-lg text-xs font-mono font-semibold tabular-nums transition-colors ${
                    i === qIndex
                      ? 'bg-[#6257E8] text-white'
                      : answers[item.id]
                        ? 'bg-[#F0EDFF] dark:bg-[#1F1D3A] text-[#6257E8] dark:text-[#B4A7FF]'
                        : 'bg-[#F7F8FC] dark:bg-[#0B0E17] border border-[#E8E9F1] dark:border-[#262D42]'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] capitalize">
                Question {qIndex + 1} · {q.type.replace('_', ' ')} · {q.points} pt{q.points > 1 ? 's' : ''}
              </p>
              <h3 className="font-display font-semibold text-base sm:text-lg leading-snug">{q.prompt}</h3>

              {(q.type === 'mcq' || q.type === 'true_false') && q.options ? (
                <div className="space-y-2 pt-2">
                  {q.options.map((opt) => {
                    const checked = answers[q.id] === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={isEvaluated}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                        className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors ${
                          checked
                            ? 'border-[#6257E8] bg-[#F0EDFF]/70 dark:bg-[#1F1D3A] font-medium'
                            : 'border-[#E8E9F1] dark:border-[#262D42] hover:border-[#6257E8]/40'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <textarea
                  rows={q.type === 'descriptive' ? 5 : 2}
                  disabled={isEvaluated}
                  value={answers[q.id] || ''}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder={q.type === 'numerical' ? 'Enter numerical value...' : 'Type your answer...'}
                  className="w-full rounded-xl border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-4 py-3 text-sm"
                />
              )}

              {isEvaluated && evalResults[q.id] && (
                <div className={`rounded-xl p-4 text-xs flex items-start gap-2.5 ${evalResults[q.id].isCorrect ? 'bg-[#20A66A]/10 text-[#15754A] dark:text-[#6EE7B7]' : 'bg-[#E65B68]/10 text-[#B8323F] dark:text-[#FCA5A5]'}`}>
                  {evalResults[q.id].isCorrect ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                  <div>
                    <p className="font-semibold">
                      {evalResults[q.id].awardedPoints}/{evalResults[q.id].maxPoints} pts
                    </p>
                    <p className="mt-0.5 leading-relaxed">{evalResults[q.id].feedback}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-[#E8E9F1] dark:border-[#262D42]">
              <button
                type="button"
                disabled={qIndex === 0}
                onClick={() => setQIndex((i) => Math.max(0, i - 1))}
                className="px-4 py-2 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-xs font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              <div className="flex items-center gap-2">
                {qIndex < activeAsm.questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setQIndex((i) => i + 1)}
                    className="px-4 py-2 rounded-lg bg-[#6257E8] text-white text-xs font-semibold"
                  >
                    Next
                  </button>
                ) : !isEvaluated ? (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmit}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#20A66A] hover:bg-[#198E59] text-white text-xs font-semibold"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Submit &amp; Evaluate
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleGenerate}
        className="lg:col-span-5 bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-6 space-y-4 self-start"
      >
        <div>
          <h2 className="font-display font-bold text-lg">Create Adaptive Assessment</h2>
          <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] mt-1">
            Generated by Gemini AI and graded with automatic + rubric evaluation.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="asm-sub" className="block text-xs font-medium mb-1">Subject</label>
            <input id="asm-sub" value={subject} onChange={(e) => setSubject(e.target.value)} required className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs" />
          </div>
          <div>
            <label htmlFor="asm-topic" className="block text-xs font-medium mb-1">Topic</label>
            <input id="asm-topic" value={topic} onChange={(e) => setTopic(e.target.value)} required className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label htmlFor="asm-diff" className="block text-xs font-medium mb-1">Difficulty</label>
            <select id="asm-diff" value={difficulty} onChange={(e) => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')} className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-2.5 py-2 text-xs">
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
          <div>
            <label htmlFor="asm-count" className="block text-xs font-medium mb-1">Questions</label>
            <input id="asm-count" type="number" min={2} max={12} value={count} onChange={(e) => setCount(Number(e.target.value))} className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-2.5 py-2 text-xs tabular-nums" />
          </div>
          <div>
            <label htmlFor="asm-time" className="block text-xs font-medium mb-1">Minutes</label>
            <input id="asm-time" type="number" min={5} max={90} value={timeLimit} onChange={(e) => setTimeLimit(Number(e.target.value))} className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-2.5 py-2 text-xs tabular-nums" />
          </div>
        </div>
        <div>
          <span className="block text-xs font-medium mb-1.5">Question formats</span>
          <div className="flex flex-wrap gap-1.5">
            {ALL_TYPES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => toggleType(t.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                  selectedTypes.includes(t.id)
                    ? 'bg-[#6257E8] border-[#6257E8] text-white'
                    : 'bg-[#F7F8FC] dark:bg-[#0B0E17] border-[#E8E9F1] dark:border-[#262D42] text-[#73758B]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="asm-lang" className="block text-xs font-medium mb-1">Language</label>
            <select id="asm-lang" value={language} onChange={(e) => setLanguage(e.target.value as TutorLanguage)} className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-2.5 py-2 text-xs">
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="bilingual">Bilingual</option>
            </select>
          </div>
          <div>
            <label htmlFor="asm-mat" className="block text-xs font-medium mb-1">Source material</label>
            <select id="asm-mat" value={materialId} onChange={(e) => setMaterialId(e.target.value)} className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-2.5 py-2 text-xs">
              <option value="">General topic</option>
              {materials.filter((m) => m.status === 'analyzed').map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
            </select>
          </div>
        </div>
        <button
          type="submit"
          disabled={generating}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] disabled:opacity-60 text-white text-xs font-semibold py-2.5"
        >
          {generating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          Generate Assessment
        </button>
      </form>

      <div className="lg:col-span-7 bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-6 space-y-4">
        <h3 className="font-display font-bold text-base">Assessment History</h3>
        {assessments.length === 0 ? (
          <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] py-8 text-center">
            No assessments yet. Generate your first diagnostic check on the left.
          </p>
        ) : (
          <div className="space-y-3">
            {assessments.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border border-[#E8E9F1] dark:border-[#262D42]"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate">{a.title}</p>
                  <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] mt-0.5 capitalize">
                    {a.subject} · {a.difficulty} · {a.status}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {typeof a.score === 'number' && typeof a.maxScore === 'number' && a.maxScore > 0 && (
                    <span className="font-mono text-sm font-bold tabular-nums text-[#6257E8] dark:text-[#A792FF]">
                      {a.score}/{a.maxScore}
                    </span>
                  )}
                  {a.questions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveAsm(a);
                        setAnswers(a.answers || {});
                        setQIndex(0);
                        setSecondsLeft((a.timeLimitMinutes || 15) * 60);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#F7F8FC] dark:bg-[#0B0E17] border border-[#E8E9F1] dark:border-[#262D42] text-xs font-semibold hover:border-[#6257E8]/50"
                    >
                      {a.status === 'evaluated' ? 'Review' : 'Resume'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
