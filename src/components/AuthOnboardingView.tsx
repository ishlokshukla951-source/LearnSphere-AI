import { useState, type FormEvent } from 'react';
import { ArrowLeft, BookOpen, Building2, GraduationCap, Loader2, ShieldCheck, User } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { MagneticButton, SpotlightCard, SpotlightContainer } from './motion/MotionSystem';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from './ToastProvider';
import type { UserRole } from '../types';

interface Props {
  mode: 'login' | 'signup' | 'onboarding';
  onNavigate: (path: string) => void;
}

const DEFAULT_SUBJECTS = [
  'Mathematics',
  'Physics',
  'Computer Science',
  'Chemistry',
  'Biology',
  'Economics',
  'History',
  'English Literature',
];

export function AuthOnboardingView({ mode, onNavigate }: Props) {
  const { firebaseUser, signIn, completeOnboarding } = useAuth();
  const { notify } = useToast();
  const [signingIn, setSigningIn] = useState(false);
  const [saving, setSaving] = useState(false);

  const [displayName, setDisplayName] = useState(firebaseUser?.displayName || '');
  const [role, setRole] = useState<Exclude<UserRole, 'admin'>>('student');
  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const [educationLevel, setEducationLevel] = useState('Undergraduate');
  const [institution, setInstitution] = useState('');
  const [subjects, setSubjects] = useState<string[]>(['Mathematics', 'Computer Science']);
  const [learningGoals, setLearningGoals] = useState('');
  const [dailyMinutes, setDailyMinutes] = useState(60);
  const [examGoal, setExamGoal] = useState('');
  const [error, setError] = useState('');

  const handleGoogle = async () => {
    setError('');
    setSigningIn(true);
    try {
      await signIn();
      notify('Signed in with Google.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in was cancelled or blocked.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setSigningIn(false);
    }
  };

  const toggleSubject = (sub: string) => {
    setSubjects((prev) =>
      prev.includes(sub) ? prev.filter((s) => s !== sub) : [...prev, sub],
    );
  };

  const handleSubmitOnboarding = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!displayName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (subjects.length === 0) {
      setError('Select at least one subject of interest.');
      return;
    }
    setSaving(true);
    try {
      await completeOnboarding({
        displayName,
        role,
        language,
        educationLevel,
        institution,
        subjects,
        learningGoals,
        dailyMinutes,
        examGoal,
      });
      notify('Your learning profile is ready.', 'success');
      if (role === 'teacher') {
        onNavigate('/teacher');
      } else if (role === 'institution') {
        onNavigate('/institution');
      } else {
        onNavigate('/app');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save your profile.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (mode === 'onboarding' || firebaseUser) {
    return (
      <div className="min-h-screen bg-[#F7F8FC] dark:bg-[#111329] py-10 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-2 text-sm text-[#73758B] dark:text-[#9BA0B8] hover:text-[#17172A] dark:hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </button>
            <div className="flex items-center gap-2">
              <BrandLogo size={28} />
              <span className="font-display font-bold text-[#17172A] dark:text-[#F1F3FA]">Learn Sphere AI</span>
            </div>
          </div>

          <form
            onSubmit={handleSubmitOnboarding}
            className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-6 sm:p-8 space-y-6"
          >
            <div>
              <h1 className="text-2xl font-display font-bold text-[#17172A] dark:text-[#F1F3FA]">
                Set up your learning profile
              </h1>
              <p className="text-sm text-[#73758B] dark:text-[#9BA0B8] mt-1">
                We use these preferences to initialize your adaptive learning DNA — you can update them anytime.
              </p>
            </div>

            {error && (
              <div className="rounded-lg border border-[#E65B68]/40 bg-[#E65B68]/10 px-4 py-3 text-sm text-[#B8323F] dark:text-[#FF8A95]">
                {error}
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="onb-name" className="block text-sm font-medium text-[#17172A] dark:text-[#F1F3FA] mb-1.5">
                  Full name
                </label>
                <input
                  id="onb-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2.5 text-sm text-[#17172A] dark:text-[#F1F3FA] focus:outline-none focus:ring-2 focus:ring-[#6257E8]/40"
                />
              </div>
              <div>
                <label htmlFor="onb-lang" className="block text-sm font-medium text-[#17172A] dark:text-[#F1F3FA] mb-1.5">
                  Preferred language
                </label>
                <select
                  id="onb-lang"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value === 'hi' ? 'hi' : 'en')}
                  className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2.5 text-sm text-[#17172A] dark:text-[#F1F3FA] focus:outline-none focus:ring-2 focus:ring-[#6257E8]/40"
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi (हिन्दी)</option>
                </select>
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-[#17172A] dark:text-[#F1F3FA] mb-2">
                Primary workspace role
              </span>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'student' as const, label: 'Student', icon: User },
                  { id: 'teacher' as const, label: 'Teacher', icon: GraduationCap },
                  { id: 'institution' as const, label: 'Institution', icon: Building2 },
                ].map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setRole(id)}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border p-3.5 text-sm font-medium transition-colors ${
                      role === id
                        ? 'border-[#6257E8] bg-[#F0EDFF] dark:bg-[#1F1D3A] text-[#6257E8] dark:text-[#B4A7FF]'
                        : 'border-[#E8E9F1] dark:border-[#262D42] text-[#73758B] dark:text-[#9BA0B8] hover:border-[#6257E8]/40'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="onb-level" className="block text-sm font-medium text-[#17172A] dark:text-[#F1F3FA] mb-1.5">
                  Education level
                </label>
                <select
                  id="onb-level"
                  value={educationLevel}
                  onChange={(e) => setEducationLevel(e.target.value)}
                  className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2.5 text-sm text-[#17172A] dark:text-[#F1F3FA] focus:outline-none focus:ring-2 focus:ring-[#6257E8]/40"
                >
                  <option>High School</option>
                  <option>Undergraduate</option>
                  <option>Postgraduate</option>
                  <option>Competitive Exam Prep</option>
                  <option>Professional Upskilling</option>
                </select>
              </div>
              <div>
                <label htmlFor="onb-inst" className="block text-sm font-medium text-[#17172A] dark:text-[#F1F3FA] mb-1.5">
                  Institution (optional)
                </label>
                <input
                  id="onb-inst"
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="University or school name"
                  className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2.5 text-sm text-[#17172A] dark:text-[#F1F3FA] focus:outline-none focus:ring-2 focus:ring-[#6257E8]/40"
                />
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-[#17172A] dark:text-[#F1F3FA] mb-2">
                Subjects of interest
              </span>
              <div className="flex flex-wrap gap-2">
                {DEFAULT_SUBJECTS.map((sub) => {
                  const active = subjects.includes(sub);
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => toggleSubject(sub)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-[#6257E8] border-[#6257E8] text-white'
                          : 'bg-[#F7F8FC] dark:bg-[#0B0E17] border-[#E8E9F1] dark:border-[#262D42] text-[#73758B] dark:text-[#9BA0B8] hover:border-[#6257E8]/50'
                      }`}
                    >
                      {sub}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="onb-time" className="block text-sm font-medium text-[#17172A] dark:text-[#F1F3FA] mb-1.5">
                  Daily study time (minutes)
                </label>
                <input
                  id="onb-time"
                  type="number"
                  min={15}
                  max={480}
                  value={dailyMinutes}
                  onChange={(e) => setDailyMinutes(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2.5 text-sm tabular-nums text-[#17172A] dark:text-[#F1F3FA] focus:outline-none focus:ring-2 focus:ring-[#6257E8]/40"
                />
              </div>
              <div>
                <label htmlFor="onb-exam" className="block text-sm font-medium text-[#17172A] dark:text-[#F1F3FA] mb-1.5">
                  Target exam (optional)
                </label>
                <input
                  id="onb-exam"
                  type="text"
                  value={examGoal}
                  onChange={(e) => setExamGoal(e.target.value)}
                  placeholder="e.g. Semester Finals, GATE, JEE"
                  className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2.5 text-sm text-[#17172A] dark:text-[#F1F3FA] focus:outline-none focus:ring-2 focus:ring-[#6257E8]/40"
                />
              </div>
            </div>

            <div>
              <label htmlFor="onb-goals" className="block text-sm font-medium text-[#17172A] dark:text-[#F1F3FA] mb-1.5">
                Learning goals
              </label>
              <textarea
                id="onb-goals"
                rows={3}
                value={learningGoals}
                onChange={(e) => setLearningGoals(e.target.value)}
                placeholder="Master linear algebra proofs, prepare concise revision notes, improve problem solving speed..."
                className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2.5 text-sm text-[#17172A] dark:text-[#F1F3FA] focus:outline-none focus:ring-2 focus:ring-[#6257E8]/40"
              />
            </div>

            <MagneticButton
              type="submit"
              disabled={saving}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] disabled:opacity-60 text-white text-sm font-semibold py-3 transition-colors"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Complete setup & open workspace
            </MagneticButton>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8FC] dark:bg-[#111329] grid lg:grid-cols-2 items-stretch">
      <SpotlightContainer
        darkModeTint
        intensity={0.24}
        className="hidden lg:block min-h-screen bg-[#111329] text-white"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center opacity-25 mix-blend-luminosity pointer-events-none"
          style={{ backgroundImage: 'url(/src/assets/images/knowledge_network_art_1798275722656.jpg)' }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#0D0F23]/88 via-[#111329]/78 to-[#1B1745]/86 pointer-events-none"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-grid-pattern opacity-40 pointer-events-none" />
        <div className="relative z-10 flex flex-col justify-between min-h-screen p-12">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={34} />
            <span className="font-display font-bold text-lg tracking-tight">Learn Sphere AI</span>
          </div>
          <div className="max-w-md space-y-4">
            <h2 className="font-display text-3xl font-bold leading-tight text-balance">
              Learn smarter. Understand deeper. Achieve more.
            </h2>
            <p className="text-sm text-[#C7CBE0] leading-relaxed">
              Upload your syllabus or study notes, practice with adaptive assessments, detect multi-evidence knowledge gaps, and review with your personal English & Hindi AI tutor.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-[#A5ABC4]">
            <ShieldCheck className="w-4 h-4 text-[#22BED1]" />
            <span>Google-verified authentication · Private per-student data isolation</span>
          </div>
        </div>
      </SpotlightContainer>

      <div className="flex flex-col justify-center items-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 text-sm text-[#73758B] dark:text-[#9BA0B8] hover:text-[#17172A] dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>

          <div className="space-y-2">
            <h1 className="font-display text-3xl font-bold text-[#17172A] dark:text-[#F1F3FA]">
              {mode === 'signup' ? 'Create your account' : 'Sign in to Learn Sphere AI'}
            </h1>
            <p className="text-sm text-[#73758B] dark:text-[#9BA0B8]">
              Continue with your Google account to save your materials, tutor conversations, assessments, and progress securely in the cloud.
            </p>
          </div>

          {error && (
            <div className="rounded-lg border border-[#E65B68]/40 bg-[#E65B68]/10 px-4 py-3 text-sm text-[#B8323F] dark:text-[#FF8A95]">
              {error}
            </div>
          )}

          <SpotlightCard contentClassName="p-6 space-y-4">
            <MagneticButton
              type="button"
              disabled={signingIn}
              onClick={handleGoogle}
              className="w-full flex items-center justify-center gap-3 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] disabled:opacity-60 text-white text-sm font-semibold py-3 px-4 transition-colors"
            >
              {signingIn ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.8 10.2h-9.8v3.9h5.6c-.2 1.3-1.4 3.7-5.6 3.7-3.4 0-6.1-2.8-6.1-6.2s2.7-6.2 6.1-6.2c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 2.7 14.7 1.8 12 1.8 6.4 1.8 1.9 6.3 1.9 11.9S6.4 22 12 22c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.3-.2-2z"
                  />
                </svg>
              )}
              Continue with Google
            </MagneticButton>

            <div className="relative py-2">
              <div className="border-t border-[#E8E9F1] dark:border-[#262D42]" />
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-[#131826] px-3 text-xs text-[#73758B] dark:text-[#9BA0B8]">
                or explore first
              </span>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('/preview')}
              className="w-full flex items-center justify-center gap-2 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0D0F23] hover:border-[#6257E8]/50 text-[#17172A] dark:text-[#F1F3FA] text-sm font-medium py-2.5 px-4 transition-colors"
            >
              <BookOpen className="w-4 h-4 text-[#6257E8] dark:text-[#9278FF]" />
              Explore Interactive Workspace Preview
            </button>

            <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] leading-relaxed">
              The interactive preview runs locally with clearly labeled sample curriculum so you can inspect every module before signing in.
            </p>
          </SpotlightCard>

          <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] text-center">
            {mode === 'signup' ? (
              <>
                Already have an account?{' '}
                <button type="button" onClick={() => onNavigate('/login')} className="text-[#6257E8] dark:text-[#9278FF] font-medium hover:underline">
                  Sign in
                </button>
              </>
            ) : (
              <>
                New to Learn Sphere AI?{' '}
                <button type="button" onClick={() => onNavigate('/signup')} className="text-[#6257E8] dark:text-[#9278FF] font-medium hover:underline">
                  Get started
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
