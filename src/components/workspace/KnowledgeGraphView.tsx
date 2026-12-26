import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, Plus, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import { callAiEndpoint } from '../../lib/aiClient';
import { safeId } from '../../lib/firebase';
import { useTheme } from '../../contexts/ThemeContext';
import { MOTION_TOKENS } from '../motion/MotionSystem';
import type { KnowledgeEdge, KnowledgeNode, MasteryStatus, StudyMaterial } from '../../types';
import { useToast } from '../ToastProvider';

interface Props {
  nodes: KnowledgeNode[];
  edges: KnowledgeEdge[];
  materials: StudyMaterial[];
  isPreview: boolean;
  onSaveNode: (node: KnowledgeNode, isCreate: boolean) => Promise<void>;
  onDeleteNode: (id: string) => Promise<void>;
  onSaveEdge: (edge: KnowledgeEdge) => Promise<void>;
  onDeleteEdge: (id: string) => Promise<void>;
  onStudyTopic: (prompt: string) => void;
}

const STATUS_COLOR: Record<MasteryStatus, string> = {
  not_started: '#73758B',
  in_progress: '#6257E8',
  needs_revision: '#E65B68',
  demonstrated: '#20A66A',
};

export function KnowledgeGraphView({
  nodes,
  edges,
  materials,
  isPreview,
  onSaveNode,
  onDeleteNode,
  onSaveEdge,
  onDeleteEdge,
  onStudyTopic,
}: Props) {
  const { theme } = useTheme();
  const { notify } = useToast();
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(nodes[0]?.id ?? null);

  const [genSubject, setGenSubject] = useState('Mathematics');
  const [genTopic, setGenTopic] = useState('Linear Algebra');
  const [genMatId, setGenMatId] = useState('');
  const [generating, setGenerating] = useState(false);

  const [newLabel, setNewLabel] = useState('');
  const [newSubject, setNewSubject] = useState('Mathematics');

  const selected = nodes.find((n) => n.id === selectedId) || null;
  const prereqs = selected
    ? edges
        .filter((e) => e.targetId === selected.id && e.relation === 'prerequisite')
        .map((e) => ({ edge: e, node: nodes.find((n) => n.id === e.sourceId) }))
        .filter((p) => p.node)
    : [];

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    if (isPreview) {
      notify('Sign in with Google to generate custom knowledge graphs from your syllabus.', 'info');
      return;
    }
    setGenerating(true);
    try {
      const mat = materials.find((m) => m.id === genMatId);
      const res = await callAiEndpoint<{
        nodes: Array<{ tempId: string; label: string; chapter: string; kind: KnowledgeNode['kind']; description: string }>;
        edges: Array<{ sourceTempId: string; targetTempId: string; relation: KnowledgeEdge['relation'] }>;
      }>('/api/ai/graph/generate', {
        subject: genSubject,
        topic: genTopic,
        materialContext: mat ? { title: mat.title, text: mat.extractedText || mat.summary || '' } : null,
      });

      const idMap = new Map<string, string>();
      const total = res.nodes.length;
      for (let i = 0; i < total; i++) {
        const n = res.nodes[i];
        const realId = safeId('node');
        idMap.set(n.tempId, realId);
        const angle = (i / Math.max(1, total)) * Math.PI * 2;
        const x = Math.round(320 + Math.cos(angle) * 190);
        const y = Math.round(200 + Math.sin(angle) * 130);
        await onSaveNode(
          {
            id: realId,
            ownerUid: '',
            label: n.label.slice(0, 140),
            subject: genSubject.slice(0, 100),
            chapter: n.chapter.slice(0, 120),
            kind: n.kind,
            description: n.description.slice(0, 1200),
            status: 'not_started',
            x,
            y,
          },
          true,
        );
      }

      for (const edge of res.edges) {
        const sId = idMap.get(edge.sourceTempId);
        const tId = idMap.get(edge.targetTempId);
        if (sId && tId) {
          await onSaveEdge({
            id: safeId('edge'),
            ownerUid: '',
            sourceId: sId,
            targetId: tId,
            relation: edge.relation,
            verified: false,
          });
        }
      }
      notify(`Added ${res.nodes.length} nodes and ${res.edges.length} connections.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Graph generation failed.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleAddNode = async (e: FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    const id = safeId('node');
    await onSaveNode(
      {
        id,
        ownerUid: '',
        label: newLabel.trim().slice(0, 140),
        subject: newSubject.trim().slice(0, 100) || 'General',
        kind: 'topic',
        description: '',
        status: 'not_started',
        x: Math.round(140 + (nodes.length * 73) % 360),
        y: Math.round(90 + (nodes.length * 59) % 210),
      },
      true,
    );
    setNewLabel('');
    setSelectedId(id);
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-4 flex flex-wrap items-end gap-3 justify-between">
        <form onSubmit={handleGenerate} className="flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="kg-sub" className="block text-[11px] font-medium mb-1">Subject</label>
            <input id="kg-sub" value={genSubject} onChange={(e) => setGenSubject(e.target.value)} className="w-32 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-2.5 py-1.5 text-xs" />
          </div>
          <div>
            <label htmlFor="kg-topic" className="block text-[11px] font-medium mb-1">Focus topic</label>
            <input id="kg-topic" value={genTopic} onChange={(e) => setGenTopic(e.target.value)} className="w-36 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-2.5 py-1.5 text-xs" />
          </div>
          <div>
            <label htmlFor="kg-mat" className="block text-[11px] font-medium mb-1">Material</label>
            <select id="kg-mat" value={genMatId} onChange={(e) => setGenMatId(e.target.value)} className="w-36 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-2 py-1.5 text-xs">
              <option value="">None</option>
              {materials.filter((m) => m.status === 'analyzed').map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
            </select>
          </div>
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#6257E8] text-white text-xs font-semibold"
          >
            {generating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Generate Graph
          </button>
        </form>

        <div className="flex items-center gap-1.5">
          <button type="button" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))} className="p-2 rounded-lg border border-[#E8E9F1] dark:border-[#262D42]">
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="font-mono text-xs tabular-nums w-12 text-center">{Math.round(zoom * 100)}%</span>
          <button type="button" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(2, Number((z + 0.15).toFixed(2))))} className="p-2 rounded-lg border border-[#E8E9F1] dark:border-[#262D42]">
            <ZoomIn className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} className="px-2.5 py-1.5 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-xs font-medium">
            Reset
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Interactive SVG Graph */}
        <div className="lg:col-span-8 bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl overflow-hidden flex flex-col">
          <div
            className="flex-1 min-h-[420px] bg-[#F7F8FC] dark:bg-[#0B0E17] cursor-grab active:cursor-grabbing relative"
            onPointerDown={(e) => setDragging({ startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y })}
            onPointerMove={(e) => {
              if (!dragging) return;
              setPan({ x: dragging.origX + (e.clientX - dragging.startX), y: dragging.origY + (e.clientY - dragging.startY) });
            }}
            onPointerUp={() => setDragging(null)}
            onPointerLeave={() => setDragging(null)}
          >
            {nodes.length === 0 ? (
              <div className="h-[420px] flex flex-col items-center justify-center text-center p-6">
                <p className="font-display font-semibold text-sm">Your knowledge graph is empty</p>
                <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] mt-1">
                  Add a topic node on the right or generate connections from a subject above.
                </p>
              </div>
            ) : (
              <svg viewBox="0 0 640 380" className="w-full h-[420px]" role="img" aria-label="Interactive Knowledge Graph">
                <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                  {edges.map((e) => {
                    const s = nodes.find((n) => n.id === e.sourceId);
                    const t = nodes.find((n) => n.id === e.targetId);
                    if (!s || !t) return null;
                    const isConnected = selected && (e.sourceId === selected.id || e.targetId === selected.id);
                    return (
                      <line
                        key={e.id}
                        x1={s.x}
                        y1={s.y}
                        x2={t.x}
                        y2={t.y}
                        stroke={e.relation === 'prerequisite' ? '#6257E8' : '#94A3B8'}
                        strokeWidth={isConnected ? 2.5 : e.relation === 'prerequisite' ? 2 : 1.3}
                        strokeDasharray={e.relation === 'related' ? '4 4' : undefined}
                        strokeOpacity={isConnected ? 0.95 : 0.55}
                        className={e.relation === 'prerequisite' ? 'graph-flow-edge' : undefined}
                      />
                    );
                  })}
                  {nodes.map((node) => {
                    const color = STATUS_COLOR[node.status];
                    const isSel = node.id === selected?.id;
                    return (
                      <g
                        key={node.id}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          setSelectedId(node.id);
                        }}
                        className="cursor-pointer"
                      >
                        {isSel && (
                          <motion.circle
                            cx={node.x}
                            cy={node.y}
                            initial={{ r: 28, opacity: 0 }}
                            animate={{ r: 40, opacity: 0.22 }}
                            transition={{ duration: 0.35, ease: MOTION_TOKENS.ease }}
                            fill={color}
                          />
                        )}
                        <motion.circle
                          cx={node.x}
                          cy={node.y}
                          animate={{ r: isSel ? 30 : 24 }}
                          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                          fill={theme === 'dark' ? '#131826' : '#FFFFFF'}
                          stroke={color}
                          strokeWidth={isSel ? 3.5 : 2}
                        />
                        <text
                          x={node.x}
                          y={node.y + 40}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight="600"
                          fill={theme === 'dark' ? '#F1F3FA' : '#17172A'}
                        >
                          {node.label.slice(0, 22)}
                        </text>
                        <text
                          x={node.x}
                          y={node.y + 4}
                          textAnchor="middle"
                          fontSize="9"
                          fontWeight="600"
                          fill={color}
                        >
                          {typeof node.masteryScore === 'number' ? `${node.masteryScore}%` : node.kind.slice(0, 3)}
                        </text>
                      </g>
                    );
                  })}
                </g>
              </svg>
            )}
          </div>
          <div className="px-4 py-2.5 border-t border-[#E8E9F1] dark:border-[#262D42] flex flex-wrap gap-4 text-[11px] text-[#73758B] dark:text-[#9BA0B8]">
            <span><strong className="text-[#20A66A]">●</strong> Demonstrated</span>
            <span><strong className="text-[#6257E8]">●</strong> In progress</span>
            <span><strong className="text-[#E65B68]">●</strong> Needs revision</span>
            <span><strong className="text-[#73758B]">●</strong> Not started</span>
            <span>Drag canvas to pan · Click node to inspect</span>
          </div>
        </div>

        {/* Side Drawer + Add Node */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 min-h-[180px]">
            <AnimatePresence mode="wait">
              {!selected ? (
                <motion.p
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-xs text-[#73758B] dark:text-[#9BA0B8]"
                >
                  Select a node to inspect details and prerequisites.
                </motion.p>
              ) : (
                <motion.div
                  key={selected.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.22, ease: MOTION_TOKENS.ease }}
                  className="space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8] capitalize">{selected.subject} · {selected.kind}</p>
                      <h3 className="font-display font-bold text-base mt-0.5">{selected.label}</h3>
                    </div>
                    <button
                      type="button"
                      aria-label={`Delete node ${selected.label}`}
                      onClick={() => onDeleteNode(selected.id)}
                      className="p-1.5 text-[#73758B] hover:text-[#E65B68]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  {selected.description && (
                    <p className="text-xs text-[#55586E] dark:text-[#B4B8CC] leading-relaxed">{selected.description}</p>
                  )}
                  <div>
                    <label htmlFor="node-status" className="block text-[11px] font-medium mb-1">Topic status</label>
                    <select
                      id="node-status"
                      value={selected.status}
                      onChange={(e) => onSaveNode({ ...selected, status: e.target.value as MasteryStatus }, false)}
                      className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs"
                    >
                      <option value="not_started">Not started</option>
                      <option value="in_progress">In progress</option>
                      <option value="needs_revision">Needs revision</option>
                      <option value="demonstrated">Demonstrated understanding</option>
                    </select>
                  </div>
                  {prereqs.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold">Prerequisites</p>
                      {prereqs.map((p) => (
                        <div key={p.edge.id} className="flex items-center justify-between text-xs bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-1.5 rounded-lg">
                          <span>{p.node!.label}</span>
                          <button type="button" onClick={() => onDeleteEdge(p.edge.id)} className="text-[#73758B] hover:text-[#E65B68] text-[11px]">
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => onStudyTopic(`Explain "${selected.label}" in ${selected.subject} with examples.`)}
                    className="w-full py-2 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] text-white text-xs font-semibold transition-colors"
                  >
                    Study Topic with AI Tutor
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <form onSubmit={handleAddNode} className="bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-2xl p-5 space-y-3">
            <h4 className="font-display font-semibold text-sm">Add Manual Concept Node</h4>
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Concept label"
              className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              placeholder="Subject"
              className="w-full rounded-lg border border-[#E8E9F1] dark:border-[#262D42] bg-[#F7F8FC] dark:bg-[#0B0E17] px-3 py-2 text-xs"
            />
            <button type="submit" className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-xs font-semibold hover:border-[#6257E8]/50">
              <Plus className="w-3.5 h-3.5" />
              Add Node
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
