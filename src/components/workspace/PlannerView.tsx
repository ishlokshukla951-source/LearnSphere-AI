import { useState, type FormEvent } from 'react';
import { CalendarDays, CheckSquare, List, Plus, Square, Trash2 } from 'lucide-react';
import { generateExamScheduleTasks } from '../../lib/adaptiveEngine';
import { safeId } from '../../lib/firebase';
import type { ExamPlan } from '../../types';
import { useToast } from '../ToastProvider';

interface Props {
  plans: ExamPlan[];
  onSavePlan: (plan: ExamPlan, isCreate: boolean) => Promise<void>;
  onDeletePlan: (id: string) => Promise<void>;
}

export function PlannerView({ plans, onSavePlan, onDeletePlan }: Props) {
  const { notify } = useToast();
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Mathematics');
  const [examDate, setExamDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  });
  const [dailyHours, setDailyHours] = useState(2);
  const [syllabusInput, setSyllabusInput] = useState('Limits, Derivatives, Integration by Parts, Definite Integrals');

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    const topics = syllabusInput.split(',').map((t) => t.trim()).filter(Boolean);
    if (!title.trim() || topics.length === 0) {
      notify('Enter an exam title and at least one syllabus topic.', 'error');
      return;
    }
    const tasks = generateExamScheduleTasks({ topics, examDate, dailyHours });
    const plan: ExamPlan = {
      id: safeId('plan'),
      ownerUid: '',
      title: title.trim().slice(0, 160),
      subject: subject.trim().slice(0, 100),
      examDate,
      dailyHours,
      syllabusTopics: topics.slice(0, 40),
      tasks,
      progress: 0,
    };
    await onSavePlan(plan, true);
    setTitle('');
    notify(`Created schedule with ${tasks.length} study sessions.`, 'success');
  };

  const toggleTask = async (plan: ExamPlan, taskId: string) => {
    const tasks = plan.tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t));
    const done = tasks.filter((t) => t.completed).length;
    const progress = tasks.length > 0 ? Math.round((done / tasks.length) * 100) : 0;
    await onSavePlan({ ...plan, tasks, progress }, false);
  };

  const rescheduleTask = async (plan: ExamPlan, taskId: string, newDate: string) => {
    const tasks = plan.tasks.map((t) => (t.id === taskId ? { ...t, date: newDate } : t)).sort((a, b) => a.date.localeCompare(b.date));
    await onSavePlan({ ...plan, tasks }, false);
  };

  const allTasks = plans.flatMap((p) => p.tasks.map((t) => ({ ...t, plan: p })));
  const groupedByDate = Array.from(
    allTasks.reduce((map, t) => {
      const list = map.get(t.date) || [];
      list.push(t);
      map.set(t.date, list);
      return map;
    }, new Map<string, typeof allTasks>()),
  ).sort((a, b) => a[0].localeCompare(b[0]));

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      <form onSubmit={handleCreate} className="lg:col-span-4 bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-6 space-y-4 self-start">
        <h2 className="font-display font-bold text-lg">Create Exam Plan</h2>
        <div>
          <label htmlFor="ep-title" className="block text-xs font-medium mb-1">Exam title</label>
          <input id="ep-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Semester Finals" required className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="ep-sub" className="block text-xs font-medium mb-1">Subject</label>
            <input id="ep-sub" value={subject} onChange={(e) => setSubject(e.target.value)} required className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs" />
          </div>
          <div>
            <label htmlFor="ep-hrs" className="block text-xs font-medium mb-1">Daily hours</label>
            <input id="ep-hrs" type="number" step="0.5" min="0.5" max="12" value={dailyHours} onChange={(e) => setDailyHours(Number(e.target.value))} className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs tabular-nums" />
          </div>
        </div>
        <div>
          <label htmlFor="ep-date" className="block text-xs font-medium mb-1">Exam date</label>
          <input id="ep-date" type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} required className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs" />
        </div>
        <div>
          <label htmlFor="ep-topics" className="block text-xs font-medium mb-1">Syllabus topics (comma-separated)</label>
          <textarea id="ep-topics" rows={3} value={syllabusInput} onChange={(e) => setSyllabusInput(e.target.value)} className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs" />
        </div>
        <button type="submit" className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#6257E8] text-white text-xs font-semibold py-2.5">
          <Plus className="w-3.5 h-3.5" />
          Generate Timetable
        </button>
      </form>

      <div className="lg:col-span-8 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-base">Active Schedules ({plans.length})</h3>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42]">
            <button type="button" onClick={() => setViewMode('list')} className={`inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-medium ${viewMode === 'list' ? 'bg-[#F0EDFF] dark:bg-[#1F1D3A] text-[#6257E8] dark:text-[#B4A7FF]' : 'text-[#73758B]'}`}>
              <List className="w-3.5 h-3.5" /> List
            </button>
            <button type="button" onClick={() => setViewMode('calendar')} className={`inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-medium ${viewMode === 'calendar' ? 'bg-[#F0EDFF] dark:bg-[#1F1D3A] text-[#6257E8] dark:text-[#B4A7FF]' : 'text-[#73758B]'}`}>
              <CalendarDays className="w-3.5 h-3.5" /> Calendar
            </button>
          </div>
        </div>

        {plans.length === 0 ? (
          <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-10 text-center text-xs text-[#73758B] dark:text-[#9BA0B8]">
            No exam plans yet. Create one on the left to build a balanced study and revision schedule.
          </div>
        ) : viewMode === 'list' ? (
          plans.map((plan) => (
            <div key={plan.id} className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="font-display font-bold text-base">{plan.title}</h4>
                  <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">{plan.subject} · Exam: {plan.examDate} · {plan.dailyHours}h/day</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#6257E8] dark:text-[#A792FF]">{plan.progress}%</span>
                  <button type="button" aria-label={`Delete plan ${plan.title}`} onClick={() => onDeletePlan(plan.id)} className="text-[#73758B] hover:text-[#E65B68]">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="h-1.5 rounded-full bg-[#F0EDFF] dark:bg-[#1F1D3A] overflow-hidden">
                <div className="h-full bg-[#6257E8]" style={{ width: `${plan.progress}%` }} />
              </div>
              <div className="space-y-2">
                {plan.tasks.map((t) => (
                  <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 text-xs py-2 border-b border-[#E8E9F1] dark:border-[#262D42] last:border-0">
                    <button type="button" onClick={() => toggleTask(plan, t.id)} className="flex items-center gap-2 text-left min-w-0">
                      {t.completed ? <CheckSquare className="w-4 h-4 text-[#20A66A] shrink-0" /> : <Square className="w-4 h-4 text-[#73758B] shrink-0" />}
                      <span className={`${t.completed ? 'line-through text-[#73758B]' : 'font-medium'}`}>{t.topic}</span>
                      <span className="text-[#73758B] capitalize">· {t.kind} · {t.hours}h</span>
                    </button>
                    <input
                      type="date"
                      aria-label={`Reschedule ${t.topic}`}
                      value={t.date}
                      onChange={(e) => rescheduleTask(plan, t.id, e.target.value)}
                      className="rounded-md border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-2 py-1 text-[11px] font-mono"
                    />
                  </div>
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {groupedByDate.map(([date, tasks]) => (
              <div key={date} className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-xl p-4 space-y-2">
                <p className="font-mono text-xs font-semibold text-[#6257E8] dark:text-[#A792FF]">{date}</p>
                {tasks.map((t) => (
                  <button
                    key={`${t.plan.id}_${t.id}`}
                    type="button"
                    onClick={() => toggleTask(t.plan, t.id)}
                    className="w-full text-left flex items-start gap-2 text-xs p-2 rounded-lg bg-[#F7F8FC] dark:bg-[#0B0E17]"
                  >
                    {t.completed ? <CheckSquare className="w-3.5 h-3.5 text-[#20A66A] shrink-0 mt-0.5" /> : <Square className="w-3.5 h-3.5 text-[#73758B] shrink-0 mt-0.5" />}
                    <span className={t.completed ? 'line-through text-[#73758B]' : ''}>
                      {t.topic} <span className="text-[#73758B]">({t.hours}h)</span>
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
