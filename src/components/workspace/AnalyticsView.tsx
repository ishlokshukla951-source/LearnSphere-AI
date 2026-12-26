import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Maximize2, X } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../../contexts/ThemeContext';
import { AnimatedCounter, MOTION_TOKENS, SpotlightCard } from '../motion/MotionSystem';
import type { WorkspaceSnapshot } from '../../data/firestoreService';

interface Props {
  data: WorkspaceSnapshot;
}

const COLORS = ['#6257E8', '#22BED1', '#9278FF', '#20A66A', '#F3A642', '#E65B68'];

export function AnalyticsView({ data }: Props) {
  const { theme } = useTheme();
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [daysWindow, setDaysWindow] = useState<30 | 90>(30);
  const [expandedChart, setExpandedChart] = useState<'trend' | 'subject' | null>(null);

  useEffect(() => {
    if (!expandedChart) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpandedChart(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expandedChart]);

  const subjects = useMemo(() => {
    const s = new Set<string>();
    data.topicMastery.forEach((m) => s.add(m.subject));
    data.assessments.forEach((a) => s.add(a.subject));
    data.studySessions.forEach((ses) => s.add(ses.subject));
    return ['All', ...Array.from(s)];
  }, [data]);

  const cutoffIso = useMemo(() => {
    const dt = new Date();
    dt.setDate(dt.getDate() - daysWindow);
    return dt.toISOString().slice(0, 10);
  }, [daysWindow]);

  const filteredMastery = data.topicMastery.filter(
    (m) => subjectFilter === 'All' || m.subject === subjectFilter,
  );
  const filteredSessions = data.studySessions.filter(
    (s) => (subjectFilter === 'All' || s.subject === subjectFilter) && s.date >= cutoffIso,
  );
  const filteredAssessments = data.assessments.filter(
    (a) =>
      a.status === 'evaluated' &&
      typeof a.maxScore === 'number' &&
      a.maxScore > 0 &&
      (subjectFilter === 'All' || a.subject === subjectFilter),
  );

  // Line chart: actual assessment percentage scores
  const assessmentTrend = filteredAssessments.map((a, idx) => ({
    label: a.title.length > 16 ? `${a.title.slice(0, 14)}…` : a.title,
    scorePct: Math.round(((a.score || 0) / (a.maxScore || 1)) * 100),
    idx: idx + 1,
  }));

  // Bar chart: estimated mastery by subject
  const subjectBar = useMemo(() => {
    const map = new Map<string, { sum: number; count: number }>();
    filteredMastery.forEach((m) => {
      const cur = map.get(m.subject) || { sum: 0, count: 0 };
      map.set(m.subject, { sum: cur.sum + m.masteryScore, count: cur.count + 1 });
    });
    return Array.from(map.entries()).map(([subject, v]) => ({
      subject,
      mastery: Math.round(v.sum / v.count),
    }));
  }, [filteredMastery]);

  // Pie chart: activity distribution by type
  const activityPie = useMemo(() => {
    const map = new Map<string, number>();
    filteredSessions.forEach((s) => {
      map.set(s.activityType, (map.get(s.activityType) || 0) + s.durationMinutes);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [filteredSessions]);

  // 12-week heatmap (84 days)
  const heatmapDays = useMemo(() => {
    const minsByDate = new Map<string, number>();
    data.studySessions.forEach((s) => {
      minsByDate.set(s.date, (minsByDate.get(s.date) || 0) + s.durationMinutes);
    });
    const list: Array<{ date: string; mins: number }> = [];
    for (let i = 83; i >= 0; i -= 1) {
      const dt = new Date();
      dt.setDate(dt.getDate() - i);
      const iso = dt.toISOString().slice(0, 10);
      list.push({ date: iso, mins: minsByDate.get(iso) || 0 });
    }
    return list;
  }, [data.studySessions]);

  const totalMins = filteredSessions.reduce((s, x) => s + x.durationMinutes, 0);
  const avgAssessment =
    assessmentTrend.length > 0
      ? Math.round(assessmentTrend.reduce((s, x) => s + x.scorePct, 0) / assessmentTrend.length)
      : null;
  const avgMastery =
    filteredMastery.length > 0
      ? Math.round(filteredMastery.reduce((s, x) => s + x.masteryScore, 0) / filteredMastery.length)
      : null;

  const exportCsv = () => {
    const rows = [
      ['Type', 'Subject', 'TopicOrTitle', 'Value', 'Unit'].join(','),
      ...filteredAssessments.map((a) =>
        ['Actual Assessment', `"${a.subject}"`, `"${a.title}"`, Math.round(((a.score || 0) / (a.maxScore || 1)) * 100), '%'].join(','),
      ),
      ...filteredMastery.map((m) =>
        ['Estimated Mastery', `"${m.subject}"`, `"${m.topic}"`, m.masteryScore, '%'].join(','),
      ),
    ].join('\n');
    const blob = new Blob([rows], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `learn-sphere-analytics-${subjectFilter.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const gridColor = theme === 'dark' ? '#262D42' : '#E8E9F1';
  const tickColor = theme === 'dark' ? '#9BA0B8' : '#73758B';
  const tooltipStyle = {
    borderRadius: '10px',
    border: `1px solid ${gridColor}`,
    backgroundColor: theme === 'dark' ? '#131826' : '#FFFFFF',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#17172A] dark:text-[#F1F3FA]">
            Learning Intelligence & Analytics
          </h2>
          <p className="text-sm text-[#73758B] dark:text-[#9BA0B8] mt-0.5">
            Actual recorded assessment scores are separated from estimated topic mastery models.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-white dark:bg-[#131826] px-3 py-2 text-xs font-medium"
          >
            {subjects.map((sub) => (
              <option key={sub} value={sub}>{sub}</option>
            ))}
          </select>
          <select
            aria-label="Time period"
            value={daysWindow}
            onChange={(e) => setDaysWindow(Number(e.target.value) === 90 ? 90 : 30)}
            className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-white dark:bg-[#131826] px-3 py-2 text-xs font-medium"
          >
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-white dark:bg-[#131826] hover:border-[#6257E8]/50 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Explicit Metric Distinction Legend */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SpotlightCard className="rounded-xl p-5">
          <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Actual Avg Score</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#22BED1] mt-1">
            {avgAssessment !== null ? <AnimatedCounter value={avgAssessment} suffix="%" /> : '—'}
          </p>
          <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8] mt-1">Measured from graded checks</p>
        </SpotlightCard>
        <SpotlightCard className="rounded-xl p-5">
          <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Estimated Mastery</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#6257E8] dark:text-[#B4A7FF] mt-1">
            {avgMastery !== null ? <AnimatedCounter value={avgMastery} suffix="%" /> : '—'}
          </p>
          <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8] mt-1">Adaptive evolving estimate</p>
        </SpotlightCard>
        <SpotlightCard className="rounded-xl p-5">
          <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Study Time ({daysWindow}d)</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#20A66A] mt-1">
            <AnimatedCounter value={Number((totalMins / 60).toFixed(1))} decimals={1} suffix=" hrs" />
          </p>
          <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8] mt-1">{filteredSessions.length} logged sessions</p>
        </SpotlightCard>
        <SpotlightCard className="rounded-xl p-5">
          <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Open Gaps</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#E65B68] mt-1">
            <AnimatedCounter value={data.knowledgeGaps.filter((g) => g.status === 'open').length} />
          </p>
          <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8] mt-1">
            {data.knowledgeGaps.filter((g) => g.status === 'resolved').length} resolved
          </p>
        </SpotlightCard>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="font-display font-semibold text-base">Assessment Performance Trend</h3>
              <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Actual graded scores (%)</p>
            </div>
            {assessmentTrend.length > 0 && (
              <button
                type="button"
                aria-label="Expand assessment performance chart"
                onClick={() => setExpandedChart('trend')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-[11px] font-medium text-[#55586E] dark:text-[#B4B8CC] hover:border-[#6257E8]/50 hover:text-[#6257E8] dark:hover:text-[#B4A7FF] transition-colors shrink-0"
              >
                <Maximize2 className="w-3 h-3" />
                Expand
              </button>
            )}
          </div>
          {assessmentTrend.length === 0 ? (
            <div className="h-56 flex items-center justify-center rounded-xl bg-[#F7F8FC] dark:bg-[#0B0E17] text-xs text-[#73758B]">
              Complete an assessment to view performance trends.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={assessmentTrend} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: tickColor }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="scorePct" name="Actual Score %" stroke="#22BED1" strokeWidth={2.5} dot={{ r: 4, fill: '#22BED1' }} activeDot={{ r: 6, fill: '#6257E8' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="font-display font-semibold text-base">Subject Mastery Comparison</h3>
              <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Estimated mastery (%) from multi-check evidence</p>
            </div>
            {subjectBar.length > 0 && (
              <button
                type="button"
                aria-label="Expand subject mastery comparison chart"
                onClick={() => setExpandedChart('subject')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-[11px] font-medium text-[#55586E] dark:text-[#B4B8CC] hover:border-[#6257E8]/50 hover:text-[#6257E8] dark:hover:text-[#B4A7FF] transition-colors shrink-0"
              >
                <Maximize2 className="w-3 h-3" />
                Expand
              </button>
            )}
          </div>
          {subjectBar.length === 0 ? (
            <div className="h-56 flex items-center justify-center rounded-xl bg-[#F7F8FC] dark:bg-[#0B0E17] text-xs text-[#73758B]">
              No topic mastery estimates recorded yet.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectBar} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="subject" tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: tickColor }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="mastery" name="Estimated Mastery %" fill="#6257E8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 sm:p-6">
          <h3 className="font-display font-semibold text-base">Activity Distribution</h3>
          <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] mb-4">Minutes logged by study mode</p>
          {activityPie.length === 0 ? (
            <div className="h-52 flex items-center justify-center rounded-xl bg-[#F7F8FC] dark:bg-[#0B0E17] text-xs text-[#73758B]">
              Log study sessions to visualize activity mix.
            </div>
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={activityPie} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={3}>
                    {activityPie.map((entry, idx) => (
                      <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="flex flex-wrap gap-3 mt-2">
            {activityPie.map((entry, idx) => (
              <div key={entry.name} className="flex items-center gap-1.5 text-xs text-[#55586E] dark:text-[#9BA0B8]">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                <span>{entry.name}</span>
                <span className="font-mono tabular-nums text-[11px]">{entry.value}m</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold text-base">12-Week Study Consistency</h3>
              <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Daily logged minutes across the last 84 days</p>
            </div>
            <div className="flex items-center gap-1 text-[10px] text-[#73758B]">
              <span>Less</span>
              <span className="w-3 h-3 rounded-sm bg-[#E8E9F1] dark:bg-[#1F2538]" />
              <span className="w-3 h-3 rounded-sm bg-[#6257E8]/35" />
              <span className="w-3 h-3 rounded-sm bg-[#6257E8]/70" />
              <span className="w-3 h-3 rounded-sm bg-[#6257E8]" />
              <span>More</span>
            </div>
          </div>
          <div className="grid grid-flow-col grid-rows-7 gap-1.5 overflow-x-auto pb-1">
            {heatmapDays.map((day) => {
              const cls =
                day.mins === 0
                  ? 'bg-[#E8E9F1]/70 dark:bg-[#1F2538]'
                  : day.mins < 30
                    ? 'bg-[#6257E8]/30'
                    : day.mins < 60
                      ? 'bg-[#6257E8]/65'
                      : 'bg-[#6257E8]';
              return (
                <div
                  key={day.date}
                  title={`${day.date}: ${day.mins} min`}
                  className={`h-6 w-full min-w-[20px] rounded-md ${cls} transition-transform hover:scale-105`}
                />
              );
            })}
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#73758B] dark:text-[#9BA0B8] mt-2">
            <span>12 weeks ago</span>
            <span>Today</span>
          </div>
        </div>
      </div>

      {/* Expandable Chart Modal */}
      <AnimatePresence>
        {expandedChart && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111329]/70 backdrop-blur-sm"
            onClick={() => setExpandedChart(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={expandedChart === 'trend' ? 'Expanded Assessment Performance Trend' : 'Expanded Subject Mastery Comparison'}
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
                    {expandedChart === 'trend' ? 'Assessment Performance Trend' : 'Subject Mastery Comparison'}
                  </h3>
                  <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] mt-0.5">
                    {expandedChart === 'trend'
                      ? 'Actual graded scores (%) across evaluated assessments'
                      : 'Adaptive estimated mastery (%) derived from multi-check evidence'}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close expanded chart"
                  onClick={() => setExpandedChart(null)}
                  className="p-2 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-[#73758B] hover:text-[#17172A] dark:hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="h-[380px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {expandedChart === 'trend' ? (
                    <LineChart data={assessmentTrend} margin={{ top: 12, right: 20, left: -12, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: tickColor }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: tickColor }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Line type="monotone" dataKey="scorePct" name="Actual Score %" stroke="#22BED1" strokeWidth={3} dot={{ r: 5, fill: '#22BED1' }} activeDot={{ r: 7, fill: '#6257E8' }} />
                    </LineChart>
                  ) : (
                    <BarChart data={subjectBar} margin={{ top: 12, right: 20, left: -12, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                      <XAxis dataKey="subject" tick={{ fontSize: 12, fill: tickColor }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: tickColor }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar dataKey="mastery" name="Estimated Mastery %" fill="#6257E8" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
