import { useState, type FormEvent } from 'react';
import { Check, Loader2, Plus } from 'lucide-react';
import type { WorkspaceSnapshot } from '../../data/firestoreService';
import type { UserProfile } from '../../types';
import { todayIso } from '../../lib/validation';

interface Props {
  data: WorkspaceSnapshot;
  profile: UserProfile | null;
  isPreview: boolean;
  onUpdateProfile: (patch: Partial<Pick<UserProfile, 'educationLevel' | 'subjects' | 'learningGoals' | 'dailyMinutes' | 'examGoal' | 'language'>>) => Promise<void>;
  onLogSession: (session: { subject: string; activityType: string; durationMinutes: number; date: string }) => Promise<void>;
  onLoadStarterPack?: () => void;
}

const SUBJECT_OPTIONS = ['Mathematics', 'Physics', 'Computer Science', 'Chemistry', 'Biology', 'Economics', 'History', 'English'];

export function LearningDnaView({ data, profile, isPreview, onUpdateProfile, onLogSession, onLoadStarterPack }: Props) {
  const [educationLevel, setEducationLevel] = useState(profile?.educationLevel || 'Undergraduate');
  const [language, setLanguage] = useState<'en' | 'hi'>(profile?.language || 'en');
  const [subjects, setSubjects] = useState<string[]>(profile?.subjects || ['Mathematics', 'Computer Science']);
  const [dailyMinutes, setDailyMinutes] = useState(profile?.dailyMinutes || 60);
  const [examGoal, setExamGoal] = useState(profile?.examGoal || '');
  const [learningGoals, setLearningGoals] = useState(profile?.learningGoals || '');
  const [saving, setSaving] = useState(false);

  const [sesSubject, setSesSubject] = useState(subjects[0] || 'Mathematics');
  const [sesType, setSesType] = useState('Self Study');
  const [sesMins, setSesMins] = useState(30);
  const [logging, setLogging] = useState(false);

  const strengths = data.topicMastery.filter((t) => t.masteryScore >= 75 && t.evidenceCount >= 2);
  const practiceAreas = data.topicMastery.filter((t) => t.masteryScore < 65 && t.evidenceCount >= 2);

  const toggleSub = (sub: string) =>
    setSubjects((prev) => (prev.includes(sub) ? prev.filter((s) => s !== sub) : [...prev, sub]));

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onUpdateProfile({ educationLevel, language, subjects, dailyMinutes, examGoal, learningGoals });
    } finally {
      setSaving(false);
    }
  };

  const handleLog = async (e: FormEvent) => {
    e.preventDefault();
    setLogging(true);
    try {
      await onLogSession({
        subject: sesSubject,
        activityType: sesType,
        durationMinutes: Math.max(5, Math.min(360, sesMins)),
        date: todayIso(),
      });
    } finally {
      setLogging(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 space-y-6">
        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-6 space-y-5"
        >
          <div>
            <h2 className="font-display font-bold text-lg">AI Learning DNA Profile</h2>
            <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] mt-1">
              Editable preferences used to personalize study paths. We do not assign fixed learning styles or intelligence labels.
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="dna-level" className="block text-xs font-medium mb-1">Education level</label>
              <select
                id="dna-level"
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-sm"
              >
                <option>High School</option>
                <option>Undergraduate</option>
                <option>Postgraduate</option>
                <option>Competitive Exam Prep</option>
                <option>Professional</option>
              </select>
            </div>
            <div>
              <label htmlFor="dna-lang" className="block text-xs font-medium mb-1">Language</label>
              <select
                id="dna-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value === 'hi' ? 'hi' : 'en')}
                className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-sm"
              >
                <option value="en">English</option>
                <option value="hi">Hindi (हिन्दी)</option>
              </select>
            </div>
            <div>
              <label htmlFor="dna-mins" className="block text-xs font-medium mb-1">Daily goal (mins)</label>
              <input
                id="dna-mins"
                type="number"
                min={10}
                max={480}
                value={dailyMinutes}
                onChange={(e) => setDailyMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium mb-2">Active subjects</span>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_OPTIONS.map((sub) => {
                const active = subjects.includes(sub);
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => toggleSub(sub)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-[#6257E8] border-[#6257E8] text-white'
                        : 'bg-[#F7F8FC] dark:bg-[#0B0E17] border-[#E8E9F1] dark:border-[#262D42] text-[#73758B] dark:text-[#9BA0B8]'
                    }`}
                  >
                    {active && <Check className="w-3 h-3" />}
                    {sub}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="dna-exam" className="block text-xs font-medium mb-1">Exam preparation goal</label>
            <input
              id="dna-exam"
              type="text"
              value={examGoal}
              onChange={(e) => setExamGoal(e.target.value)}
              placeholder="e.g. Final Exams, GATE 2027"
              className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="dna-goals" className="block text-xs font-medium mb-1">Learning goals</label>
            <textarea
              id="dna-goals"
              rows={3}
              value={learningGoals}
              onChange={(e) => setLearningGoals(e.target.value)}
              className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={saving || isPreview}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] disabled:opacity-50 text-white text-xs font-semibold"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isPreview ? 'Sign in to save changes' : 'Save Learning DNA'}
            </button>
            {!isPreview && onLoadStarterPack && data.topicMastery.length === 0 && (
              <button
                type="button"
                onClick={onLoadStarterPack}
                className="px-4 py-2.5 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-xs font-semibold hover:border-[#6257E8]/50"
              >
                Load Starter Sample Curriculum
              </button>
            )}
          </div>
        </form>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 space-y-3">
            <h3 className="font-display font-semibold text-sm text-[#20A66A]">Strength Areas</h3>
            {strengths.length === 0 ? (
              <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">No topics with ≥75% mastery across 2+ checks yet.</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {strengths.map((s) => (
                  <li key={s.id} className="flex items-center justify-between">
                    <span className="font-medium truncate">{s.topic}</span>
                    <span className="font-mono tabular-nums text-[#20A66A]">{s.masteryScore}%</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 space-y-3">
            <h3 className="font-display font-semibold text-sm text-[#E65B68]">Needs Additional Practice</h3>
            {practiceAreas.length === 0 ? (
              <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">No multi-evidence weak topics detected yet.</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {practiceAreas.map((s) => (
                  <li key={s.id} className="flex items-center justify-between">
                    <span className="font-medium truncate">{s.topic}</span>
                    <span className="font-mono tabular-nums text-[#E65B68]">{s.masteryScore}%</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-6">
        <form
          onSubmit={handleLog}
          className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-6 space-y-4"
        >
          <h3 className="font-display font-bold text-base">Log Study Session</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ses-sub" className="block text-xs font-medium mb-1">Subject</label>
              <input
                id="ses-sub"
                type="text"
                value={sesSubject}
                onChange={(e) => setSesSubject(e.target.value)}
                required
                className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label htmlFor="ses-type" className="block text-xs font-medium mb-1">Activity</label>
              <select
                id="ses-type"
                value={sesType}
                onChange={(e) => setSesType(e.target.value)}
                className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs"
              >
                <option>Self Study</option>
                <option>Tutor</option>
                <option>Notes</option>
                <option>Flashcards</option>
                <option>Practice</option>
                <option>Assessment</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="ses-mins" className="block text-xs font-medium mb-1">Duration (minutes)</label>
            <input
              id="ses-mins"
              type="number"
              min={5}
              max={360}
              value={sesMins}
              onChange={(e) => setSesMins(Number(e.target.value))}
              className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs tabular-nums"
            />
          </div>
          <button
            type="submit"
            disabled={logging}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] disabled:opacity-60 text-white text-xs font-semibold py-2.5"
          >
            {logging ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            Log Session
          </button>
        </form>

        <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 space-y-3">
          <h3 className="font-display font-semibold text-base">Recent Study History</h3>
          {data.studySessions.length === 0 ? (
            <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">No study sessions logged yet.</p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {[...data.studySessions]
                .sort((a, b) => b.date.localeCompare(a.date))
                .slice(0, 12)
                .map((s) => (
                  <div key={s.id} className="flex items-center justify-between text-xs py-2 border-b border-[#E8E9F1] dark:border-[#262D42] last:border-0">
                    <div>
                      <p className="font-medium">{s.subject}</p>
                      <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8]">{s.activityType} · {s.date}</p>
                    </div>
                    <span className="font-mono tabular-nums font-semibold">{s.durationMinutes} min</span>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
