import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AppShell, STUDENT_NAV, type WorkspaceSection } from './AppShell';
import { OverviewView } from './OverviewView';
import { LearningDnaView } from './LearningDnaView';
import { MaterialsView } from './MaterialsView';
import { TutorView } from './TutorView';
import { AssessmentsView } from './AssessmentsView';
import { KnowledgeGapsView } from './KnowledgeGapsView';
import { KnowledgeGraphView } from './KnowledgeGraphView';
import { NotesView } from './NotesView';
import { PlannerView } from './PlannerView';
import { FlashcardsView } from './FlashcardsView';
import { PracticeLabView } from './PracticeLabView';
import { AnalyticsView } from './AnalyticsView';
import { LearningPathsView } from './LearningPathsView';
import { StudyRoomsView } from './StudyRoomsView';
import { SettingsHelpView } from './SettingsHelpView';
import {
  deleteUserDoc,
  loadAllWorkspaceData,
  saveEdge,
  saveUserDoc,
  saveUserImmutableDoc,
  upsertTopicMastery,
  type WorkspaceSnapshot,
} from '../../data/firestoreService';
import { buildSamplePreviewSnapshot } from '../../data/samplePreviewData';
import { safeId } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../ToastProvider';
import type {
  Assessment,
  ExamPlan,
  FlashcardDeck,
  KnowledgeEdge,
  KnowledgeGap,
  KnowledgeNode,
  StudyMaterial,
  StudyNote,
  TopicMastery,
  TutorConversation,
  UserProfile,
} from '../../types';

interface Props {
  isPreview: boolean;
  onNavigate: (path: string) => void;
}

const EMPTY_SNAPSHOT: WorkspaceSnapshot = {
  materials: [],
  conversations: [],
  assessments: [],
  topicMastery: [],
  knowledgeGaps: [],
  knowledgeNodes: [],
  knowledgeEdges: [],
  notes: [],
  decks: [],
  examPlans: [],
  learningPaths: [],
  studySessions: [],
  practiceSubmissions: [],
  notifications: [],
};

export function StudentWorkspace({ isPreview, onNavigate }: Props) {
  const { firebaseUser, profile, isAdmin, signOut, updateProfile } = useAuth();
  const { notify } = useToast();
  const [section, setSection] = useState<WorkspaceSection>('overview');
  const [globalSearch, setGlobalSearch] = useState('');
  const [tutorInitialPrompt, setTutorInitialPrompt] = useState('');
  const [loading, setLoading] = useState(!isPreview);
  const [data, setData] = useState<WorkspaceSnapshot>(() =>
    isPreview ? buildSamplePreviewSnapshot() : EMPTY_SNAPSHOT,
  );

  const uid = isPreview ? null : firebaseUser?.uid ?? null;

  const loadData = useCallback(async () => {
    if (isPreview) {
      setData(buildSamplePreviewSnapshot());
      setLoading(false);
      return;
    }
    if (!uid) return;
    setLoading(true);
    try {
      const snap = await loadAllWorkspaceData(uid);
      setData(snap);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load workspace data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [isPreview, uid, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSignOut = async () => {
    try {
      await signOut();
      onNavigate('/');
      notify('Signed out.', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not sign out.', 'error');
    }
  };

  // Explicit user-triggered starter pack (writes <= 8 documents once to Firestore)
  const handleLoadStarterPack = async () => {
    const sample = buildSamplePreviewSnapshot();
    if (isPreview || !uid) {
      setData(sample);
      notify('Sample starter pack loaded in preview.', 'success');
      return;
    }
    try {
      const mat = sample.materials[0];
      const note = sample.notes[0];
      const plan = sample.examPlans[0];
      const tm = sample.topicMastery[0];
      const tm2 = sample.topicMastery[2];
      const gap = sample.knowledgeGaps[0];
      const lp = sample.learningPaths[0];
      const ses = sample.studySessions[0];

      await Promise.all([
        saveUserDoc(uid, 'materials', safeId('mat'), {
          title: mat.title,
          folder: mat.folder || 'Mathematics',
          fileName: mat.fileName || 'calculus-starter.pdf',
          fileType: mat.fileType || 'application/pdf',
          subject: mat.subject || 'Mathematics',
          chapter: mat.chapter || '',
          summary: mat.summary || '',
          extractedText: mat.extractedText || '',
          concepts: mat.concepts || [],
          definitions: mat.definitions || [],
          formulas: mat.formulas || [],
          importantTopics: mat.importantTopics || [],
          status: 'analyzed',
        }, true),
        saveUserDoc(uid, 'notes', safeId('note'), {
          title: note.title,
          subject: note.subject || 'Mathematics',
          topic: note.topic || '',
          noteType: note.noteType || 'Formula sheet',
          language: 'en',
          content: note.content,
        }, true),
        saveUserDoc(uid, 'examPlans', safeId('plan'), {
          title: plan.title,
          subject: plan.subject,
          examDate: plan.examDate,
          dailyHours: plan.dailyHours,
          syllabusTopics: plan.syllabusTopics,
          tasks: plan.tasks,
          progress: plan.progress,
        }, true),
        upsertTopicMastery(uid, safeId('tm'), {
          subject: tm.subject,
          topic: tm.topic,
          masteryScore: tm.masteryScore,
          confidence: tm.confidence,
          evidenceCount: tm.evidenceCount,
          correctCount: tm.correctCount,
          incorrectCount: tm.incorrectCount,
          status: tm.status,
        }, false),
        upsertTopicMastery(uid, safeId('tm'), {
          subject: tm2.subject,
          topic: tm2.topic,
          masteryScore: tm2.masteryScore,
          confidence: tm2.confidence,
          evidenceCount: tm2.evidenceCount,
          correctCount: tm2.correctCount,
          incorrectCount: tm2.incorrectCount,
          status: tm2.status,
        }, false),
        saveUserDoc(uid, 'knowledgeGaps', safeId('gap'), {
          subject: gap.subject,
          topic: gap.topic,
          reason: gap.reason,
          confidence: gap.confidence,
          evidenceCount: gap.evidenceCount,
          recommendedAction: gap.recommendedAction || '',
          status: 'open',
        }, true),
        saveUserDoc(uid, 'learningPaths', safeId('lp'), {
          title: lp.title,
          subject: lp.subject,
          goal: lp.goal || '',
          steps: lp.steps,
          progress: lp.progress,
        }, true),
        saveUserImmutableDoc(uid, 'studySessions', safeId('ses'), {
          subject: ses.subject,
          activityType: ses.activityType,
          durationMinutes: ses.durationMinutes,
          date: ses.date,
        }),
      ]);
      await loadData();
      notify('Starter curriculum pack added to your workspace.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load starter pack.', 'error');
    }
  };

  const handleMarkAllRead = async () => {
    const next = data.notifications.map((n) => ({ ...n, read: true }));
    setData((d) => ({ ...d, notifications: next }));
    if (!isPreview && uid) {
      for (const n of data.notifications.filter((x) => !x.read)) {
        try {
          await saveUserDoc(uid, 'notifications', n.id, { read: true }, false);
        } catch {
          // ignore
        }
      }
    }
  };

  const handleUpdateProfile = async (
    patch: Partial<Pick<UserProfile, 'educationLevel' | 'subjects' | 'learningGoals' | 'dailyMinutes' | 'examGoal' | 'language'>>,
  ) => {
    if (isPreview) {
      notify('Sign in with Google to save Learning DNA changes.', 'info');
      return;
    }
    await updateProfile(patch);
    notify('Learning DNA updated.', 'success');
  };

  const handleLogSession = async (session: { subject: string; activityType: string; durationMinutes: number; date: string }) => {
    const id = safeId('ses');
    const rec = { id, ownerUid: uid || 'preview', ...session };
    if (!isPreview && uid) {
      await saveUserImmutableDoc(uid, 'studySessions', id, session);
    }
    setData((d) => ({ ...d, studySessions: [rec, ...d.studySessions] }));
    notify(`Logged ${session.durationMinutes} min in ${session.subject}.`, 'success');
  };

  const handleSaveMaterial = async (mat: StudyMaterial, isCreate: boolean) => {
    if (!isPreview && uid) {
      const payload = isCreate
        ? {
            title: mat.title,
            folder: mat.folder || 'General',
            fileName: mat.fileName || '',
            fileType: mat.fileType || '',
            subject: mat.subject || '',
            chapter: mat.chapter || '',
            summary: mat.summary || '',
            extractedText: mat.extractedText || '',
            concepts: mat.concepts || [],
            definitions: mat.definitions || [],
            formulas: mat.formulas || [],
            importantTopics: mat.importantTopics || [],
            status: mat.status,
            errorMessage: mat.errorMessage || '',
          }
        : {
            title: mat.title,
            folder: mat.folder || 'General',
            subject: mat.subject || '',
            chapter: mat.chapter || '',
            summary: mat.summary || '',
            extractedText: mat.extractedText || '',
            concepts: mat.concepts || [],
            definitions: mat.definitions || [],
            formulas: mat.formulas || [],
            importantTopics: mat.importantTopics || [],
            status: mat.status,
            errorMessage: mat.errorMessage || '',
          };
      await saveUserDoc(uid, 'materials', mat.id, payload, isCreate);
    }
    setData((d) => ({
      ...d,
      materials: isCreate
        ? [mat, ...d.materials]
        : d.materials.map((m) => (m.id === mat.id ? mat : m)),
    }));
  };

  const handleDeleteMaterial = async (id: string) => {
    if (!isPreview && uid) await deleteUserDoc(uid, 'materials', id);
    setData((d) => ({ ...d, materials: d.materials.filter((m) => m.id !== id) }));
    notify('Study material deleted.', 'info');
  };

  const handleSaveConversation = async (conv: TutorConversation, isCreate: boolean) => {
    if (!isPreview && uid) {
      await saveUserDoc(
        uid,
        'tutorConversations',
        conv.id,
        {
          title: conv.title,
          subject: conv.subject || '',
          topic: conv.topic || '',
          mode: conv.mode,
          language: conv.language,
          materialId: conv.materialId || '',
          messageCount: Math.max(0, Math.round(conv.messageCount || 0)),
        },
        isCreate,
      );
    }
    setData((d) => ({
      ...d,
      conversations: isCreate
        ? [conv, ...d.conversations]
        : d.conversations.map((c) => (c.id === conv.id ? conv : c)),
    }));
  };

  const handleDeleteConversation = async (id: string) => {
    if (!isPreview && uid) await deleteUserDoc(uid, 'tutorConversations', id);
    setData((d) => ({ ...d, conversations: d.conversations.filter((c) => c.id !== id) }));
  };

  const handleSaveAssessment = async (asm: Assessment, isCreate: boolean) => {
    if (!isPreview && uid) {
      const payload = isCreate
        ? {
            title: asm.title,
            subject: asm.subject,
            chapter: asm.chapter || '',
            topic: asm.topic || '',
            difficulty: asm.difficulty,
            timeLimitMinutes: Math.max(1, Math.min(240, Math.round(asm.timeLimitMinutes || 15))),
            questions: asm.questions,
            answers: asm.answers || {},
            status: asm.status,
            materialId: asm.materialId || '',
          }
        : {
            answers: asm.answers || {},
            score: asm.score ?? 0,
            maxScore: asm.maxScore ?? 0,
            status: asm.status,
            feedbackSummary: (asm.feedbackSummary || '').slice(0, 4000),
          };
      await saveUserDoc(uid, 'assessments', asm.id, payload, isCreate);
    }
    setData((d) => ({
      ...d,
      assessments: isCreate
        ? [asm, ...d.assessments]
        : d.assessments.map((a) => (a.id === asm.id ? asm : a)),
    }));
  };

  const handleUpsertMastery = async (tm: TopicMastery, exists: boolean) => {
    if (!isPreview && uid) {
      await upsertTopicMastery(
        uid,
        tm.id,
        {
          subject: tm.subject,
          chapter: tm.chapter || '',
          topic: tm.topic,
          masteryScore: tm.masteryScore,
          confidence: tm.confidence,
          evidenceCount: tm.evidenceCount,
          correctCount: tm.correctCount,
          incorrectCount: tm.incorrectCount,
          status: tm.status,
        },
        exists,
      );
    }
    setData((d) => ({
      ...d,
      topicMastery: exists
        ? d.topicMastery.map((m) => (m.id === tm.id ? tm : m))
        : [tm, ...d.topicMastery],
    }));
  };

  const handleSaveGap = async (gap: KnowledgeGap) => {
    if (!isPreview && uid) {
      await saveUserDoc(
        uid,
        'knowledgeGaps',
        gap.id,
        {
          subject: gap.subject,
          topic: gap.topic,
          reason: gap.reason,
          confidence: gap.confidence,
          evidenceCount: gap.evidenceCount,
          recommendedAction: gap.recommendedAction || '',
          suggestedMaterialId: gap.suggestedMaterialId || '',
          status: gap.status,
        },
        true,
      );
    }
    setData((d) => ({
      ...d,
      knowledgeGaps: [gap, ...d.knowledgeGaps.filter((g) => g.id !== gap.id)],
    }));
  };

  const handleUpdateGapStatus = async (gap: KnowledgeGap, status: KnowledgeGap['status']) => {
    if (!isPreview && uid) {
      await saveUserDoc(
        uid,
        'knowledgeGaps',
        gap.id,
        {
          reason: gap.reason,
          confidence: gap.confidence,
          evidenceCount: gap.evidenceCount,
          recommendedAction: gap.recommendedAction || '',
          suggestedMaterialId: gap.suggestedMaterialId || '',
          status,
        },
        false,
      );
    }
    setData((d) => ({
      ...d,
      knowledgeGaps: d.knowledgeGaps.map((g) => (g.id === gap.id ? { ...g, status } : g)),
    }));
    notify(`Gap marked as ${status}.`, 'success');
  };

  const handleDeleteGap = async (id: string) => {
    if (!isPreview && uid) await deleteUserDoc(uid, 'knowledgeGaps', id);
    setData((d) => ({ ...d, knowledgeGaps: d.knowledgeGaps.filter((g) => g.id !== id) }));
    notify('Gap removed.', 'info');
  };

  const handleSaveNode = async (node: KnowledgeNode, isCreate: boolean) => {
    if (!isPreview && uid) {
      await saveUserDoc(
        uid,
        'knowledgeNodes',
        node.id,
        {
          label: node.label,
          subject: node.subject,
          chapter: node.chapter || '',
          kind: node.kind,
          description: node.description || '',
          status: node.status,
          masteryScore: node.masteryScore ?? 0,
          x: node.x,
          y: node.y,
        },
        isCreate,
      );
    }
    setData((d) => ({
      ...d,
      knowledgeNodes: isCreate
        ? [...d.knowledgeNodes, node]
        : d.knowledgeNodes.map((n) => (n.id === node.id ? node : n)),
    }));
  };

  const handleDeleteNode = async (id: string) => {
    if (!isPreview && uid) await deleteUserDoc(uid, 'knowledgeNodes', id);
    setData((d) => ({
      ...d,
      knowledgeNodes: d.knowledgeNodes.filter((n) => n.id !== id),
      knowledgeEdges: d.knowledgeEdges.filter((e) => e.sourceId !== id && e.targetId !== id),
    }));
  };

  const handleSaveEdge = async (edge: KnowledgeEdge) => {
    if (!isPreview && uid) {
      await saveEdge(uid, edge.id, {
        sourceId: edge.sourceId,
        targetId: edge.targetId,
        relation: edge.relation,
        verified: Boolean(edge.verified),
      });
    }
    setData((d) => ({ ...d, knowledgeEdges: [...d.knowledgeEdges, edge] }));
  };

  const handleDeleteEdge = async (id: string) => {
    if (!isPreview && uid) await deleteUserDoc(uid, 'knowledgeEdges', id);
    setData((d) => ({ ...d, knowledgeEdges: d.knowledgeEdges.filter((e) => e.id !== id) }));
  };

  const handleSaveNote = async (note: StudyNote, isCreate: boolean) => {
    if (!isPreview && uid) {
      await saveUserDoc(
        uid,
        'notes',
        note.id,
        {
          title: note.title,
          subject: note.subject || '',
          topic: note.topic || '',
          noteType: note.noteType || 'Topic-wise notes',
          language: note.language || 'en',
          content: note.content,
          materialId: note.materialId || '',
        },
        isCreate,
      );
    }
    setData((d) => ({
      ...d,
      notes: isCreate ? [note, ...d.notes] : d.notes.map((n) => (n.id === note.id ? note : n)),
    }));
  };

  const handleDeleteNote = async (id: string) => {
    if (!isPreview && uid) await deleteUserDoc(uid, 'notes', id);
    setData((d) => ({ ...d, notes: d.notes.filter((n) => n.id !== id) }));
  };

  const handleSavePlan = async (plan: ExamPlan, isCreate: boolean) => {
    if (!isPreview && uid) {
      await saveUserDoc(
        uid,
        'examPlans',
        plan.id,
        {
          title: plan.title,
          subject: plan.subject,
          examDate: plan.examDate,
          dailyHours: plan.dailyHours,
          syllabusTopics: plan.syllabusTopics,
          tasks: plan.tasks,
          progress: plan.progress,
        },
        isCreate,
      );
    }
    setData((d) => ({
      ...d,
      examPlans: isCreate ? [plan, ...d.examPlans] : d.examPlans.map((p) => (p.id === plan.id ? plan : p)),
    }));
  };

  const handleDeletePlan = async (id: string) => {
    if (!isPreview && uid) await deleteUserDoc(uid, 'examPlans', id);
    setData((d) => ({ ...d, examPlans: d.examPlans.filter((p) => p.id !== id) }));
  };

  const handleSaveDeck = async (deck: FlashcardDeck, isCreate: boolean) => {
    if (!isPreview && uid) {
      await saveUserDoc(
        uid,
        'flashcardDecks',
        deck.id,
        {
          title: deck.title,
          subject: deck.subject,
          description: deck.description || '',
          cardCount: Math.max(0, Math.round(deck.cardCount || 0)),
          ...(isCreate ? { materialId: deck.materialId || '' } : {}),
        },
        isCreate,
      );
    }
    setData((d) => ({
      ...d,
      decks: isCreate ? [deck, ...d.decks] : d.decks.map((dk) => (dk.id === deck.id ? deck : dk)),
    }));
  };

  const handleDeleteDeck = async (id: string) => {
    if (!isPreview && uid) await deleteUserDoc(uid, 'flashcardDecks', id);
    setData((d) => ({ ...d, decks: d.decks.filter((dk) => dk.id !== id) }));
  };

  const openTutorWithPrompt = (prompt: string) => {
    setTutorInitialPrompt(prompt);
    setSection('tutor');
  };

  const activeNavLabel = STUDENT_NAV.find((n) => n.id === section)?.label || 'Overview';

  return (
    <AppShell
      activeSection={section}
      onSelectSection={setSection}
      onNavigate={onNavigate}
      profile={profile}
      isPreview={isPreview}
      isAdmin={isAdmin}
      onSignOut={() => void handleSignOut()}
      globalSearch={globalSearch}
      onGlobalSearchChange={setGlobalSearch}
      notifications={data.notifications}
      onMarkAllRead={() => void handleMarkAllRead()}
      title={activeNavLabel}
      breadcrumb={isPreview ? 'Preview' : 'Learn Sphere AI'}
    >
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3 text-sm text-[#73758B] dark:text-[#9BA0B8]">
          <Loader2 className="w-6 h-6 animate-spin text-[#6257E8]" />
          Loading your learning workspace...
        </div>
      ) : section === 'overview' ? (
        <OverviewView
          data={data}
          profile={profile}
          isPreview={isPreview}
          onSelectSection={setSection}
          onLoadStarterPack={isPreview ? undefined : () => void handleLoadStarterPack()}
        />
      ) : section === 'learning' ? (
        <LearningDnaView
          data={data}
          profile={profile}
          isPreview={isPreview}
          onUpdateProfile={handleUpdateProfile}
          onLogSession={handleLogSession}
          onLoadStarterPack={isPreview ? undefined : () => void handleLoadStarterPack()}
        />
      ) : section === 'tutor' ? (
        <TutorView
          uid={uid}
          isPreview={isPreview}
          conversations={data.conversations}
          materials={data.materials}
          onSaveConversation={handleSaveConversation}
          onDeleteConversation={handleDeleteConversation}
          initialPrompt={tutorInitialPrompt}
        />
      ) : section === 'materials' ? (
        <MaterialsView
          materials={data.materials}
          isPreview={isPreview}
          globalSearch={globalSearch}
          onSaveMaterial={handleSaveMaterial}
          onDeleteMaterial={handleDeleteMaterial}
        />
      ) : section === 'knowledge-gaps' ? (
        <KnowledgeGapsView
          gaps={data.knowledgeGaps}
          onUpdateStatus={handleUpdateGapStatus}
          onDeleteGap={handleDeleteGap}
          onStudyTopic={(topic) => openTutorWithPrompt(`Help me resolve my knowledge gap in "${topic}". Explain simply first, then give me a short practice question.`)}
          onGoAssessments={() => setSection('assessments')}
        />
      ) : section === 'learning-paths' ? (
        <LearningPathsView
          uid={uid}
          isPreview={isPreview}
          paths={data.learningPaths}
          topicMastery={data.topicMastery}
          subjects={profile?.subjects || ['Mathematics', 'Computer Science', 'Physics']}
          onChange={(next) => setData((d) => ({ ...d, learningPaths: next }))}
          onStudyTopic={(prompt) => openTutorWithPrompt(prompt)}
        />
      ) : section === 'assessments' ? (
        <AssessmentsView
          assessments={data.assessments}
          materials={data.materials}
          topicMastery={data.topicMastery}
          isPreview={isPreview}
          onSaveAssessment={handleSaveAssessment}
          onUpsertMastery={handleUpsertMastery}
          onSaveGap={handleSaveGap}
          onLogSession={handleLogSession}
        />
      ) : section === 'notes' ? (
        <NotesView
          notes={data.notes}
          materials={data.materials}
          isPreview={isPreview}
          globalSearch={globalSearch}
          onSaveNote={handleSaveNote}
          onDeleteNote={handleDeleteNote}
        />
      ) : section === 'flashcards' ? (
        <FlashcardsView
          uid={uid}
          isPreview={isPreview}
          decks={data.decks}
          materials={data.materials}
          onSaveDeck={handleSaveDeck}
          onDeleteDeck={handleDeleteDeck}
        />
      ) : section === 'planner' ? (
        <PlannerView
          plans={data.examPlans}
          onSavePlan={handleSavePlan}
          onDeletePlan={handleDeletePlan}
        />
      ) : section === 'practice' ? (
        <PracticeLabView
          uid={uid}
          isPreview={isPreview}
          submissions={data.practiceSubmissions}
          onChange={(next) => setData((d) => ({ ...d, practiceSubmissions: next }))}
        />
      ) : section === 'knowledge-graph' ? (
        <KnowledgeGraphView
          nodes={data.knowledgeNodes}
          edges={data.knowledgeEdges}
          materials={data.materials}
          isPreview={isPreview}
          onSaveNode={handleSaveNode}
          onDeleteNode={handleDeleteNode}
          onSaveEdge={handleSaveEdge}
          onDeleteEdge={handleDeleteEdge}
          onStudyTopic={openTutorWithPrompt}
        />
      ) : section === 'study-rooms' ? (
        <StudyRoomsView
          uid={uid}
          displayName={profile?.displayName || (isPreview ? 'Preview Learner' : 'Learner')}
          isPreview={isPreview}
        />
      ) : section === 'analytics' ? (
        <AnalyticsView data={data} />
      ) : (
        <SettingsHelpView isPreview={isPreview} />
      )}
    </AppShell>
  );
}
