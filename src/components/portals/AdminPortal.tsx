import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { Activity, ArrowLeft, CheckCircle2, Flag, Loader2, Shield, Ticket, Users } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { AnimatedCounter, ScrollReveal, SpotlightCard } from '../motion/MotionSystem';
import { db } from '../../lib/firebase';
import { checkServerHealth } from '../../lib/aiClient';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../ToastProvider';

interface Props {
  onNavigate: (path: string) => void;
}

interface ReportDoc {
  id: string;
  reporterUid: string;
  roomId?: string;
  reason: string;
  excerpt?: string;
  status: 'pending' | 'dismissed' | 'resolved';
}

interface TicketDoc {
  id: string;
  ownerUid: string;
  category: string;
  subject: string;
  message: string;
  status: 'open' | 'closed';
}

interface UserSummary {
  id: string;
  displayName: string;
  role: string;
  language: string;
}

export function AdminPortal({ onNavigate }: Props) {
  const { firebaseUser, isAdmin } = useAuth();
  const { notify } = useToast();
  const [health, setHealth] = useState<{ status: string; aiConfigured: boolean } | null>(null);
  const [reports, setReports] = useState<ReportDoc[]>([]);
  const [tickets, setTickets] = useState<TicketDoc[]>([]);
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [classroomCount, setClassroomCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    const load = async () => {
      try {
        const [h, repSnap, tktSnap, usrSnap, clsSnap] = await Promise.all([
          checkServerHealth(),
          getDocs(query(collection(db, 'moderationReports'), limit(40))),
          getDocs(query(collection(db, 'supportTickets'), limit(40))),
          getDocs(query(collection(db, 'users'), limit(50))),
          getDocs(query(collection(db, 'classrooms'), limit(50))),
        ]);
        setHealth(h);
        setReports(repSnap.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as ReportDoc));
        setTickets(tktSnap.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as TicketDoc));
        setUsers(usrSnap.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as UserSummary));
        setClassroomCount(clsSnap.size);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Failed to load admin overview.', 'error');
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [isAdmin]);

  const setReportStatus = async (id: string, status: 'dismissed' | 'resolved') => {
    try {
      await updateDoc(doc(db, 'moderationReports', id), {
        status,
        updatedAt: serverTimestamp(),
      });
      setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
      notify(`Report marked ${status}.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update report.', 'error');
    }
  };

  const closeTicket = async (id: string) => {
    try {
      await updateDoc(doc(db, 'supportTickets', id), { status: 'closed' });
      setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, status: 'closed' } : t)));
      notify('Support ticket closed.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update ticket.', 'error');
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F7F8FC] dark:bg-[#0B0E17] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-8 text-center space-y-4">
          <Shield className="w-10 h-10 mx-auto text-[#E65B68]" />
          <h1 className="font-display text-xl font-bold">Administrator Access Required</h1>
          <p className="text-sm text-[#73758B] dark:text-[#9BA0B8]">
            This console is strictly protected by verified administrator authorization rules.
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
            <h1 className="font-display font-bold text-sm sm:text-base leading-none">Admin Console</h1>
            <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8] mt-0.5">Moderation, support & platform health</p>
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
        {loading ? (
          <div className="flex items-center justify-center py-16 text-sm text-[#73758B] gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading admin telemetry...
          </div>
        ) : (
          <>
            <ScrollReveal className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <SpotlightCard className="rounded-xl p-5">
                <div className="flex items-center gap-2 text-xs text-[#73758B] dark:text-[#9BA0B8]">
                  <Activity className="w-4 h-4 text-[#20A66A]" />
                  AI Service
                </div>
                <p className="font-display font-bold text-lg mt-1">
                  {health?.aiConfigured ? 'Configured' : 'Missing Key'}
                </p>
                <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8]">Server status: {health?.status || 'unknown'}</p>
              </SpotlightCard>
              <SpotlightCard className="rounded-xl p-5">
                <div className="flex items-center gap-2 text-xs text-[#73758B] dark:text-[#9BA0B8]">
                  <Users className="w-4 h-4 text-[#6257E8]" />
                  Registered Profiles
                </div>
                <p className="font-display font-bold text-2xl tabular-nums mt-1"><AnimatedCounter value={users.length} /></p>
                <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8]">{classroomCount} classrooms</p>
              </SpotlightCard>
              <SpotlightCard className="rounded-xl p-5">
                <div className="flex items-center gap-2 text-xs text-[#73758B] dark:text-[#9BA0B8]">
                  <Flag className="w-4 h-4 text-[#E65B68]" />
                  Pending Reports
                </div>
                <p className="font-display font-bold text-2xl tabular-nums mt-1">
                  <AnimatedCounter value={reports.filter((r) => r.status === 'pending').length} />
                </p>
                <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8]">{reports.length} total</p>
              </SpotlightCard>
              <SpotlightCard className="rounded-xl p-5">
                <div className="flex items-center gap-2 text-xs text-[#73758B] dark:text-[#9BA0B8]">
                  <Ticket className="w-4 h-4 text-[#F3A642]" />
                  Open Tickets
                </div>
                <p className="font-display font-bold text-2xl tabular-nums mt-1">
                  <AnimatedCounter value={tickets.filter((t) => t.status === 'open').length} />
                </p>
                <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8]">{tickets.length} total</p>
              </SpotlightCard>
            </ScrollReveal>

            <div className="grid lg:grid-cols-2 gap-6">
              <section className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 space-y-3">
                <h2 className="font-display font-semibold text-base">Content Moderation Queue</h2>
                {reports.length === 0 ? (
                  <p className="text-xs text-[#73758B]">No moderation reports submitted.</p>
                ) : (
                  <div className="space-y-3">
                    {reports.map((r) => (
                      <div key={r.id} className="rounded-xl bg-[#F7F8FC] dark:bg-[#0B0E17] border border-[#E8E9F1] dark:border-[#262D42] p-3.5 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold">{r.reason}</span>
                          <span className="capitalize text-[11px] font-medium text-[#6257E8] dark:text-[#B4A7FF]">{r.status}</span>
                        </div>
                        {r.excerpt && <p className="text-xs text-[#55586E] dark:text-[#C5CBE0] italic">“{r.excerpt}”</p>}
                        {r.status === 'pending' && (
                          <div className="flex gap-2">
                            <button type="button" onClick={() => void setReportStatus(r.id, 'resolved')} className="px-3 py-1 rounded-md bg-[#20A66A] text-white text-[11px] font-semibold">Resolve</button>
                            <button type="button" onClick={() => void setReportStatus(r.id, 'dismissed')} className="px-3 py-1 rounded-md border border-[#E8E9F1] dark:border-[#262D42] text-[11px] font-medium">Dismiss</button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 space-y-3">
                <h2 className="font-display font-semibold text-base">Support Tickets</h2>
                {tickets.length === 0 ? (
                  <p className="text-xs text-[#73758B]">No support requests received.</p>
                ) : (
                  <div className="space-y-3">
                    {tickets.map((t) => (
                      <div key={t.id} className="rounded-xl bg-[#F7F8FC] dark:bg-[#0B0E17] border border-[#E8E9F1] dark:border-[#262D42] p-3.5 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold">{t.subject}</span>
                          <span className="capitalize text-[11px] font-medium text-[#6257E8] dark:text-[#B4A7FF]">{t.status}</span>
                        </div>
                        <p className="text-xs text-[#55586E] dark:text-[#C5CBE0]">{t.message}</p>
                        <div className="flex items-center justify-between text-[11px] text-[#73758B]">
                          <span>{t.category}</span>
                          {t.status === 'open' && (
                            <button type="button" onClick={() => void closeTicket(t.id)} className="inline-flex items-center gap-1 text-[#20A66A] font-semibold hover:underline">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Mark Closed
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <section className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 space-y-3">
              <h2 className="font-display font-semibold text-base">User Directory Summary</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-[#E8E9F1] dark:border-[#262D42] text-[#73758B]">
                      <th className="py-2 pr-4 font-medium">Name</th>
                      <th className="py-2 pr-4 font-medium">Role</th>
                      <th className="py-2 font-medium">Language</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8E9F1] dark:divide-[#262D42]">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="py-2.5 pr-4 font-medium">{u.displayName}</td>
                        <td className="py-2.5 pr-4 capitalize">{u.role}</td>
                        <td className="py-2.5 uppercase font-mono">{u.language}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
