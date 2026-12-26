export type UserRole = 'student' | 'teacher' | 'institution' | 'admin';
export type AppLanguage = 'en' | 'hi';
export type TutorLanguage = 'en' | 'hi' | 'bilingual';
export type MasteryStatus = 'not_started' | 'in_progress' | 'needs_revision' | 'demonstrated';

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  language: AppLanguage;
  educationLevel?: string;
  institution?: string;
  subjects?: string[];
  learningGoals?: string;
  dailyMinutes?: number;
  examGoal?: string;
  onboardingCompleted: boolean;
  theme?: 'light' | 'dark';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudyMaterial {
  id: string;
  ownerUid: string;
  title: string;
  folder?: string;
  fileName?: string;
  fileType?: string;
  subject?: string;
  chapter?: string;
  summary?: string;
  extractedText?: string;
  concepts?: string[];
  definitions?: Array<{ term: string; definition: string }>;
  formulas?: string[];
  importantTopics?: string[];
  status: 'pending' | 'analyzed' | 'error';
  errorMessage?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TutorConversation {
  id: string;
  ownerUid: string;
  title: string;
  subject?: string;
  topic?: string;
  mode: string;
  language: TutorLanguage;
  materialId?: string;
  messageCount?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TutorMessage {
  id: string;
  ownerUid: string;
  role: 'user' | 'assistant';
  content: string;
  mode?: string;
  citations?: string[];
  createdAt?: unknown;
}

export type QuestionType = 'mcq' | 'true_false' | 'short' | 'descriptive' | 'numerical';

export interface AssessmentQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  topic: string;
  points: number;
}

export interface AssessmentEvaluation {
  questionId: string;
  awardedPoints: number;
  maxPoints: number;
  isCorrect: boolean;
  feedback: string;
}

export interface Assessment {
  id: string;
  ownerUid: string;
  title: string;
  subject: string;
  chapter?: string;
  topic?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  timeLimitMinutes?: number;
  questions: AssessmentQuestion[];
  answers?: Record<string, string>;
  score?: number;
  maxScore?: number;
  status: 'in_progress' | 'submitted' | 'evaluated';
  feedbackSummary?: string;
  materialId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TopicMastery {
  id: string;
  ownerUid: string;
  subject: string;
  chapter?: string;
  topic: string;
  masteryScore: number;
  confidence: 'low' | 'medium' | 'high';
  evidenceCount: number;
  correctCount: number;
  incorrectCount: number;
  status: MasteryStatus;
  updatedAt?: unknown;
}

export interface KnowledgeGap {
  id: string;
  ownerUid: string;
  subject: string;
  topic: string;
  reason: string;
  confidence: 'low' | 'medium' | 'high';
  evidenceCount: number;
  recommendedAction?: string;
  suggestedMaterialId?: string;
  status: 'open' | 'reviewed' | 'resolved';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface KnowledgeNode {
  id: string;
  ownerUid: string;
  label: string;
  subject: string;
  chapter?: string;
  kind: 'subject' | 'chapter' | 'topic' | 'concept';
  description?: string;
  status: MasteryStatus;
  masteryScore?: number;
  x: number;
  y: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface KnowledgeEdge {
  id: string;
  ownerUid: string;
  sourceId: string;
  targetId: string;
  relation: 'prerequisite' | 'part_of' | 'related';
  verified?: boolean;
  createdAt?: unknown;
}

export interface StudyNote {
  id: string;
  ownerUid: string;
  title: string;
  subject?: string;
  topic?: string;
  noteType?: string;
  language?: TutorLanguage;
  content: string;
  materialId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FlashcardDeck {
  id: string;
  ownerUid: string;
  title: string;
  subject: string;
  description?: string;
  cardCount: number;
  materialId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Flashcard {
  id: string;
  ownerUid: string;
  front: string;
  back: string;
  hint?: string;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  nextReviewDate?: string;
  lastResult?: 'new' | 'again' | 'hard' | 'good' | 'easy';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ExamTask {
  id: string;
  date: string;
  topic: string;
  kind: 'learn' | 'revise' | 'practice' | 'mock';
  hours: number;
  completed: boolean;
}

export interface ExamPlan {
  id: string;
  ownerUid: string;
  title: string;
  subject: string;
  examDate: string;
  dailyHours: number;
  syllabusTopics: string[];
  tasks: ExamTask[];
  progress: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LearningPathStep {
  id: string;
  topic: string;
  what: string;
  why: string;
  evidence: string;
  activity: string;
  nextStep: string;
  completed: boolean;
}

export interface LearningPath {
  id: string;
  ownerUid: string;
  title: string;
  subject: string;
  goal?: string;
  steps: LearningPathStep[];
  progress: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudySession {
  id: string;
  ownerUid: string;
  subject: string;
  activityType: string;
  durationMinutes: number;
  date: string;
  createdAt?: unknown;
}

export interface StudyRoom {
  id: string;
  title: string;
  description?: string;
  subject: string;
  topic?: string;
  ownerUid: string;
  ownerName: string;
  inviteCode: string;
  isPublic: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Classroom {
  id: string;
  name: string;
  subject: string;
  description?: string;
  teacherUid: string;
  teacherName: string;
  inviteCode: string;
  institutionId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}
