import { useState } from 'react';
import { CheckCircle2, Code2, Eye, Lightbulb, Loader2, PlaySquare, Sparkles, Trash2 } from 'lucide-react';
import { callAiEndpoint } from '../../lib/aiClient';
import { safeId } from '../../lib/firebase';
import { deleteUserDoc, saveUserImmutableDoc, type WorkspaceSnapshot } from '../../data/firestoreService';
import { useToast } from '../ToastProvider';

interface Props {
  uid: string | null;
  isPreview: boolean;
  submissions: WorkspaceSnapshot['practiceSubmissions'];
  onChange: (next: WorkspaceSnapshot['practiceSubmissions']) => void;
}

interface PresetProblem {
  id: string;
  subject: string;
  title: string;
  prompt: string;
  sampleTests: string;
  starter: Record<string, string>;
}

const PRESETS: PresetProblem[] = [
  {
    id: 'p_bin_search',
    subject: 'Computer Science',
    title: 'Binary Search (First Occurrence)',
    prompt: 'Given a sorted array of integers nums (may contain duplicates) and a target integer, return the index of the FIRST occurrence of target, or -1 if absent. Aim for O(log n) time.',
    sampleTests: 'Input: nums = [1, 2, 2, 2, 4, 7], target = 2  →  Output: 1\nInput: nums = [3, 5, 9], target = 4  →  Output: -1',
    starter: {
      Python: 'def first_occurrence(nums, target):\n    lo, hi = 0, len(nums) - 1\n    ans = -1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if nums[mid] == target:\n            ans = mid\n            hi = mid - 1\n        elif nums[mid] < target:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return ans\n',
      JavaScript: 'function firstOccurrence(nums, target) {\n  let lo = 0, hi = nums.length - 1, ans = -1;\n  while (lo <= hi) {\n    const mid = Math.floor((lo + hi) / 2);\n    if (nums[mid] === target) {\n      ans = mid;\n      hi = mid - 1;\n    } else if (nums[mid] < target) {\n      lo = mid + 1;\n    } else {\n      hi = mid - 1;\n    }\n  }\n  return ans;\n}\n',
      'C++': 'int firstOccurrence(const vector<int>& nums, int target) {\n    int lo = 0, hi = (int)nums.size() - 1, ans = -1;\n    while (lo <= hi) {\n        int mid = lo + (hi - lo) / 2;\n        if (nums[mid] == target) { ans = mid; hi = mid - 1; }\n        else if (nums[mid] < target) lo = mid + 1;\n        else hi = mid - 1;\n    }\n    return ans;\n}\n',
      Java: 'public static int firstOccurrence(int[] nums, int target) {\n    int lo = 0, hi = nums.length - 1, ans = -1;\n    while (lo <= hi) {\n        int mid = lo + (hi - lo) / 2;\n        if (nums[mid] == target) { ans = mid; hi = mid - 1; }\n        else if (nums[mid] < target) lo = mid + 1;\n        else hi = mid - 1;\n    }\n    return ans;\n}\n',
    },
  },
  {
    id: 'p_int_parts',
    subject: 'Mathematics',
    title: 'Evaluate ∫ x · e^(2x) dx',
    prompt: 'Compute the indefinite integral ∫ x · e^(2x) dx using Integration by Parts. Clearly identify u, dv, du, and v, and simplify your final expression including + C.',
    sampleTests: 'Hint check: differentiate your final answer to verify it equals x · e^(2x).',
    starter: {
      Math: 'Let u = x  =>  du = dx\nLet dv = e^(2x) dx  =>  v = (1/2) e^(2x)\n\n∫ x·e^(2x) dx = u·v − ∫ v du\n= ',
    },
  },
  {
    id: 'p_logic',
    subject: 'Logical Reasoning',
    title: 'Scheduling Constraint Deduction',
    prompt: 'Five lectures (A, B, C, D, E) run once each Mon–Fri. A must precede C by exactly 2 days. D cannot be on Monday or Friday. B must occur immediately after D. Determine a valid schedule and prove uniqueness or list alternatives.',
    sampleTests: 'Verify: day(C) - day(A) = 2, day(D) in {Tue, Wed, Thu}, day(B) = day(D) + 1.',
    starter: {
      Reasoning: 'Constraints:\n1. day(C) = day(A) + 2\n2. D ∈ {Tue, Wed, Thu}\n3. day(B) = day(D) + 1\n\nTesting D = Tue:\n',
    },
  },
  {
    id: 'p_physics',
    subject: 'Physics',
    title: 'Faraday & Lenz Induction EMF',
    prompt: 'A circular coil of 40 turns and area 0.05 m² sits perpendicular to a uniform magnetic field that drops linearly from 0.8 T to 0.2 T in 0.4 s. Calculate the magnitude and direction of the induced EMF.',
    sampleTests: 'Formula: ε = −N · (ΔΦ / Δt) where Φ = B · A · cos(θ). Expected magnitude: 3.0 V.',
    starter: {
      Physics: 'Given:\nN = 40 turns\nA = 0.05 m²\nΔB = 0.2 - 0.8 = -0.6 T\nΔt = 0.4 s\n\nε = -N · A · (ΔB / Δt) =\n',
    },
  },
];

const LANGUAGES_BY_SUBJECT: Record<string, string[]> = {
  'Computer Science': ['Python', 'JavaScript', 'C++', 'Java'],
  Mathematics: ['Math'],
  'Logical Reasoning': ['Reasoning'],
  Physics: ['Physics'],
};

export function PracticeLabView({ uid, isPreview, submissions, onChange }: Props) {
  const { notify } = useToast();
  const [selectedId, setSelectedId] = useState(PRESETS[0].id);
  const preset = PRESETS.find((p) => p.id === selectedId) || PRESETS[0];
  const languages = LANGUAGES_BY_SUBJECT[preset.subject] || ['Text'];

  const [language, setLanguage] = useState(languages[0]);
  const [work, setWork] = useState(preset.starter[languages[0]] || '');
  const [busyMode, setBusyMode] = useState<'review' | 'hint' | 'solution' | null>(null);
  const [feedback, setFeedback] = useState('');
  const [feedbackMode, setFeedbackMode] = useState<'review' | 'hint' | 'solution' | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [useCustom, setUseCustom] = useState(false);

  const selectPreset = (p: PresetProblem) => {
    setUseCustom(false);
    setSelectedId(p.id);
    const langs = LANGUAGES_BY_SUBJECT[p.subject] || ['Text'];
    setLanguage(langs[0]);
    setWork(p.starter[langs[0]] || '');
    setFeedback('');
    setFeedbackMode(null);
  };

  const handleLanguageChange = (nextLang: string) => {
    setLanguage(nextLang);
    if (!useCustom && preset.starter[nextLang]) {
      setWork(preset.starter[nextLang]);
    }
  };

  const activeTitle = useCustom ? customTitle.trim() || 'Custom Practice Problem' : preset.title;
  const activePrompt = useCustom ? customPrompt.trim() || 'Solve the problem clearly.' : preset.prompt;
  const activeSubject = useCustom ? 'General Practice' : preset.subject;

  const runAiAction = async (mode: 'review' | 'hint' | 'solution') => {
    if (isPreview) {
      notify('Practice Lab AI review requires signing in with Google.', 'info');
      return;
    }
    if (!work.trim() && mode === 'review') {
      notify('Write your solution or reasoning before requesting review.', 'error');
      return;
    }
    setBusyMode(mode);
    setFeedback('');
    try {
      const res = await callAiEndpoint<{ feedback: string }>('/api/ai/practice/review', {
        subject: activeSubject,
        language,
        problemTitle: activeTitle,
        problemPrompt: activePrompt,
        work: work.trim() || '(No attempt written yet)',
        mode,
      });
      setFeedback(res.feedback);
      setFeedbackMode(mode);

      if (uid && mode === 'review') {
        const subId = safeId('sub');
        const record = {
          id: subId,
          subject: activeSubject,
          language,
          problemTitle: activeTitle,
          work: work.slice(0, 12000),
          feedback: res.feedback.slice(0, 8000),
          status: 'reviewed',
          createdAt: new Date().toISOString(),
        };
        await saveUserImmutableDoc(uid, 'practiceSubmissions', subId, {
          subject: record.subject,
          language: record.language,
          problemTitle: record.problemTitle,
          work: record.work,
          feedback: record.feedback,
          status: 'reviewed',
        });
        onChange([record, ...submissions]);
        notify('Review completed and saved to submission history.', 'success');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not run AI practice assistant.', 'error');
    } finally {
      setBusyMode(null);
    }
  };

  const handleSaveAttempt = async () => {
    if (!work.trim()) {
      notify('Write an attempt before saving.', 'error');
      return;
    }
    const subId = safeId('sub');
    const record = {
      id: subId,
      subject: activeSubject,
      language,
      problemTitle: activeTitle,
      work: work.slice(0, 12000),
      feedback: feedback || '',
      status: 'saved',
      createdAt: new Date().toISOString(),
    };
    if (!isPreview && uid) {
      try {
        await saveUserImmutableDoc(uid, 'practiceSubmissions', subId, {
          subject: record.subject,
          language: record.language,
          problemTitle: record.problemTitle,
          work: record.work,
          feedback: record.feedback,
          status: 'saved',
        });
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not save attempt.', 'error');
        return;
      }
    }
    onChange([record, ...submissions]);
    notify('Attempt saved to history.', 'success');
  };

  const handleDeleteSubmission = async (id: string) => {
    if (!isPreview && uid) {
      try {
        await deleteUserDoc(uid, 'practiceSubmissions', id);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not delete submission.', 'error');
        return;
      }
    }
    onChange(submissions.filter((s) => s.id !== id));
    notify('Submission removed.', 'info');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#17172A] dark:text-[#F1F3FA]">
            Interactive Practice Lab
          </h2>
          <p className="text-sm text-[#73758B] dark:text-[#9BA0B8] mt-0.5">
            Guided Practice Mode — solve math, logic, science, and coding problems with AI debugging hints and structured feedback.
          </p>
        </div>
        <div className="text-xs px-3 py-1.5 rounded-lg bg-[#F0EDFF] dark:bg-[#1F1D3A] text-[#6257E8] dark:text-[#B4A7FF] font-medium self-start sm:self-auto whitespace-nowrap shrink-0">
          Practice Mode · AI static review (not executed)
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Problem List */}
        <aside className="lg:col-span-4 space-y-3">
          <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h3 className="font-display font-semibold text-sm">Problem Library</h3>
              <button
                type="button"
                onClick={() => {
                  setUseCustom(true);
                  setLanguage('Text');
                  setFeedback('');
                }}
                className="text-xs font-semibold text-[#6257E8] dark:text-[#A792FF] hover:underline"
              >
                + Custom
              </button>
            </div>
            {PRESETS.map((p) => {
              const active = !useCustom && selectedId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectPreset(p)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                    active
                      ? 'bg-[#F0EDFF] dark:bg-[#1F1D3A] border-[#6257E8]/40'
                      : 'bg-[#F7F8FC] dark:bg-[#0B0E17] border-[#E8E9F1] dark:border-[#262D42] hover:border-[#6257E8]/30'
                  }`}
                >
                  <p className="text-[11px] font-medium text-[#6257E8] dark:text-[#B4A7FF]">{p.subject}</p>
                  <p className="text-sm font-semibold text-[#17172A] dark:text-[#F1F3FA] mt-0.5">{p.title}</p>
                </button>
              );
            })}
          </div>

          <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-4 space-y-3">
            <h3 className="font-display font-semibold text-sm">Recent Attempts</h3>
            {submissions.length === 0 ? (
              <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">No practice attempts saved yet.</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {submissions.slice(0, 12).map((s) => (
                  <div
                    key={s.id}
                    className="p-3 rounded-xl bg-[#F7F8FC] dark:bg-[#0B0E17] border border-[#E8E9F1] dark:border-[#262D42] flex items-start justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setWork(s.work);
                        setFeedback(s.feedback || '');
                        setFeedbackMode(s.feedback ? 'review' : null);
                      }}
                      className="text-left min-w-0 flex-1"
                    >
                      <p className="text-xs font-semibold truncate text-[#17172A] dark:text-[#F1F3FA]">{s.problemTitle}</p>
                      <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8] mt-0.5">
                        {s.subject} · {s.status}
                      </p>
                    </button>
                    <button
                      type="button"
                      aria-label="Delete attempt"
                      onClick={() => void handleDeleteSubmission(s.id)}
                      className="text-[#73758B] hover:text-[#E65B68] p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Active Workbench */}
        <section className="lg:col-span-8 space-y-4">
          <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 sm:p-6 space-y-4">
            {useCustom ? (
              <div className="space-y-3">
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="Problem title (e.g. Equilibrium constant derivation)"
                  className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#6257E8]/40"
                />
                <textarea
                  rows={3}
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="Paste the problem statement or question prompt here..."
                  className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#6257E8]/40"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-[#6257E8] dark:text-[#B4A7FF]">{preset.subject}</p>
                    <h3 className="font-display text-lg font-bold text-[#17172A] dark:text-[#F1F3FA]">{preset.title}</h3>
                  </div>
                  <select
                    aria-label="Select language"
                    value={language}
                    onChange={(e) => handleLanguageChange(e.target.value)}
                    className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-1.5 text-xs font-medium"
                  >
                    {languages.map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                </div>
                <p className="text-sm text-[#55586E] dark:text-[#C5CBE0] leading-relaxed">{preset.prompt}</p>
                <div className="rounded-xl bg-[#F7F8FC] dark:bg-[#0B0E17] border border-[#E8E9F1] dark:border-[#262D42] p-3 font-mono text-xs text-[#55586E] dark:text-[#A5ABC4] whitespace-pre-wrap">
                  {preset.sampleTests}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="practice-editor" className="text-xs font-semibold flex items-center gap-1.5 text-[#17172A] dark:text-[#F1F3FA]">
                  <Code2 className="w-4 h-4 text-[#6257E8] dark:text-[#A792FF]" />
                  Workspace Editor ({language})
                </label>
                <span className="text-[11px] text-[#73758B] dark:text-[#9BA0B8] tabular-nums">
                  {work.length} chars
                </span>
              </div>
              <textarea
                id="practice-editor"
                rows={11}
                value={work}
                onChange={(e) => setWork(e.target.value)}
                spellCheck={false}
                placeholder="Write your code, proof, or step-by-step derivation..."
                className="w-full rounded-xl border border-[#E8E9F1] dark:border-[#262D42] bg-[#17172A] text-[#F1F3FA] font-mono text-[13px] leading-relaxed p-4 focus:outline-none focus:ring-2 focus:ring-[#6257E8]/60"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={busyMode !== null}
                onClick={() => void runAiAction('review')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] disabled:opacity-60 text-white text-xs font-semibold transition-colors"
              >
                {busyMode === 'review' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                Review My Work
              </button>
              <button
                type="button"
                disabled={busyMode !== null}
                onClick={() => void runAiAction('hint')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-white dark:bg-[#131826] hover:border-[#6257E8]/50 text-xs font-semibold transition-colors"
              >
                {busyMode === 'hint' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lightbulb className="w-4 h-4 text-[#F3A642]" />}
                Get Hint
              </button>
              <button
                type="button"
                disabled={busyMode !== null}
                onClick={() => void runAiAction('solution')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-white dark:bg-[#131826] hover:border-[#6257E8]/50 text-xs font-semibold transition-colors"
              >
                {busyMode === 'solution' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4 text-[#22BED1]" />}
                Worked Solution
              </button>
              <button
                type="button"
                onClick={() => void handleSaveAttempt()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] hover:border-[#6257E8]/50 text-xs font-semibold ml-auto"
              >
                <CheckCircle2 className="w-4 h-4 text-[#20A66A]" />
                Save Draft
              </button>
            </div>
          </div>

          {feedback && (
            <div className="bg-white dark:bg-[#131826] border border-[#6257E8]/30 rounded-2xl p-5 sm:p-6 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#6257E8] dark:text-[#B4A7FF]">
                <PlaySquare className="w-4 h-4" />
                {feedbackMode === 'hint'
                  ? 'Progressive Hints'
                  : feedbackMode === 'solution'
                    ? 'Step-by-Step Worked Solution'
                    : 'AI Mentor Review (Static Analysis — Not Executed)'}
              </div>
              <div className="text-sm text-[#17172A] dark:text-[#E5E8F5] whitespace-pre-wrap leading-relaxed">
                {feedback}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
