import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, safeId } from '../lib/firebase';
import type {
  Assessment,
  Classroom,
  ExamPlan,
  Flashcard,
  FlashcardDeck,
  KnowledgeEdge,
  KnowledgeGap,
  KnowledgeNode,
  LearningPath,
  StudyMaterial,
  StudyNote,
  StudyRoom,
  StudySession,
  TopicMastery,
  TutorConversation,
  TutorMessage,
} from '../types';

export interface WorkspaceSnapshot {
  materials: StudyMaterial[];
  conversations: TutorConversation[];
  assessments: Assessment[];
  topicMastery: TopicMastery[];
  knowledgeGaps: KnowledgeGap[];
  knowledgeNodes: KnowledgeNode[];
  knowledgeEdges: KnowledgeEdge[];
  notes: StudyNote[];
  decks: FlashcardDeck[];
  examPlans: ExamPlan[];
  learningPaths: LearningPath[];
  studySessions: StudySession[];
  practiceSubmissions: Array<{
    id: string;
    subject: string;
    language?: string;
    problemTitle: string;
    work: string;
    feedback?: string;
    status: string;
    createdAt?: unknown;
  }>;
  notifications: Array<{ id: string; title: string; message: string; kind?: string; read: boolean; createdAt?: unknown }>;
}

async function listUserCol<T>(uid: string, name: string, maxItems = 50): Promise<T[]> {
  const path = `users/${uid}/${name}`;
  try {
    const q = query(collection(db, 'users', uid, name), limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as T);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function loadAllWorkspaceData(uid: string): Promise<WorkspaceSnapshot> {
  const [
    materials,
    conversations,
    assessments,
    topicMastery,
    knowledgeGaps,
    knowledgeNodes,
    knowledgeEdges,
    notes,
    decks,
    examPlans,
    learningPaths,
    studySessions,
    practiceSubmissions,
    notifications,
  ] = await Promise.all([
    listUserCol<StudyMaterial>(uid, 'materials', 40),
    listUserCol<TutorConversation>(uid, 'tutorConversations', 40),
    listUserCol<Assessment>(uid, 'assessments', 40),
    listUserCol<TopicMastery>(uid, 'topicMastery', 60),
    listUserCol<KnowledgeGap>(uid, 'knowledgeGaps', 50),
    listUserCol<KnowledgeNode>(uid, 'knowledgeNodes', 80),
    listUserCol<KnowledgeEdge>(uid, 'knowledgeEdges', 120),
    listUserCol<StudyNote>(uid, 'notes', 50),
    listUserCol<FlashcardDeck>(uid, 'flashcardDecks', 40),
    listUserCol<ExamPlan>(uid, 'examPlans', 20),
    listUserCol<LearningPath>(uid, 'learningPaths', 20),
    listUserCol<StudySession>(uid, 'studySessions', 120),
    listUserCol<WorkspaceSnapshot['practiceSubmissions'][number]>(uid, 'practiceSubmissions', 40),
    listUserCol<WorkspaceSnapshot['notifications'][number]>(uid, 'notifications', 30),
  ]);

  return {
    materials,
    conversations,
    assessments,
    topicMastery,
    knowledgeGaps,
    knowledgeNodes,
    knowledgeEdges,
    notes,
    decks,
    examPlans,
    learningPaths,
    studySessions,
    practiceSubmissions,
    notifications,
  };
}

export async function saveUserDoc(uid: string, colName: string, id: string, data: Record<string, unknown>, isCreate = true) {
  const path = `users/${uid}/${colName}/${id}`;
  try {
    const ref = doc(db, 'users', uid, colName, id);
    if (isCreate) {
      await setDoc(ref, {
        ...data,
        ownerUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...data,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isCreate ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function saveUserImmutableDoc(uid: string, colName: string, id: string, data: Record<string, unknown>) {
  const path = `users/${uid}/${colName}/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, colName, id), {
      ...data,
      ownerUid: uid,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteUserDoc(uid: string, colName: string, id: string) {
  const path = `users/${uid}/${colName}/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, colName, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function loadDeckCards(uid: string, deckId: string): Promise<Flashcard[]> {
  const path = `users/${uid}/flashcardDecks/${deckId}/cards`;
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'flashcardDecks', deckId, 'cards'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as Flashcard);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveDeckCard(uid: string, deckId: string, cardId: string, data: Record<string, unknown>, isCreate = true) {
  const path = `users/${uid}/flashcardDecks/${deckId}/cards/${cardId}`;
  try {
    const ref = doc(db, 'users', uid, 'flashcardDecks', deckId, 'cards', cardId);
    if (isCreate) {
      await setDoc(ref, {
        ...data,
        ownerUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, { ...data, updatedAt: serverTimestamp() });
    }
  } catch (err) {
    handleFirestoreError(err, isCreate ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteDeckCard(uid: string, deckId: string, cardId: string) {
  const path = `users/${uid}/flashcardDecks/${deckId}/cards/${cardId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'flashcardDecks', deckId, 'cards', cardId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function loadTutorMessages(uid: string, convId: string): Promise<TutorMessage[]> {
  const path = `users/${uid}/tutorConversations/${convId}/messages`;
  try {
    const q = query(collection(db, 'users', uid, 'tutorConversations', convId, 'messages'), orderBy('createdAt', 'asc'), limit(80));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as TutorMessage);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addTutorMessage(uid: string, convId: string, role: 'user' | 'assistant', content: string, mode?: string, citations: string[] = []) {
  const msgId = safeId('msg');
  const path = `users/${uid}/tutorConversations/${convId}/messages/${msgId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'tutorConversations', convId, 'messages', msgId), {
      ownerUid: uid,
      role,
      content: content.slice(0, 16000),
      mode: (mode || 'Explain Simply').slice(0, 60),
      citations: citations.slice(0, 10),
      createdAt: serverTimestamp(),
    });
    return msgId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function upsertTopicMastery(uid: string, topicId: string, data: Omit<TopicMastery, 'id' | 'ownerUid' | 'updatedAt'>, exists: boolean) {
  const path = `users/${uid}/topicMastery/${topicId}`;
  try {
    const ref = doc(db, 'users', uid, 'topicMastery', topicId);
    if (exists) {
      await updateDoc(ref, { ...data, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, { ...data, ownerUid: uid, updatedAt: serverTimestamp() });
    }
  } catch (err) {
    handleFirestoreError(err, exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveEdge(uid: string, edgeId: string, data: Omit<KnowledgeEdge, 'id' | 'ownerUid' | 'createdAt'>) {
  const path = `users/${uid}/knowledgeEdges/${edgeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'knowledgeEdges', edgeId), {
      ...data,
      ownerUid: uid,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function exportUserJson(uid: string) {
  const snap = await loadAllWorkspaceData(uid);
  return JSON.stringify(snap, null, 2);
}

// Study Rooms
export async function listAccessibleRooms(uid: string): Promise<StudyRoom[]> {
  try {
    const pubSnap = await getDocs(query(collection(db, 'studyRooms'), where('isPublic', '==', true), limit(30)));
    const ownSnap = await getDocs(query(collection(db, 'studyRooms'), where('ownerUid', '==', uid), limit(30)));
    const map = new Map<string, StudyRoom>();
    pubSnap.docs.forEach((d) => map.set(d.id, { id: d.id, ...(d.data() as object) } as StudyRoom));
    ownSnap.docs.forEach((d) => map.set(d.id, { id: d.id, ...(d.data() as object) } as StudyRoom));
    return Array.from(map.values());
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'studyRooms');
  }
}

export async function createStudyRoom(params: {
  ownerUid: string;
  ownerName: string;
  title: string;
  description: string;
  subject: string;
  topic: string;
  isPublic: boolean;
}) {
  const roomId = safeId('room');
  const inviteCode = Math.random().toString(36).slice(2, 8).toUpperCase();
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'studyRooms', roomId), {
      title: params.title.slice(0, 160),
      description: params.description.slice(0, 800),
      subject: params.subject.slice(0, 100),
      topic: params.topic.slice(0, 140),
      ownerUid: params.ownerUid,
      ownerName: params.ownerName.slice(0, 120),
      inviteCode,
      isPublic: params.isPublic,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'studyRooms', roomId, 'members', params.ownerUid), {
      uid: params.ownerUid,
      displayName: params.ownerName.slice(0, 120),
      role: 'owner',
      joinedAt: serverTimestamp(),
    });
    await batch.commit();
    return { roomId, inviteCode };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `studyRooms/${roomId}`);
  }
}

export async function joinStudyRoom(roomId: string, uid: string, displayName: string) {
  try {
    const ref = doc(db, 'studyRooms', roomId, 'members', uid);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        uid,
        displayName: displayName.slice(0, 120),
        role: 'member',
        joinedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `studyRooms/${roomId}/members/${uid}`);
  }
}

// Teacher Classrooms
export async function listTeacherClassrooms(teacherUid: string, isAdmin: boolean): Promise<Classroom[]> {
  try {
    const q = isAdmin
      ? query(collection(db, 'classrooms'), limit(50))
      : query(collection(db, 'classrooms'), where('teacherUid', '==', teacherUid), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as Classroom);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'classrooms');
  }
}

export async function createClassroom(params: {
  teacherUid: string;
  teacherName: string;
  name: string;
  subject: string;
  description: string;
}) {
  const id = safeId('cls');
  const inviteCode = Math.random().toString(36).slice(2, 8).toUpperCase();
  try {
    await setDoc(doc(db, 'classrooms', id), {
      name: params.name.slice(0, 160),
      subject: params.subject.slice(0, 100),
      description: params.description.slice(0, 800),
      teacherUid: params.teacherUid,
      teacherName: params.teacherName.slice(0, 120),
      inviteCode,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, inviteCode };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `classrooms/${id}`);
  }
}

export async function submitSupportTicket(uid: string, category: string, subject: string, message: string) {
  const id = safeId('tkt');
  try {
    await setDoc(doc(db, 'supportTickets', id), {
      ownerUid: uid,
      category: category.slice(0, 60),
      subject: subject.slice(0, 200),
      message: message.slice(0, 4000),
      status: 'open',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `supportTickets/${id}`);
  }
}

export async function submitModerationReport(params: {
  reporterUid: string;
  roomId: string;
  messageId: string;
  reason: string;
  excerpt: string;
}) {
  const id = safeId('rep');
  try {
    await setDoc(doc(db, 'moderationReports', id), {
      reporterUid: params.reporterUid,
      roomId: params.roomId.slice(0, 128),
      messageId: params.messageId.slice(0, 128),
      reason: params.reason.slice(0, 500),
      excerpt: params.excerpt.slice(0, 800),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `moderationReports/${id}`);
  }
}
