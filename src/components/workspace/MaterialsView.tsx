import { useState, type ChangeEvent } from 'react';
import { FileText, Loader2, RefreshCw, Search, Trash2, Upload } from 'lucide-react';
import { callAiEndpoint } from '../../lib/aiClient';
import type { StudyMaterial } from '../../types';
import { safeId } from '../../lib/firebase';
import { useToast } from '../ToastProvider';

interface Props {
  materials: StudyMaterial[];
  isPreview: boolean;
  globalSearch: string;
  onSaveMaterial: (mat: StudyMaterial, isCreate: boolean) => Promise<void>;
  onDeleteMaterial: (id: string) => Promise<void>;
}

interface AnalysisResult {
  subject: string;
  chapter: string;
  summary: string;
  extractedText: string;
  concepts: string[];
  definitions: Array<{ term: string; definition: string }>;
  formulas: string[];
  importantTopics: string[];
}

export function MaterialsView({ materials, isPreview, globalSearch, onSaveMaterial, onDeleteMaterial }: Props) {
  const { notify } = useToast();
  const [search, setSearch] = useState('');
  const [folderFilter, setFolderFilter] = useState('All');
  const [selectedId, setSelectedId] = useState<string | null>(materials[0]?.id ?? null);
  const [uploading, setUploading] = useState(false);
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteFolder, setPasteFolder] = useState('General');
  const [pasteText, setPasteText] = useState('');

  const effectiveSearch = (search || globalSearch).trim().toLowerCase();
  const folders = ['All', ...Array.from(new Set(materials.map((m) => m.folder || 'General')))];
  const filtered = materials.filter((m) => {
    const matchFolder = folderFilter === 'All' || (m.folder || 'General') === folderFilter;
    const matchQuery =
      !effectiveSearch ||
      m.title.toLowerCase().includes(effectiveSearch) ||
      (m.subject || '').toLowerCase().includes(effectiveSearch) ||
      (m.summary || '').toLowerCase().includes(effectiveSearch);
    return matchFolder && matchQuery;
  });

  const selected = materials.find((m) => m.id === selectedId) || filtered[0] || null;

  const analyzeAndStore = async (params: {
    existingId?: string;
    title: string;
    folder: string;
    fileName: string;
    mimeType: string;
    textContent?: string;
    base64Data?: string;
  }) => {
    if (isPreview) {
      notify('Sign in with Google to upload and analyze real documents with Gemini AI.', 'info');
      return;
    }
    const id = params.existingId || safeId('mat');
    setUploading(true);
    try {
      const analysis = await callAiEndpoint<AnalysisResult>('/api/ai/materials/analyze', {
        title: params.title,
        fileName: params.fileName,
        mimeType: params.mimeType,
        textContent: params.textContent,
        base64Data: params.base64Data,
      });
      await onSaveMaterial(
        {
          id,
          ownerUid: '',
          title: params.title.slice(0, 200),
          folder: params.folder.slice(0, 80),
          fileName: params.fileName.slice(0, 200),
          fileType: params.mimeType.slice(0, 60),
          subject: analysis.subject.slice(0, 100),
          chapter: analysis.chapter.slice(0, 160),
          summary: analysis.summary.slice(0, 6000),
          extractedText: analysis.extractedText.slice(0, 100000),
          concepts: analysis.concepts.slice(0, 50),
          definitions: analysis.definitions.slice(0, 50),
          formulas: analysis.formulas.slice(0, 50),
          importantTopics: analysis.importantTopics.slice(0, 50),
          status: 'analyzed',
          errorMessage: '',
        },
        !params.existingId,
      );
      setSelectedId(id);
      setPasteTitle('');
      setPasteText('');
      notify('Material analyzed and saved for AI Tutor grounding.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Document analysis failed.';
      await onSaveMaterial(
        {
          id,
          ownerUid: '',
          title: params.title.slice(0, 200),
          folder: params.folder.slice(0, 80),
          fileName: params.fileName.slice(0, 200),
          fileType: params.mimeType.slice(0, 60),
          extractedText: (params.textContent || '').slice(0, 100000),
          status: 'error',
          errorMessage: msg.slice(0, 500),
        },
        !params.existingId,
      ).catch(() => {});
      notify(msg, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      notify('Please choose a file smaller than 6 MB.', 'error');
      return;
    }
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isText = file.type.startsWith('text/') || /\.(txt|md|csv)$/i.test(file.name);
    if (!isPdf && !isText) {
      notify('Supported formats: PDF, TXT, MD, or CSV.', 'error');
      return;
    }
    const title = file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ');
    if (isPdf) {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const out = String(reader.result || '');
          resolve(out.split(',')[1] || '');
        };
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });
      await analyzeAndStore({
        title,
        folder: pasteFolder || 'General',
        fileName: file.name,
        mimeType: 'application/pdf',
        base64Data,
      });
    } else {
      const textContent = await file.text();
      await analyzeAndStore({
        title,
        folder: pasteFolder || 'General',
        fileName: file.name,
        mimeType: 'text/plain',
        textContent,
      });
    }
  };

  const handlePasteAnalyze = async () => {
    if (!pasteTitle.trim() || !pasteText.trim()) {
      notify('Enter both a title and study text to analyze.', 'error');
      return;
    }
    await analyzeAndStore({
      title: pasteTitle.trim(),
      folder: pasteFolder || 'General',
      fileName: `${pasteTitle.trim().toLowerCase().replace(/\s+/g, '-')}.txt`,
      mimeType: 'text/plain',
      textContent: pasteText,
    });
  };

  return (
    <div className="space-y-6">
      {/* Upload & Paste Panel */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-base">Upload PDF or Study Document</h2>
            <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] mt-1">
              Supports PDF (including OCR for scanned pages), TXT, and Markdown up to 6 MB.
            </p>
          </div>
          <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#E8E9F1] dark:border-[#262D42] hover:border-[#6257E8] bg-[#F7F8FC] dark:bg-[#0B0E17] p-6 cursor-pointer transition-colors text-center">
            {uploading ? (
              <Loader2 className="w-6 h-6 text-[#6257E8] animate-spin" />
            ) : (
              <Upload className="w-6 h-6 text-[#6257E8] dark:text-[#A792FF]" />
            )}
            <span className="text-xs font-semibold">
              {uploading ? 'Analyzing document with Gemini AI...' : 'Choose a file to upload & analyze'}
            </span>
            <input
              type="file"
              accept=".pdf,.txt,.md,.csv,application/pdf,text/plain,text/markdown"
              onChange={handleFileChange}
              disabled={uploading}
              className="sr-only"
            />
          </label>
          <div>
            <label htmlFor="mat-folder" className="block text-xs font-medium mb-1">Folder</label>
            <input
              id="mat-folder"
              type="text"
              value={pasteFolder}
              onChange={(e) => setPasteFolder(e.target.value)}
              placeholder="Mathematics"
              className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-6 space-y-3">
          <h2 className="font-display font-bold text-base">Or Paste Lecture Notes Directly</h2>
          <input
            type="text"
            value={pasteTitle}
            onChange={(e) => setPasteTitle(e.target.value)}
            placeholder="Material title (e.g. Thermodynamics Laws)"
            className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-sm"
          />
          <textarea
            rows={4}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder="Paste syllabus text, lecture transcript, or chapter notes..."
            className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-sm"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={handlePasteAnalyze}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] disabled:opacity-60 text-white text-xs font-semibold"
          >
            {uploading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Extract Concepts &amp; Save
          </button>
        </div>
      </div>

      {/* Library & Inspector */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F7F8FC] dark:bg-[#0B0E17] border border-[#E8E9F1] dark:border-[#262D42]">
            <Search className="w-4 h-4 text-[#73758B]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search materials..."
              className="bg-transparent text-xs focus:outline-none w-full"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {folders.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFolderFilter(f)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  folderFilter === f
                    ? 'bg-[#6257E8] text-white'
                    : 'bg-[#F7F8FC] dark:bg-[#0B0E17] text-[#73758B] dark:text-[#9BA0B8]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          {filtered.length === 0 ? (
            <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] py-6 text-center">
              No study materials yet. Upload a PDF or paste notes above.
            </p>
          ) : (
            <div className="space-y-2 max-h-[420px] overflow-y-auto">
              {filtered.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedId(m.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                    selected?.id === m.id
                      ? 'border-[#6257E8] bg-[#F0EDFF]/60 dark:bg-[#1F1D3A]'
                      : 'border-[#E8E9F1] dark:border-[#262D42] hover:border-[#6257E8]/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{m.title}</p>
                      <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8] mt-0.5">
                        {m.subject || 'General'} · {m.status === 'error' ? 'Failed — retry available' : m.status === 'analyzed' ? 'Analyzed' : 'Pending'}
                      </p>
                    </div>
                    <FileText className={`w-4 h-4 shrink-0 ${m.status === 'error' ? 'text-[#E65B68]' : 'text-[#6257E8] dark:text-[#A792FF]'}`} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-6 space-y-5">
          {!selected ? (
            <p className="text-sm text-[#73758B] dark:text-[#9BA0B8] py-12 text-center">
              Select a material to view extracted concepts, definitions, formulas, and summary.
            </p>
          ) : (
            <>
              <div className="flex items-start justify-between gap-4 border-b border-[#E8E9F1] dark:border-[#262D42] pb-4">
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-lg">{selected.title}</h3>
                  <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] mt-0.5">
                    {selected.subject || 'General'} · {selected.chapter || selected.folder || 'General'} · {selected.fileName || 'note'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {selected.status === 'error' && selected.extractedText && (
                    <button
                      type="button"
                      onClick={() =>
                        analyzeAndStore({
                          existingId: selected.id,
                          title: selected.title,
                          folder: selected.folder || 'General',
                          fileName: selected.fileName || 'retry.txt',
                          mimeType: 'text/plain',
                          textContent: selected.extractedText,
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-xs font-medium"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Retry
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={`Delete ${selected.title}`}
                    onClick={() => onDeleteMaterial(selected.id)}
                    className="p-2 rounded-lg text-[#73758B] hover:text-[#E65B68] hover:bg-[#E65B68]/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {selected.status === 'error' && (
                <div className="rounded-lg bg-[#E65B68]/10 border border-[#E65B68]/30 px-4 py-3 text-xs text-[#B8323F] dark:text-[#FF8A95]">
                  Processing failed: {selected.errorMessage || 'Please retry analysis.'}
                </div>
              )}

              {selected.summary && (
                <div>
                  <h4 className="font-display font-semibold text-sm mb-1.5">Summary</h4>
                  <p className="text-sm text-[#55586E] dark:text-[#B4B8CC] leading-relaxed">{selected.summary}</p>
                </div>
              )}

              {(selected.concepts?.length || 0) > 0 && (
                <div>
                  <h4 className="font-display font-semibold text-sm mb-1.5">Key Concepts</h4>
                  <p className="text-xs text-[#55586E] dark:text-[#B4B8CC] leading-relaxed">
                    {selected.concepts!.join(' · ')}
                  </p>
                </div>
              )}

              {(selected.definitions?.length || 0) > 0 && (
                <div className="space-y-2">
                  <h4 className="font-display font-semibold text-sm">Definitions</h4>
                  {selected.definitions!.map((d) => (
                    <div key={d.term} className="rounded-lg bg-[#F7F8FC] dark:bg-[#0B0E17] p-3 text-xs">
                      <span className="font-semibold text-[#17172A] dark:text-[#F1F3FA]">{d.term}: </span>
                      <span className="text-[#55586E] dark:text-[#B4B8CC]">{d.definition}</span>
                    </div>
                  ))}
                </div>
              )}

              {(selected.formulas?.length || 0) > 0 && (
                <div className="space-y-1.5">
                  <h4 className="font-display font-semibold text-sm">Formulas &amp; Equations</h4>
                  <div className="flex flex-col gap-1.5">
                    {selected.formulas!.map((f) => (
                      <code key={f} className="block rounded-lg bg-[#F0EDFF]/60 dark:bg-[#1F1D3A] px-3 py-2 text-xs font-mono">
                        {f}
                      </code>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
