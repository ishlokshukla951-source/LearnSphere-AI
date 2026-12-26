import { ArrowLeft } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export function LegalPage({
  page,
  onNavigate,
}: {
  page: 'privacy' | 'terms';
  onNavigate: (path: string) => void;
}) {
  return (
    <div className="min-h-screen bg-[#F7F8FC] dark:bg-[#111329] text-[#17172A] dark:text-[#F1F3FA] py-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 text-sm text-[#73758B] dark:text-[#9BA0B8] hover:text-[#17172A] dark:hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>
          <div className="flex items-center gap-2">
            <BrandLogo size={24} />
            <span className="font-display font-bold text-sm">Learn Sphere AI</span>
          </div>
        </div>

        <article className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-6 sm:p-10 space-y-5">
          <h1 className="font-display text-3xl font-bold">
            {page === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
          </h1>
          <p className="text-xs text-[#73758B] dark:text-[#9BA0B8]">Effective December 2026</p>

          {page === 'privacy' ? (
            <div className="space-y-4 text-sm text-[#55586E] dark:text-[#B4B8CC] leading-relaxed">
              <p>
                Learn Sphere AI isolates each student&apos;s personal learning data — including email address, uploaded study materials, tutor conversations, assessments, notes, and flashcards — under account-scoped database security rules.
              </p>
              <p>
                Teachers and institutions can only access classroom membership summaries and assignments they are authorized to manage. Private student notes and tutor threads are never shared with teachers automatically.
              </p>
              <p>
                You can export your stored learning records as JSON or request account data removal directly from Workspace Settings.
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-sm text-[#55586E] dark:text-[#B4B8CC] leading-relaxed">
              <p>
                Learn Sphere AI provides adaptive study assistance, document summarization, practice evaluation, and scheduling tools. Mastery scores are evolving estimates based on recorded activity and never constitute a conclusive measure of intelligence or ability.
              </p>
              <p>
                Users agree to upload only study materials they have the right to process, keep collaborative study room discussions respectful, and respect moderator decisions.
              </p>
              <p>
                Code entered in the Practice Lab is reviewed conceptually through AI mentorship and is not executed on the main application server.
              </p>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
