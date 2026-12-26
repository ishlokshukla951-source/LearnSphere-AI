import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BookOpen, Calendar, FileText, Maximize2, MessageSquare, Network, Plus, Target, X } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../../contexts/ThemeContext';
import { AnimatedCounter, MOTION_TOKENS, SpotlightCard } from '../motion/MotionSystem';
import type { WorkspaceSnapshot } from '../../data/firestoreService';
import type { UserProfile } from '../../types';
import type { WorkspaceSection } from './AppShell';

interface Props {
  data: WorkspaceSnapshot;
  profile: UserProfile | null;
  isPreview: boolean;
  onSelectSection: (s: WorkspaceSection) => void;
  onLoadStarterPack?: () => void;
}

export function OverviewView({ data, profile, isPreview, onSelectSection, onLoadStarterPack }: Props) {
  const { theme } = useTheme();
  const [expandedChart, setExpandedChart] = useState(false);

  useEffect(() => {
    if (!expandedChart) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpandedChart(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expandedChart]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const name = profile?.displayName?.split(' ')[0] || (isPreview ? 'Learner' : 'there');
  const todayLabel = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  const avgMastery =
    data.topicMastery.length > 0
      ? Math.round(data.topicMastery.reduce((s, t) => s + t.masteryScore, 0) / data.topicMastery.length)
      : 0;

  const totalMinutes = data.studySessions.reduce((s, ses) => s + (ses.durationMinutes || 0), 0);
  const studyHours = (totalMinutes / 60).toFixed(1);
  const openGaps = data.knowledgeGaps.filter((g) => g.status === 'open').length;

  const subjectSet = new Set<string>();
  (profile?.subjects || []).forEach((s) => subjectSet.add(s));
  data.topicMastery.forEach((m) => subjectSet.add(m.subject));
  data.materials.forEach((m) => m.subject && subjectSet.add(m.subject));
  const activeSubjects = subjectSet.size;

  // Build subject progress strictly from real topicMastery rows
  const subjectMap = new Map<string, { total: number; count: number }>();
  data.topicMastery.forEach((tm) => {
    const cur = subjectMap.get(tm.subject) || { total: 0, count: 0 };
    subjectMap.set(tm.subject, { total: cur.total + tm.masteryScore, count: cur.count + 1 });
  });
  const subjectBars = Array.from(subjectMap.entries()).map(([subject, v]) => ({
    subject,
    pct: Math.round(v.total / v.count),
  }));

  // Build session chart by date
  const sessionByDate = new Map<string, number>();
  data.studySessions.forEach((s) => {
    sessionByDate.set(s.date, (sessionByDate.get(s.date) || 0) + s.durationMinutes);
  });
  const chartData = Array.from(sessionByDate.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-10)
    .map(([date, mins]) => ({ date: date.slice(5), mins }));

  const hasAnyData =
    data.materials.length > 0 ||
    data.assessments.length > 0 ||
    data.topicMastery.length > 0 ||
    data.notes.length > 0 ||
    data.studySessions.length > 0;

  const upcomingTasks = data.examPlans
    .flatMap((p) => p.tasks.filter((t) => !t.completed).map((t) => ({ ...t, planTitle: p.title })))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);

  const primaryGap = data.knowledgeGaps.find((g) => g.status === 'open');

  return (
    <div className="space-y-6">
      {/* Greeting row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#17172A] dark:text-[#F1F3FA]">
            {greeting}, {name}
          </h2>
          <p className="text-sm text-[#73758B] dark:text-[#9BA0B8] mt-0.5">
            {todayLabel} · {hasAnyData ? 'Metrics computed from your recorded study activity.' : 'Start by uploading material or taking a quick diagnostic check.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onSelectSection('materials')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Upload Material
          </button>
          <button
            type="button"
            onClick={() => onSelectSection('tutor')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] text-xs font-semibold hover:border-[#6257E8]/50 transition-colors whitespace-nowrap"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#6257E8] dark:text-[#A792FF]" />
            Ask AI Tutor
          </button>
        </div>
      </div>

      {/* Empty State Onboarding Card for Brand New Users */}
      {!hasAnyData && (
        <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h3 className="font-display text-lg font-bold text-[#17172A] dark:text-[#F1F3FA]">
              Your adaptive workspace is ready
            </h3>
            <p className="text-sm text-[#73758B] dark:text-[#9BA0B8] leading-relaxed">
              We never display fabricated metrics. Upload a PDF or study notes, take a diagnostic quiz, or log a study session to populate your mastery trends and knowledge graph.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onSelectSection('assessments')}
              className="px-4 py-2.5 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] text-white text-xs font-semibold"
            >
              Take Diagnostic Quiz
            </button>
            {onLoadStarterPack && (
              <button
                type="button"
                onClick={onLoadStarterPack}
                className="px-4 py-2.5 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] text-xs font-semibold hover:border-[#6257E8]/50"
              >
                Load Starter Sample Pack
              </button>
            )}
          </div>
        </div>
      )}

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SpotlightCard className="p-5 rounded-xl">
          <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Estimated Mastery</p>
          <p className="font-display font-bold text-2xl tabular-nums text-[#6257E8] dark:text-[#B4A7FF] mt-1">
            {data.topicMastery.length > 0 ? <AnimatedCounter value={avgMastery} suffix="%" /> : '—'}
          </p>
          <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8] mt-1">
            Across {data.topicMastery.length} tracked topics
          </p>
        </SpotlightCard>
        <SpotlightCard className="p-5 rounded-xl">
          <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Active Subjects</p>
          <p className="font-display font-bold text-2xl tabular-nums text-[#17172A] dark:text-[#F1F3FA] mt-1">
            <AnimatedCounter value={activeSubjects} />
          </p>
          <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8] mt-1">
            {data.materials.length} uploaded materials
          </p>
        </SpotlightCard>
        <SpotlightCard className="p-5 rounded-xl">
          <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Logged Study Time</p>
          <p className="font-display font-bold text-2xl tabular-nums text-[#20A66A] mt-1">
            <AnimatedCounter value={Number(studyHours)} decimals={1} suffix=" hrs" />
          </p>
          <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8] mt-1">
            {data.studySessions.length} recorded sessions
          </p>
        </SpotlightCard>
        <SpotlightCard className="p-5 rounded-xl">
          <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Open Knowledge Gaps</p>
          <p className="font-display font-bold text-2xl tabular-nums text-[#E65B68] mt-1">
            <AnimatedCounter value={openGaps} />
          </p>
          <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8] mt-1">
            Multi-evidence verified
          </p>
        </SpotlightCard>
      </div>

      {/* Main Grid + Right Rail */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          {/* Study Activity Chart */}
          <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="font-display font-semibold text-base">Study Activity Over Time</h3>
                <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Recorded study minutes by date</p>
              </div>
              <div className="flex items-center gap-2">
                {chartData.length > 0 && (
                  <button
                    type="button"
                    aria-label="Expand study activity chart"
                    onClick={() => setExpandedChart(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-[11px] font-medium text-[#55586E] dark:text-[#B4B8CC] hover:border-[#6257E8]/50 hover:text-[#6257E8] dark:hover:text-[#B4A7FF] transition-colors"
                  >
                    <Maximize2 className="w-3 h-3" />
                    Expand
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSelectSection('analytics')}
                  className="text-xs font-semibold text-[#6257E8] dark:text-[#A792FF] hover:underline"
                >
                  Full analytics
                </button>
              </div>
            </div>
            {chartData.length === 0 ? (
              <div className="h-52 flex flex-col items-center justify-center rounded-xl bg-[#F7F8FC] dark:bg-[#0B0E17] border border-dashed border-[#E8E9F1] dark:border-[#262D42] text-center p-4">
                <p className="text-sm font-medium text-[#17172A] dark:text-[#F1F3FA]">No study sessions logged yet</p>
                <button
                  type="button"
                  onClick={() => onSelectSection('learning')}
                  className="mt-2 text-xs font-semibold text-[#6257E8] dark:text-[#A792FF] hover:underline"
                >
                  Log your first session
                </button>
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#262D42' : '#E8E9F1'} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: theme === 'dark' ? '#9BA0B8' : '#73758B' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: theme === 'dark' ? '#9BA0B8' : '#73758B' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '10px',
                        border: `1px solid ${theme === 'dark' ? '#262D42' : '#E8E9F1'}`,
                        backgroundColor: theme === 'dark' ? '#131826' : '#FFFFFF',
                        fontSize: '12px',
                      }}
                    />
                    <Line type="monotone" dataKey="mins" name="Minutes" stroke="#6257E8" strokeWidth={2.5} dot={{ r: 3.5, fill: '#6257E8' }} activeDot={{ r: 6, fill: '#9278FF' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Subject Mastery Bars */}
          <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-semibold text-base">Subject Progress</h3>
              <button
                type="button"
                onClick={() => onSelectSection('learning-paths')}
                className="text-xs font-semibold text-[#6257E8] dark:text-[#A792FF] hover:underline"
              >
                Learning paths
              </button>
            </div>
            {subjectBars.length === 0 ? (
              <p className="text-sm text-[#73758B] dark:text-[#9BA0B8]">
                Complete an assessment to begin estimating subject mastery.
              </p>
            ) : (
              <div className="space-y-4">
                {subjectBars.map((sb, idx) => (
                  <div key={sb.subject} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-[#17172A] dark:text-[#F1F3FA]">{sb.subject}</span>
                      <span className="font-mono text-xs tabular-nums text-[#73758B] dark:text-[#9BA0B8]">{sb.pct}% est.</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F0EDFF] dark:bg-[#1F1D3A] overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.max(4, sb.pct)}%` }}
                        transition={{ duration: 0.72, delay: idx * 0.06, ease: MOTION_TOKENS.ease }}
                        className="h-full rounded-full bg-gradient-to-r from-[#6257E8] to-[#9278FF]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recommended Next Step */}
          <div className="bg-[#F0EDFF]/80 dark:bg-[#1F1D3A] border border-[#6257E8]/20 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#6257E8] dark:text-[#B4A7FF]">Recommended for you</p>
              <h3 className="font-display font-bold text-base text-[#17172A] dark:text-[#F1F3FA]">
                {primaryGap
                  ? `Close gap in ${primaryGap.topic}`
                  : data.materials.length > 0
                    ? `Generate a practice quiz from ${data.materials[0].title}`
                    : 'Upload your first lecture PDF or syllabus note'}
              </h3>
              <p className="text-xs text-[#55586E] dark:text-[#C5BDF5]">
                {primaryGap
                  ? primaryGap.reason
                  : 'Connect your real course materials to unlock grounded tutoring, notes, and flashcards.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectSection(primaryGap ? 'knowledge-gaps' : data.materials.length > 0 ? 'assessments' : 'materials')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Continue
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right Rail */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 space-y-3">
            <h3 className="font-display font-semibold text-base">Quick Access</h3>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { id: 'tutor' as const, label: 'AI Tutor', icon: MessageSquare },
                { id: 'notes' as const, label: 'Notes', icon: BookOpen },
                { id: 'knowledge-graph' as const, label: 'Graph', icon: Network },
                { id: 'assessments' as const, label: 'Quizzes', icon: Target },
                { id: 'materials' as const, label: 'Materials', icon: FileText },
                { id: 'planner' as const, label: 'Planner', icon: Calendar },
              ].map((q) => {
                const Icon = q.icon;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => onSelectSection(q.id)}
                    className="flex items-center gap-2 p-3 rounded-xl bg-[#F7F8FC] dark:bg-[#0B0E17] border border-[#E8E9F1] dark:border-[#262D42] hover:border-[#6257E8]/50 text-xs font-medium text-left transition-colors"
                  >
                    <Icon className="w-4 h-4 text-[#6257E8] dark:text-[#A792FF] shrink-0" />
                    <span className="truncate">{q.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold text-base">Upcoming Tasks</h3>
              <button
                type="button"
                onClick={() => onSelectSection('planner')}
                className="text-xs text-[#6257E8] dark:text-[#A792FF] font-medium hover:underline"
              >
                Planner
              </button>
            </div>
            {upcomingTasks.length === 0 ? (
              <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">No upcoming exam tasks scheduled.</p>
            ) : (
              <div className="space-y-2.5">
                {upcomingTasks.map((t) => (
                  <div key={t.id} className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#E8E9F1] dark:border-[#262D42] last:border-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{t.topic}</p>
                      <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8] capitalize">
                        {t.kind} · {t.hours}h · {t.date}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 space-y-3">
            <h3 className="font-display font-semibold text-base">Recent Assessments</h3>
            {data.assessments.length === 0 ? (
              <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">No assessments completed yet.</p>
            ) : (
              <div className="space-y-2.5">
                {data.assessments.slice(0, 4).map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-2 text-xs pb-2.5 border-b border-[#E8E9F1] dark:border-[#262D42] last:border-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{a.title}</p>
                      <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8]">{a.subject} · {a.status}</p>
                    </div>
                    {typeof a.score === 'number' && typeof a.maxScore === 'number' && a.maxScore > 0 && (
                      <span className="font-mono font-semibold tabular-nums text-[#6257E8] dark:text-[#A792FF]">
                        {a.score}/{a.maxScore}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Expanded Study Activity Modal */}
      <AnimatePresence>
        {expandedChart && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111329]/70 backdrop-blur-sm"
            onClick={() => setExpandedChart(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Expanded Study Activity Chart"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.25, ease: MOTION_TOKENS.ease }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display font-bold text-lg text-[#17172A] dark:text-[#F1F3FA]">
                    Study Activity Over Time
                  </h3>
                  <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] mt-0.5">
                    {data.studySessions.length} recorded sessions · {studyHours} total hours logged
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close expanded chart"
                  onClick={() => setExpandedChart(false)}
                  className="p-2 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-[#73758B] hover:text-[#17172A] dark:hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="h-[380px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 12, right: 20, left: -12, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#262D42' : '#E8E9F1'} />
                    <XAxis dataKey="date" tick={{ fontSize: 12, fill: theme === 'dark' ? '#9BA0B8' : '#73758B' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: theme === 'dark' ? '#9BA0B8' : '#73758B' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '10px',
                        border: `1px solid ${theme === 'dark' ? '#262D42' : '#E8E9F1'}`,
                        backgroundColor: theme === 'dark' ? '#131826' : '#FFFFFF',
                        fontSize: '12px',
                      }}
                    />
                    <Line type="monotone" dataKey="mins" name="Minutes" stroke="#6257E8" strokeWidth={3} dot={{ r: 4.5, fill: '#6257E8' }} activeDot={{ r: 7, fill: '#22BED1' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
