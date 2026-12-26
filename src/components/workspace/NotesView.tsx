import { useState, type FormEvent } from 'react';
import { Download, Languages, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { callAiEndpoint } from '../../lib/aiClient';
import { safeId } from '../../lib/firebase';
import type { StudyMaterial, StudyNote, TutorLanguage } from '../../types';
import { useToast } from '../ToastProvider';

const NOTE_TYPES = [
  'Chapter notes',
  'Short summary',
  'Detailed summary',
  'Important definitions',
  'Formula sheet',
  'Key points',
  'Q&A notes',
  'Revision notes',
  'Topic-wise notes',
];

interface Props {
  notes: StudyNote[];
  materials: StudyMaterial[];
  isPreview: boolean;
  globalSearch: string;
  onSaveNote: (note: StudyNote, isCreate: boolean) => Promise<void>;
  onDeleteNote: (id: string) => Promise<void>;
}

export function NotesView({ notes, materials, isPreview, globalSearch, onSaveNote, onDeleteNote }: Props) {
  const { notify } = useToast();
  const [selectedId, setSelectedId] = useState<string | null>(notes[0]?.id ?? null);
  const [title, setTitle] = useState(notes[0]?.title || '');
  const [subject, setSubject] = useState(notes[0]?.subject || 'Mathematics');
  const [topic, setTopic] = useState(notes[0]?.topic || '');
  const [content, setContent] = useState(notes[0]?.content || '');
  const [language, setLanguage] = useState<TutorLanguage>('en');
  const [noteType, setNoteType] = useState(NOTE_TYPES[0]);
  const [materialId, setMaterialId] = useState('');
  const [generating, setGenerating] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [saving, setSaving] = useState(false);

  const queryText = globalSearch.trim().toLowerCase();
  const filtered = notes.filter(
    (n) => !queryText || n.title.toLowerCase().includes(queryText) || (n.content || '').toLowerCase().includes(queryText),
  );

  const selectNote = (n: StudyNote) => {
    setSelectedId(n.id);
    setTitle(n.title);
    setSubject(n.subject || 'General');
    setTopic(n.topic || '');
    setContent(n.content);
    setLanguage(n.language || 'en');
  };

  const handleNew = () => {
    setSelectedId(null);
    setTitle('');
    setTopic('');
    setContent('');
  };

  const handleSave = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!title.trim() || !content.trim()) {
      notify('Enter both a title and note content.', 'error');
      return;
    }
    setSaving(true);
    try {
      const id = selectedId || safeId('note');
      await onSaveNote(
        {
          id,
          ownerUid: '',
          title: title.trim().slice(0, 200),
          subject: subject.slice(0, 100),
          topic: topic.slice(0, 160),
          noteType,
          language,
          content: content.slice(0, 40000),
          materialId,
        },
        !selectedId,
      );
      setSelectedId(id);
      notify('Note saved.', 'success');
    } finally {
      setSaving(false);
    }
  };

  const handleGenerate = async () => {
    if (!topic.trim()) {
      notify('Enter a topic to generate AI notes.', 'error');
      return;
    }
    if (isPreview) {
      notify('Sign in with Google to generate live AI notes.', 'info');
      return;
    }
    setGenerating(true);
    try {
      const mat = materials.find((m) => m.id === materialId);
      const res = await callAiEndpoint<{ title: string; content: string }>('/api/ai/notes/generate', {
        topic: topic.trim(),
        subject: subject || 'General',
        noteType,
        language,
        materialContext: mat ? { title: mat.title, text: mat.extractedText || mat.summary || '' } : null,
      });
      setTitle(res.title);
      setContent(res.content);
      setSelectedId(null);
      notify('Notes generated — edit or save them to your workspace.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Note generation failed.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleTranslate = async (target: 'en' | 'hi') => {
    if (!content.trim()) return;
    if (isPreview) {
      notify('Sign in with Google to translate notes with Gemini AI.', 'info');
      return;
    }
    setTranslating(true);
    try {
      const res = await callAiEndpoint<{ translatedText: string }>('/api/ai/translate', {
        text: content,
        targetLanguage: target,
      });
      setContent(res.translatedText);
      setLanguage(target);
      notify(`Translated to ${target === 'hi' ? 'Hindi' : 'English'} while keeping technical notation.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Translation failed.', 'error');
    } finally {
      setTranslating(false);
    }
  };

  const handleExportMd = () => {
    if (!content.trim()) return;
    const blob = new Blob([`# ${title || 'Study Note'}\n\n${content}`], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title || 'study-note').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid lg:grid-cols-12 gap-5">
      <div className="lg:col-span-4 bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-4 space-y-3">
        <button
          type="button"
          onClick={handleNew}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[#6257E8] text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" />
          New Note
        </button>
        {filtered.length === 0 ? (
          <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] py-8 text-center">No notes saved yet.</p>
        ) : (
          <div className="space-y-1.5 max-h-[520px] overflow-y-auto">
            {filtered.map((n) => (
              <div
                key={n.id}
                onClick={() => selectNote(n)}
                className={`p-3 rounded-xl border cursor-pointer flex items-start justify-between gap-2 ${
                  selectedId === n.id
                    ? 'border-[#6257E8] bg-[#F0EDFF]/60 dark:bg-[#1F1D3A]'
                    : 'border-[#E8E9F1] dark:border-[#262D42] hover:border-[#6257E8]/40'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{n.title}</p>
                  <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8] truncate">{n.subject || 'General'} · {n.noteType || 'Notes'}</p>
                </div>
                <button
                  type="button"
                  aria-label={`Delete note ${n.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    void onDeleteNote(n.id);
                    if (selectedId === n.id) handleNew();
                  }}
                  className="text-[#73758B] hover:text-[#E65B68]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="lg:col-span-8 bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-6 space-y-4">
        <div className="grid sm:grid-cols-4 gap-2.5">
          <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs" />
          <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Topic for AI notes" className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs" />
          <select value={noteType} onChange={(e) => setNoteType(e.target.value)} className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-2.5 py-2 text-xs">
            {NOTE_TYPES.map((nt) => <option key={nt}>{nt}</option>)}
          </select>
          <select value={materialId} onChange={(e) => setMaterialId(e.target.value)} className="rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-2.5 py-2 text-xs">
            <option value="">No source file</option>
            {materials.filter((m) => m.status === 'analyzed').map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={generating}
            onClick={handleGenerate}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#6257E8] text-white text-xs font-semibold"
          >
            {generating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Generate AI Notes
          </button>
          <button
            type="button"
            disabled={translating || !content.trim()}
            onClick={() => handleTranslate(language === 'hi' ? 'en' : 'hi')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-xs font-medium"
          >
            {translating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Languages className="w-3.5 h-3.5" />}
            Translate to {language === 'hi' ? 'English' : 'Hindi'}
          </button>
          <button
            type="button"
            disabled={!content.trim()}
            onClick={handleExportMd}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-xs font-medium"
          >
            <Download className="w-3.5 h-3.5" />
            Export .md
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Note title..."
            className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3.5 py-2.5 text-sm font-semibold"
          />
          <textarea
            rows={13}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write your notes here, or generate structured notes from a topic or uploaded material above..."
            className="w-full rounded-xl border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-4 py-3 text-sm font-mono leading-relaxed"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#20A66A] hover:bg-[#198E59] text-white text-xs font-semibold"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save Note
          </button>
        </form>
      </div>
    </div>
  );
}
