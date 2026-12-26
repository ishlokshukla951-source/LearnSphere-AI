import { CheckCircle2, MessageSquare, Target, Trash2 } from 'lucide-react';
import type { KnowledgeGap } from '../../types';

interface Props {
  gaps: KnowledgeGap[];
  onUpdateStatus: (gap: KnowledgeGap, status: KnowledgeGap['status']) => Promise<void>;
  onDeleteGap: (id: string) => Promise<void>;
  onStudyTopic: (topic: string) => void;
  onGoAssessments: () => void;
}

export function KnowledgeGapsView({ gaps, onUpdateStatus, onDeleteGap, onStudyTopic, onGoAssessments }: Props) {
  const open = gaps.filter((g) => g.status === 'open').length;
  const reviewed = gaps.filter((g) => g.status === 'reviewed').length;
  const resolved = gaps.filter((g) => g.status === 'resolved').length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-xl p-5">
          <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Open gaps</p>
          <p className="font-display font-bold text-2xl tabular-nums text-[#E65B68] mt-1">{open}</p>
        </div>
        <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-xl p-5">
          <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Reviewed</p>
          <p className="font-display font-bold text-2xl tabular-nums text-[#F3A642] mt-1">{reviewed}</p>
        </div>
        <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-xl p-5">
          <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Resolved</p>
          <p className="font-display font-bold text-2xl tabular-nums text-[#20A66A] mt-1">{resolved}</p>
        </div>
      </div>

      <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="font-display font-bold text-lg">Evidence-Supported Knowledge Gaps</h2>
          <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] mt-1">
            Topics are flagged only after repeated difficulty across multiple assessment checks — never from a single wrong answer.
          </p>
        </div>

        {gaps.length === 0 ? (
          <div className="py-10 text-center rounded-xl border border-dashed border-[#E8E9F1] dark:border-[#262D42] space-y-3">
            <p className="text-sm font-medium">No knowledge gaps detected</p>
            <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] max-w-md mx-auto">
              Complete assessments across multiple topics so our engine has enough evidence to spot recurring misconceptions.
            </p>
            <button
              type="button"
              onClick={onGoAssessments}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6257E8] text-white text-xs font-semibold"
            >
              <Target className="w-3.5 h-3.5" />
              Open Assessments
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {gaps.map((g) => (
              <div
                key={g.id}
                className="rounded-xl border border-[#E8E9F1] dark:border-[#262D42] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#73758B] dark:text-[#9BA0B8]">
                    <span className="font-medium text-[#17172A] dark:text-[#F1F3FA]">{g.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">Confidence: {g.confidence}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{g.evidenceCount} checks</span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-semibold capitalize ${g.status === 'resolved' ? 'text-[#20A66A]' : g.status === 'reviewed' ? 'text-[#F3A642]' : 'text-[#E65B68]'}`}>
                      {g.status}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-base">{g.topic}</h3>
                  <p className="text-xs text-[#55586E] dark:text-[#B4B8CC]">{g.reason}</p>
                  {g.recommendedAction && (
                    <p className="text-xs text-[#6257E8] dark:text-[#A792FF]">
                      Next action: {g.recommendedAction}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onStudyTopic(`Help me understand and close my gap in ${g.topic} (${g.subject}).`)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F0EDFF] dark:bg-[#1F1D3A] text-[#6257E8] dark:text-[#B4A7FF] text-xs font-semibold"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Study with Tutor
                  </button>
                  {g.status !== 'resolved' && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(g, g.status === 'open' ? 'reviewed' : 'resolved')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-xs font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#20A66A]" />
                      {g.status === 'open' ? 'Mark Reviewed' : 'Mark Resolved'}
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={`Delete gap ${g.topic}`}
                    onClick={() => onDeleteGap(g.id)}
                    className="p-1.5 rounded-lg text-[#73758B] hover:text-[#E65B68]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
