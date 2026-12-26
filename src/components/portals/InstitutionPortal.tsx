import { useEffect, useState, type FormEvent } from 'react';
import {
  collection,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  doc,
} from 'firebase/firestore';
import { ArrowLeft, Building2, Loader2, Plus, Save } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { AnimatedCounter, ScrollReveal, SpotlightCard } from '../motion/MotionSystem';
import { db, safeId } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../ToastProvider';

interface Props {
  onNavigate: (path: string) => void;
}

interface InstitutionDoc {
  id: string;
  name: string;
  ownerUid: string;
  city?: string;
  subjects?: string[];
}

export function InstitutionPortal({ onNavigate }: Props) {
  const { firebaseUser, profile, isAdmin } = useAuth();
  const { notify } = useToast();
  const [institution, setInstitution] = useState<InstitutionDoc | null>(null);
  const [classroomCount, setClassroomCount] = useState(0);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [subjectInput, setSubjectInput] = useState('');
  const [subjects, setSubjects] = useState<string[]>(['Mathematics', 'Computer Science', 'Physics']);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const authorized = Boolean(firebaseUser && (profile?.role === 'institution' || isAdmin));

  useEffect(() => {
    if (!authorized || !firebaseUser) {
      setLoading(false);
      return;
    }
    const load = async () => {
      try {
        const instQ = isAdmin
          ? query(collection(db, 'institutions'), limit(10))
          : query(collection(db, 'institutions'), where('ownerUid', '==', firebaseUser.uid), limit(5));
        const clsQ = isAdmin
          ? query(collection(db, 'classrooms'), limit(50))
          : query(collection(db, 'classrooms'), where('teacherUid', '==', firebaseUser.uid), limit(40));

        const [instSnap, clsSnap] = await Promise.all([getDocs(instQ), getDocs(clsQ)]);
        setClassroomCount(clsSnap.size);
        if (!instSnap.empty) {
          const d = instSnap.docs[0];
          const data = { id: d.id, ...(d.data() as object) } as InstitutionDoc;
          setInstitution(data);
          setName(data.name);
          setCity(data.city || '');
          setSubjects(data.subjects || []);
        }
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not load institution data.', 'error');
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [authorized, firebaseUser, isAdmin]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !name.trim()) return;
    setSaving(true);
    try {
      if (institution) {
        await updateDoc(doc(db, 'institutions', institution.id), {
          name: name.trim().slice(0, 180),
          city: city.trim().slice(0, 100),
          subjects: subjects.slice(0, 40),
          updatedAt: serverTimestamp(),
        });
        setInstitution({ ...institution, name: name.trim(), city: city.trim(), subjects });
        notify('Institution record updated.', 'success');
      } else {
        const id = safeId('inst');
        await setDoc(doc(db, 'institutions', id), {
          name: name.trim().slice(0, 180),
          ownerUid: firebaseUser.uid,
          city: city.trim().slice(0, 100),
          subjects: subjects.slice(0, 40),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setInstitution({ id, name: name.trim(), ownerUid: firebaseUser.uid, city: city.trim(), subjects });
        notify('Institution created.', 'success');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save institution.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const addSubject = () => {
    const clean = subjectInput.trim();
    if (!clean || subjects.includes(clean)) return;
    setSubjects((prev) => [...prev, clean].slice(0, 40));
    setSubjectInput('');
  };

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#F7F8FC] dark:bg-[#0B0E17] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-8 text-center space-y-4">
          <Building2 className="w-10 h-10 mx-auto text-[#9278FF]" />
          <h1 className="font-display text-xl font-bold">Institution Portal Restricted</h1>
          <p className="text-sm text-[#73758B] dark:text-[#9BA0B8]">
            Sign in with an Institution or Administrator account to manage organizational catalogs and cohort counts.
          </p>
          <button
            type="button"
            onClick={() => onNavigate(firebaseUser ? '/app' : '/login')}
            className="px-5 py-2.5 rounded-lg bg-[#6257E8] text-white text-xs font-semibold"
          >
            {firebaseUser ? 'Return to Workspace' : 'Sign In'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8FC] dark:bg-[#111329] text-[#17172A] dark:text-[#F1F3FA]">
      <header className="h-16 bg-white/90 dark:bg-[#0D0F23]/90 backdrop-blur-md border-b border-[#E8E9F1] dark:border-[#262D42] px-6 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <BrandLogo size={28} />
          <div>
            <h1 className="font-display font-bold text-sm sm:text-base leading-none">Institution Portal</h1>
            <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8] mt-0.5">Authorized catalog & cohort summary</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/app')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6257E8] dark:text-[#B4A7FF] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Student Workspace
        </button>
      </header>

      <main className="max-w-5xl mx-auto p-6 space-y-6">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-sm text-[#73758B] gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading institution profile...
          </div>
        ) : (
          <>
            <ScrollReveal className="grid sm:grid-cols-3 gap-4">
              <SpotlightCard className="rounded-xl p-5">
                <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Institution</p>
                <p className="font-display font-bold text-lg truncate mt-1">{institution?.name || 'Not configured'}</p>
              </SpotlightCard>
              <SpotlightCard className="rounded-xl p-5">
                <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Catalog Subjects</p>
                <p className="font-display font-bold text-2xl tabular-nums mt-1"><AnimatedCounter value={subjects.length} /></p>
              </SpotlightCard>
              <SpotlightCard className="rounded-xl p-5">
                <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Accessible Classrooms</p>
                <p className="font-display font-bold text-2xl tabular-nums mt-1"><AnimatedCounter value={classroomCount} /></p>
              </SpotlightCard>
            </ScrollReveal>

            <form onSubmit={handleSave} className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-6 space-y-5">
              <h2 className="font-display font-bold text-base">Organization Profile & Subject Catalog</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Institution Name</label>
                  <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Invertis University" className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">City / Campus</label>
                  <input type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Bareilly" className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2 text-sm" />
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="block text-xs font-medium">Authorized Subject Catalog</label>
                <div className="flex gap-2">
                  <input type="text" value={subjectInput} onChange={(e) => setSubjectInput(e.target.value)} placeholder="Add subject (e.g. Thermodynamics)" className="flex-1 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2 text-sm" />
                  <button type="button" onClick={addSubject} className="inline-flex items-center gap-1 px-4 py-2 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-xs font-semibold">
                    <Plus className="w-4 h-4" />
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {subjects.map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setSubjects((prev) => prev.filter((s) => s !== sub))}
                      className="px-3 py-1.5 rounded-lg bg-[#F0EDFF] dark:bg-[#1F1D3A] text-[#6257E8] dark:text-[#B4A7FF] text-xs font-medium hover:bg-[#E65B68]/15 hover:text-[#E65B68] transition-colors"
                      title="Click to remove"
                    >
                      {sub} ×
                    </button>
                  ))}
                </div>
              </div>

              <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] disabled:opacity-60 text-white text-xs font-semibold">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Institution Settings
              </button>
            </form>
          </>
        )}
      </main>
    </div>
  );
}
