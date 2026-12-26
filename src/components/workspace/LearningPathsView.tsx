import { useState, type FormEvent } from 'react';
import { CheckCircle2, Circle, MessageSquare, Plus, Route, Trash2 } from 'lucide-react';
import { buildAdaptiveLearningPathSteps } from '../../lib/adaptiveEngine';
import { safeId } from '../../lib/firebase';
import { deleteUserDoc, saveUserDoc } from '../../data/firestoreService';
import type { LearningPath, TopicMastery } from '../../types';
import { useToast } from '../ToastProvider';

interface Props {
  uid: string | null;
  isPreview: boolean;
  paths: LearningPath[];
  topicMastery: TopicMastery[];
  subjects: string[];
  onChange: (next: LearningPath[]) => void;
  onStudyTopic: (prompt: string, subject: string) => void;
}

export function LearningPathsView({ uid, isPreview, paths, topicMastery, subjects, onChange, onStudyTopic }: Props) {
  const { notify } = useToast();
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(subjects[0] || 'Mathematics');
  const [goal, setGoal] = useState('');
  const [extraTopics, setExtraTopics] = useState('');
  const [showForm, setShowForm] = useState(false);

  const handleGeneratePath = async (e: FormEvent) => {
    e.preventDefault();
    const cleanSubject = subject.trim() || 'General';
    const matchingMastery = topicMastery.filter(
      (m) => m.subject.toLowerCase() === cleanSubject.toLowerCase(),
    );
    const fallbackTopics = extraTopics
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const steps = buildAdaptiveLearningPathSteps({
      subject: cleanSubject,
      masteries: matchingMastery,
      fallbackTopics: fallbackTopics.length > 0 ? fallbackTopics : ['Foundations', 'Core Principles', 'Applied Practice'],
    });

    const id = safeId('lp');
    const newPath: LearningPath = {
      id,
      ownerUid: uid || 'preview',
      title: title.trim() || `${cleanSubject} Adaptive Path`,
      subject: cleanSubject,
      goal: goal.trim() || `Strengthen weak concepts and verify mastery in ${cleanSubject}.`,
      steps,
      progress: 0,
    };

    if (!isPreview && uid) {
      try {
        await saveUserDoc(
          uid,
          'learningPaths',
          id,
          {
            title: newPath.title,
            subject: newPath.subject,
            goal: newPath.goal,
            steps: newPath.steps,
            progress: newPath.progress,
          },
          true,
        );
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not save learning path.', 'error');
        return;
      }
    }

    onChange([newPath, ...paths]);
    setTitle('');
    setGoal('');
    setExtraTopics('');
    setShowForm(false);
    notify('Adaptive learning path generated from your mastery evidence.', 'success');
  };

  const toggleStep = async (path: LearningPath, stepId: string) => {
    const nextSteps = path.steps.map((s) =>
      s.id === stepId ? { ...s, completed: !s.completed } : s,
    );
    const completedCount = nextSteps.filter((s) => s.completed).length;
    const nextProgress = nextSteps.length > 0 ? Math.round((completedCount / nextSteps.length) * 100) : 0;

    if (!isPreview && uid) {
      try {
        await saveUserDoc(
          uid,
          'learningPaths',
          path.id,
          {
            title: path.title,
            subject: path.subject,
            goal: path.goal || '',
            steps: nextSteps,
            progress: nextProgress,
          },
          false,
        );
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not update step.', 'error');
        return;
      }
    }

    onChange(
      paths.map((p) => (p.id === path.id ? { ...p, steps: nextSteps, progress: nextProgress } : p)),
    );
  };

  const handleDelete = async (id: string) => {
    if (!isPreview && uid) {
      try {
        await deleteUserDoc(uid, 'learningPaths', id);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not delete path.', 'error');
        return;
      }
    }
    onChange(paths.filter((p) => p.id !== id));
    notify('Learning path removed.', 'info');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#17172A] dark:text-[#F1F3FA]">
            Personalized Learning Paths
          </h2>
          <p className="text-sm text-[#73758B] dark:text-[#9BA0B8] mt-0.5">
            Every recommendation explains what to study, why it is prioritized, the supporting evidence, and your next step.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] text-white text-xs font-semibold whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Generate Path
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleGeneratePath}
          className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Path Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Calculus Exam Recovery Plan"
                className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Subject</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Mathematics, Physics, Computer Science..."
                className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Goal (optional)</label>
              <input
                type="text"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="Score 85%+ on semester finals"
                className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Additional syllabus topics (comma-separated)</label>
              <input
                type="text"
                value={extraTopics}
                onChange={(e) => setExtraTopics(e.target.value)}
                placeholder="Vectors, Eigenvalues, Integrals"
                className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] text-white text-xs font-semibold"
            >
              Build Adaptive Path
            </button>
          </div>
        </form>
      )}

      {paths.length === 0 ? (
        <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-10 text-center space-y-2">
          <Route className="w-8 h-8 mx-auto text-[#6257E8] dark:text-[#A792FF]" />
          <p className="font-display font-semibold text-base">No learning paths created yet</p>
          <p className="text-sm text-[#73758B] dark:text-[#9BA0B8] max-w-md mx-auto">
            Generate an adaptive learning path ordered by your weakest recorded topic mastery and upcoming syllabus topics.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {paths.map((path) => (
            <div key={path.id} className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#6257E8] dark:text-[#B4A7FF]">{path.subject}</p>
                  <h3 className="font-display text-lg font-bold text-[#17172A] dark:text-[#F1F3FA]">{path.title}</h3>
                  {path.goal && <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] mt-0.5">{path.goal}</p>}
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="font-mono text-sm font-bold tabular-nums text-[#6257E8] dark:text-[#B4A7FF]">{path.progress}%</p>
                    <p className="text-[11px] text-[#73758B]">Complete</p>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete learning path"
                    onClick={() => void handleDelete(path.id)}
                    className="p-2 rounded-lg text-[#73758B] hover:text-[#E65B68] hover:bg-[#E65B68]/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="h-2 rounded-full bg-[#F0EDFF] dark:bg-[#1F1D3A] overflow-hidden">
                <div className="h-full rounded-full bg-[#6257E8] transition-all" style={{ width: `${path.progress}%` }} />
              </div>

              <div className="divide-y divide-[#E8E9F1] dark:divide-[#262D42]">
                {path.steps.map((step) => (
                  <div key={step.id} className="py-4 first:pt-0 last:pb-0 flex items-start gap-3">
                    <button
                      type="button"
                      aria-label={step.completed ? 'Mark step incomplete' : 'Mark step complete'}
                      onClick={() => void toggleStep(path, step.id)}
                      className="mt-0.5 shrink-0 text-[#6257E8] dark:text-[#A792FF]"
                    >
                      {step.completed ? <CheckCircle2 className="w-5 h-5 text-[#20A66A]" /> : <Circle className="w-5 h-5" />}
                    </button>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className={`text-sm font-semibold ${step.completed ? 'line-through text-[#73758B]' : 'text-[#17172A] dark:text-[#F1F3FA]'}`}>
                          {step.topic}
                        </p>
                        <button
                          type="button"
                          onClick={() => onStudyTopic(`Teach me "${step.topic}" in ${path.subject} step by step. Goal: ${step.activity}`, path.subject)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#6257E8] dark:text-[#A792FF] hover:underline"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          Study with Tutor
                        </button>
                      </div>
                      <p className="text-xs text-[#55586E] dark:text-[#C5CBE0]">{step.what} {step.why}</p>
                      <div className="grid sm:grid-cols-3 gap-2 pt-1 text-[11px] text-[#73758B] dark:text-[#9BA0B8]">
                        <div><strong className="text-[#17172A] dark:text-[#E5E8F5]">Evidence:</strong> {step.evidence}</div>
                        <div><strong className="text-[#17172A] dark:text-[#E5E8F5]">Activity:</strong> {step.activity}</div>
                        <div><strong className="text-[#17172A] dark:text-[#E5E8F5]">Next:</strong> {step.nextStep}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
