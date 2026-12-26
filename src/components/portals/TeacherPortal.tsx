import { useEffect, useState, type FormEvent } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { ArrowLeft, Copy, GraduationCap, Loader2, Plus, Trash2, Users } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { AnimatedCounter, ScrollReveal, SpotlightCard } from '../motion/MotionSystem';
import { db, safeId } from '../../lib/firebase';
import { createClassroom, listTeacherClassrooms } from '../../data/firestoreService';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../ToastProvider';
import type { Classroom } from '../../types';

interface Props {
  onNavigate: (path: string) => void;
}

interface ClassroomMember {
  id: string;
  uid: string;
  displayName: string;
  avgScore?: number;
  gapsCount?: number;
}

interface Assignment {
  id: string;
  title: string;
  subject: string;
  topic?: string;
  description?: string;
  dueDate: string;
}

export function TeacherPortal({ onNavigate }: Props) {
  const { firebaseUser, profile, isAdmin } = useAuth();
  const { notify } = useToast();
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [selected, setSelected] = useState<Classroom | null>(null);
  const [members, setMembers] = useState<ClassroomMember[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const [clsName, setClsName] = useState('');
  const [clsSubject, setClsSubject] = useState('Mathematics');
  const [clsDesc, setClsDesc] = useState('');

  const [asgTitle, setAsgTitle] = useState('');
  const [asgTopic, setAsgTopic] = useState('');
  const [asgDue, setAsgDue] = useState(() => {
    const dt = new Date();
    dt.setDate(dt.getDate() + 7);
    return dt.toISOString().slice(0, 10);
  });
  const [asgDesc, setAsgDesc] = useState('');

  const authorized = Boolean(firebaseUser && (profile?.role === 'teacher' || isAdmin));

  useEffect(() => {
    if (!authorized || !firebaseUser) {
      setLoading(false);
      return;
    }
    setLoading(true);
    listTeacherClassrooms(firebaseUser.uid, isAdmin)
      .then((list) => {
        setClassrooms(list);
        if (list.length > 0 && !selected) setSelected(list[0]);
      })
      .catch((err) => notify(err instanceof Error ? err.message : 'Failed to load classrooms.', 'error'))
      .finally(() => setLoading(false));
  }, [authorized, firebaseUser, isAdmin]);

  useEffect(() => {
    if (!selected || !authorized) return;
    const loadDetails = async () => {
      try {
        const [memSnap, asgSnap] = await Promise.all([
          getDocs(query(collection(db, 'classrooms', selected.id, 'members'), limit(100))),
          getDocs(query(collection(db, 'classrooms', selected.id, 'assignments'), limit(50))),
        ]);
        setMembers(memSnap.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as ClassroomMember));
        setAssignments(asgSnap.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as Assignment));
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not load classroom details.', 'error');
      }
    };
    void loadDetails();
  }, [selected?.id, authorized]);

  const handleCreateClassroom = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !clsName.trim()) return;
    try {
      const { id, inviteCode } = await createClassroom({
        teacherUid: firebaseUser.uid,
        teacherName: profile?.displayName || 'Teacher',
        name: clsName.trim(),
        subject: clsSubject.trim() || 'General',
        description: clsDesc.trim(),
      });
      const created: Classroom = {
        id,
        name: clsName.trim(),
        subject: clsSubject.trim() || 'General',
        description: clsDesc.trim(),
        teacherUid: firebaseUser.uid,
        teacherName: profile?.displayName || 'Teacher',
        inviteCode,
      };
      setClassrooms((prev) => [created, ...prev]);
      setSelected(created);
      setClsName('');
      setClsDesc('');
      setShowCreate(false);
      notify(`Classroom created · Invite code ${inviteCode}`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not create classroom.', 'error');
    }
  };

  const handleCreateAssignment = async (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !selected || !asgTitle.trim()) return;
    const id = safeId('asg');
    try {
      await setDoc(doc(db, 'classrooms', selected.id, 'assignments', id), {
        title: asgTitle.trim().slice(0, 200),
        subject: selected.subject.slice(0, 100),
        topic: asgTopic.trim().slice(0, 160),
        description: asgDesc.trim().slice(0, 4000),
        dueDate: asgDue,
        teacherUid: firebaseUser.uid,
        createdAt: serverTimestamp(),
      });
      setAssignments((prev) => [
        { id, title: asgTitle.trim(), subject: selected.subject, topic: asgTopic.trim(), description: asgDesc.trim(), dueDate: asgDue },
        ...prev,
      ]);
      setAsgTitle('');
      setAsgTopic('');
      setAsgDesc('');
      notify('Assignment posted to classroom.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not create assignment.', 'error');
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    if (!selected) return;
    try {
      await deleteDoc(doc(db, 'classrooms', selected.id, 'assignments', id));
      setAssignments((prev) => prev.filter((a) => a.id !== id));
      notify('Assignment deleted.', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete assignment.', 'error');
    }
  };

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#F7F8FC] dark:bg-[#0B0E17] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-8 text-center space-y-4">
          <GraduationCap className="w-10 h-10 mx-auto text-[#6257E8]" />
          <h1 className="font-display text-xl font-bold">Teacher Portal Restricted</h1>
          <p className="text-sm text-[#73758B] dark:text-[#9BA0B8]">
            Sign in with a Teacher or Administrator account to manage classrooms and assignments.
          </p>
          <button
            type="button"
            onClick={() => onNavigate(firebaseUser ? '/app' : '/login')}
            className="px-5 py-2.5 rounded-lg bg-[#6257E8] text-white text-xs font-semibold"
          >
            {firebaseUser ? 'Return to Student Workspace' : 'Sign In'}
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
            <h1 className="font-display font-bold text-sm sm:text-base leading-none">Teacher Portal</h1>
            <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8] mt-0.5">Classrooms, cohorts & assignments</p>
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

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        <ScrollReveal className="flex flex-wrap items-center justify-between gap-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 flex-1 max-w-xl">
            <SpotlightCard className="rounded-xl p-4">
              <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Classrooms</p>
              <p className="font-display text-2xl font-bold tabular-nums mt-0.5"><AnimatedCounter value={classrooms.length} /></p>
            </SpotlightCard>
            <SpotlightCard className="rounded-xl p-4">
              <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Active Students</p>
              <p className="font-display text-2xl font-bold tabular-nums mt-0.5"><AnimatedCounter value={members.length} /></p>
            </SpotlightCard>
            <SpotlightCard className="rounded-xl p-4">
              <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Assignments</p>
              <p className="font-display text-2xl font-bold tabular-nums mt-0.5"><AnimatedCounter value={assignments.length} /></p>
            </SpotlightCard>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate((s) => !s)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            New Classroom
          </button>
        </ScrollReveal>

        {showCreate && (
          <form onSubmit={handleCreateClassroom} className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={clsName}
                onChange={(e) => setClsName(e.target.value)}
                placeholder="Classroom name (e.g. CS201 Data Structures)"
                className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={clsSubject}
                onChange={(e) => setClsSubject(e.target.value)}
                placeholder="Subject"
                className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2 text-sm"
              />
            </div>
            <textarea
              rows={2}
              value={clsDesc}
              onChange={(e) => setClsDesc(e.target.value)}
              placeholder="Syllabus overview and cohort schedule..."
              className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-xs font-medium">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#6257E8] text-white text-xs font-semibold">Create Classroom</button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-12 text-sm text-[#73758B] gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading classrooms...
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6">
            <aside className="lg:col-span-4 space-y-3">
              {classrooms.length === 0 ? (
                <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-6 text-center text-xs text-[#73758B]">
                  No classrooms yet. Create one to invite students.
                </div>
              ) : (
                classrooms.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelected(c)}
                    className={`w-full text-left p-4 rounded-2xl border transition-colors ${
                      selected?.id === c.id
                        ? 'bg-[#F0EDFF] dark:bg-[#1F1D3A] border-[#6257E8]/40'
                        : 'bg-white dark:bg-[#131826] border-[#E8E9F1] dark:border-[#262D42]'
                    }`}
                  >
                    <p className="text-[11px] font-medium text-[#6257E8] dark:text-[#B4A7FF]">{c.subject}</p>
                    <p className="font-display font-semibold text-sm mt-0.5">{c.name}</p>
                    <p className="font-mono text-[11px] text-[#73758B] mt-1">Invite: {c.inviteCode}</p>
                  </button>
                ))
              )}
            </aside>

            <section className="lg:col-span-8 space-y-6">
              {!selected ? (
                <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-10 text-center text-sm text-[#73758B]">
                  Select or create a classroom to manage assignments and view cohort summaries.
                </div>
              ) : (
                <>
                  <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold">{selected.name}</h2>
                      <p className="text-xs text-[#73758B]">{selected.description || selected.subject}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(selected.inviteCode).catch(() => {});
                        notify(`Copied invite code ${selected.inviteCode}`, 'success');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] font-mono text-xs font-semibold"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {selected.inviteCode}
                    </button>
                  </div>

                  <form onSubmit={handleCreateAssignment} className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 space-y-3">
                    <h3 className="font-display font-semibold text-sm">Post Assignment</h3>
                    <div className="grid sm:grid-cols-3 gap-3">
                      <input type="text" required value={asgTitle} onChange={(e) => setAsgTitle(e.target.value)} placeholder="Assignment title" className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs" />
                      <input type="text" value={asgTopic} onChange={(e) => setAsgTopic(e.target.value)} placeholder="Topic" className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs" />
                      <input type="date" required value={asgDue} onChange={(e) => setAsgDue(e.target.value)} className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs" />
                    </div>
                    <textarea rows={2} value={asgDesc} onChange={(e) => setAsgDesc(e.target.value)} placeholder="Instructions & expected deliverables..." className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs" />
                    <button type="submit" className="px-4 py-2 rounded-lg bg-[#6257E8] text-white text-xs font-semibold">Publish Assignment</button>
                  </form>

                  <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 space-y-3">
                    <h3 className="font-display font-semibold text-sm">Posted Assignments ({assignments.length})</h3>
                    {assignments.length === 0 ? (
                      <p className="text-xs text-[#73758B]">No assignments posted yet.</p>
                    ) : (
                      <div className="divide-y divide-[#E8E9F1] dark:divide-[#262D42]">
                        {assignments.map((a) => (
                          <div key={a.id} className="py-3 flex items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold">{a.title}</p>
                              <p className="text-xs text-[#73758B]">{a.topic ? `${a.topic} · ` : ''}Due {a.dueDate}</p>
                              {a.description && <p className="text-xs text-[#55586E] dark:text-[#C5CBE0] mt-1">{a.description}</p>}
                            </div>
                            <button type="button" onClick={() => void handleDeleteAssignment(a.id)} className="text-[#73758B] hover:text-[#E65B68] p-1">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 space-y-3">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#6257E8]" />
                      <h3 className="font-display font-semibold text-sm">Enrolled Students ({members.length})</h3>
                    </div>
                    {members.length === 0 ? (
                      <p className="text-xs text-[#73758B]">Share invite code {selected.inviteCode} so students can join.</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead>
                            <tr className="border-b border-[#E8E9F1] dark:border-[#262D42] text-[#73758B]">
                              <th className="py-2 pr-4 font-medium">Student</th>
                              <th className="py-2 pr-4 font-medium">Avg Score</th>
                              <th className="py-2 font-medium">Open Gaps</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E8E9F1] dark:divide-[#262D42]">
                            {members.map((m) => (
                              <tr key={m.id}>
                                <td className="py-2.5 pr-4 font-medium">{m.displayName}</td>
                                <td className="py-2.5 pr-4 font-mono tabular-nums">{typeof m.avgScore === 'number' ? `${m.avgScore}%` : '—'}</td>
                                <td className="py-2.5 font-mono tabular-nums">{typeof m.gapsCount === 'number' ? m.gapsCount : '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
