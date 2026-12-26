import { useEffect, useState, type FormEvent } from 'react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Download, HelpCircle, Loader2, Moon, Save, ShieldCheck, Sun } from 'lucide-react';
import { db } from '../../lib/firebase';
import { exportUserJson, submitSupportTicket } from '../../data/firestoreService';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../ToastProvider';

interface Props {
  isPreview: boolean;
}

const FAQS = [
  {
    q: 'How does Learn Sphere AI calculate knowledge gaps?',
    a: 'Knowledge gaps require multiple recorded evidence checks — the platform never diagnoses a gap from a single incorrect answer.',
  },
  {
    q: 'Does the AI tutor invent citations?',
    a: 'No. When you attach a study material, the tutor grounds responses in that authorized text and explicitly cites only the attached document title.',
  },
  {
    q: 'How is my personal data protected?',
    a: 'Every learner profile, note, uploaded material, and assessment is isolated per user account with strict database access rules. Email and reminder preferences live in a private sub-document.',
  },
];

export function SettingsHelpView({ isPreview }: Props) {
  const { firebaseUser, profile, email, updateProfile } = useAuth();
  const { theme, setTheme } = useTheme();
  const { notify } = useToast();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [language, setLanguage] = useState<'en' | 'hi'>(profile?.language || 'en');
  const [educationLevel, setEducationLevel] = useState(profile?.educationLevel || 'Undergraduate');
  const [institution, setInstitution] = useState(profile?.institution || '');
  const [dailyMinutes, setDailyMinutes] = useState(profile?.dailyMinutes || 60);
  const [emailReminders, setEmailReminders] = useState(true);
  const [revisionReminders, setRevisionReminders] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [ticketCategory, setTicketCategory] = useState('Technical Issue');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [submittingTicket, setSubmittingTicket] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    setLanguage(profile.language);
    setEducationLevel(profile.educationLevel || 'Undergraduate');
    setInstitution(profile.institution || '');
    setDailyMinutes(profile.dailyMinutes || 60);
  }, [profile]);

  useEffect(() => {
    if (isPreview || !firebaseUser) return;
    getDoc(doc(db, 'users', firebaseUser.uid, 'private', 'info'))
      .then((snap) => {
        if (snap.exists()) {
          const d = snap.data() as { emailReminders?: boolean; revisionReminders?: boolean };
          if (typeof d.emailReminders === 'boolean') setEmailReminders(d.emailReminders);
          if (typeof d.revisionReminders === 'boolean') setRevisionReminders(d.revisionReminders);
        }
      })
      .catch(() => {
        // Ignore if not initialized yet
      });
  }, [firebaseUser, isPreview]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (isPreview || !firebaseUser) {
      notify('Sign in with Google to save account settings.', 'info');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        displayName: displayName.trim().slice(0, 120) || 'Learner',
        language,
        educationLevel: educationLevel.trim().slice(0, 80),
        institution: institution.trim().slice(0, 160),
        dailyMinutes: Math.max(5, Math.min(720, Number(dailyMinutes) || 60)),
        theme,
      });
      await setDoc(
        doc(db, 'users', firebaseUser.uid, 'private', 'info'),
        {
          uid: firebaseUser.uid,
          email: (email || firebaseUser.email || '').slice(0, 200),
          emailReminders,
          revisionReminders,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      notify('Settings saved.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    if (isPreview || !firebaseUser) {
      notify('Sign in with Google to export your cloud learning data.', 'info');
      return;
    }
    setExporting(true);
    try {
      const json = await exportUserJson(firebaseUser.uid);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'learn-sphere-my-data.json';
      a.click();
      URL.revokeObjectURL(url);
      notify('Your data export has downloaded.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Export failed.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleTicketSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isPreview || !firebaseUser) {
      notify('Sign in with Google to submit a support ticket.', 'info');
      return;
    }
    if (!ticketSubject.trim() || !ticketMessage.trim()) return;
    setSubmittingTicket(true);
    try {
      await submitSupportTicket(firebaseUser.uid, ticketCategory, ticketSubject.trim(), ticketMessage.trim());
      setTicketSubject('');
      setTicketMessage('');
      notify('Support request submitted.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not submit ticket.', 'error');
    } finally {
      setSubmittingTicket(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-[#17172A] dark:text-[#F1F3FA]">
          Settings, Privacy & Help Center
        </h2>
        <p className="text-sm text-[#73758B] dark:text-[#9BA0B8] mt-0.5">
          Manage your profile, language, appearance, private reminder preferences, and data portability.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 sm:p-6 space-y-5"
        >
          <h3 className="font-display font-semibold text-base">Profile & Preferences</h3>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Full Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Account Email</label>
              <input
                type="text"
                disabled
                value={isPreview ? 'preview@local.sandbox' : email || 'Signed in with Google'}
                className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC]/60 dark:bg-[#0B0E17]/60 px-3.5 py-2 text-sm text-[#73758B]"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value === 'hi' ? 'hi' : 'en')}
                className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2 text-sm"
              >
                <option value="en">English</option>
                <option value="hi">Hindi (हिन्दी)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Education Level</label>
              <input
                type="text"
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Daily Goal (min)</label>
              <input
                type="number"
                min={15}
                max={480}
                value={dailyMinutes}
                onChange={(e) => setDailyMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Institution</label>
            <input
              type="text"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="Optional school or university name"
              className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2 text-sm"
            />
          </div>

          <div className="pt-2 border-t border-[#E8E9F1] dark:border-[#262D42] space-y-3">
            <span className="block text-xs font-semibold">Appearance</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-medium ${
                  theme === 'light'
                    ? 'bg-[#F0EDFF] border-[#6257E8] text-[#6257E8]'
                    : 'border-[#E8E9F1] dark:border-[#262D42] text-[#73758B]'
                }`}
              >
                <Sun className="w-4 h-4" />
                Light
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-medium ${
                  theme === 'dark'
                    ? 'bg-[#1F1D3A] border-[#6257E8] text-[#B4A7FF]'
                    : 'border-[#E8E9F1] dark:border-[#262D42] text-[#73758B]'
                }`}
              >
                <Moon className="w-4 h-4" />
                Dark
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E8E9F1] dark:border-[#262D42] space-y-2.5">
            <span className="block text-xs font-semibold">Private Notification Preferences</span>
            <label className="flex items-center gap-2.5 text-xs text-[#55586E] dark:text-[#C5CBE0]">
              <input type="checkbox" checked={emailReminders} onChange={(e) => setEmailReminders(e.target.checked)} />
              Receive study schedule reminder digests
            </label>
            <label className="flex items-center gap-2.5 text-xs text-[#55586E] dark:text-[#C5CBE0]">
              <input type="checkbox" checked={revisionReminders} onChange={(e) => setRevisionReminders(e.target.checked)} />
              Highlight due spaced-repetition flashcards
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] disabled:opacity-60 text-white text-xs font-semibold"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Changes
          </button>
        </form>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 font-display font-semibold text-base">
              <ShieldCheck className="w-4 h-4 text-[#20A66A]" />
              Account Security & Data Export
            </div>
            <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] leading-relaxed">
              Your account is secured through Google Sign-In. Download a complete JSON copy of your notes, materials, mastery history, flashcards, and exam plans anytime.
            </p>
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleExport()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] hover:border-[#6257E8]/50 text-xs font-semibold"
            >
              {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              Export My Data (JSON)
            </button>
          </div>

          <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 font-display font-semibold text-base">
              <HelpCircle className="w-4 h-4 text-[#6257E8] dark:text-[#A792FF]" />
              Contact Support
            </div>
            <form onSubmit={handleTicketSubmit} className="space-y-3">
              <select
                value={ticketCategory}
                onChange={(e) => setTicketCategory(e.target.value)}
                className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs"
              >
                <option>Technical Issue</option>
                <option>Account & Access</option>
                <option>Study Materials</option>
                <option>Feature Feedback</option>
              </select>
              <input
                type="text"
                required
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                placeholder="Subject summary"
                className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs"
              />
              <textarea
                rows={3}
                required
                value={ticketMessage}
                onChange={(e) => setTicketMessage(e.target.value)}
                placeholder="Describe how we can help..."
                className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={submittingTicket}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] disabled:opacity-60 text-white text-xs font-semibold"
              >
                {submittingTicket && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Submit Ticket
              </button>
            </form>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 sm:p-6 space-y-4">
        <h3 className="font-display font-semibold text-base">Frequently Asked Questions</h3>
        <div className="grid md:grid-cols-3 gap-4">
          {FAQS.map((f) => (
            <div key={f.q} className="rounded-xl bg-[#F7F8FC] dark:bg-[#0B0E17] border border-[#E8E9F1] dark:border-[#262D42] p-4 space-y-1.5">
              <p className="text-xs font-semibold text-[#17172A] dark:text-[#F1F3FA]">{f.q}</p>
              <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
