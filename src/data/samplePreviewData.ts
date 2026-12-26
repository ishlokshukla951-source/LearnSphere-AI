import type { WorkspaceSnapshot } from './firestoreService';

export function buildSamplePreviewSnapshot(): WorkspaceSnapshot {
  const d = (daysAgo: number) => {
    const dt = new Date();
    dt.setDate(dt.getDate() - daysAgo);
    return dt.toISOString().slice(0, 10);
  };
  const future = (daysAhead: number) => {
    const dt = new Date();
    dt.setDate(dt.getDate() + daysAhead);
    return dt.toISOString().slice(0, 10);
  };

  return {
    materials: [
      {
        id: 'mat_sample_calc',
        ownerUid: 'preview',
        title: 'Calculus II — Integration Techniques',
        folder: 'Mathematics',
        fileName: 'calculus-integration.pdf',
        fileType: 'application/pdf',
        subject: 'Mathematics',
        chapter: 'Chapter 4: Techniques of Integration',
        summary: 'Covers substitution, integration by parts, trigonometric substitution, and partial fraction decomposition with worked boundary examples.',
        extractedText: 'Integration by Parts formula: ∫ u dv = u·v − ∫ v du. Choose u using the LIATE rule (Logarithmic, Inverse trig, Algebraic, Trigonometric, Exponential).',
        concepts: ['U-Substitution', 'Integration by Parts', 'LIATE Rule', 'Partial Fractions', 'Improper Integrals'],
        definitions: [
          { term: 'Integration by Parts', definition: 'Product-rule reversal technique transforming ∫ u dv into uv − ∫ v du.' },
          { term: 'LIATE Rule', definition: 'Heuristic priority order for selecting u: Logarithmic, Inverse trig, Algebraic, Trigonometric, Exponential.' },
        ],
        formulas: ['∫ u dv = uv − ∫ v du', '∫ f(g(x))g\'(x)dx = F(g(x)) + C'],
        importantTopics: ['Choosing u and dv accurately', 'Definite integral limits after substitution'],
        status: 'analyzed',
      },
      {
        id: 'mat_sample_os',
        ownerUid: 'preview',
        title: 'Operating Systems — Process Scheduling',
        folder: 'Computer Science',
        fileName: 'os-scheduling-notes.md',
        fileType: 'text/markdown',
        subject: 'Computer Science',
        chapter: 'Unit 3: CPU Scheduling',
        summary: 'Compares FCFS, SJF, Round Robin, and Priority Scheduling along turnaround time, waiting time, response time, and starvation mitigation.',
        extractedText: 'Round Robin allocates a fixed time quantum q to each ready process in FIFO order, balancing fairness and context-switch overhead.',
        concepts: ['FCFS', 'Shortest Job First', 'Round Robin', 'Turnaround Time', 'Starvation & Aging'],
        definitions: [
          { term: 'Turnaround Time', definition: 'Total time from process submission to completion (Completion − Arrival).' },
          { term: 'Aging', definition: 'Gradually increasing priority of waiting processes to prevent starvation.' },
        ],
        formulas: ['Turnaround = Completion − Arrival', 'Waiting = Turnaround − Burst'],
        importantTopics: ['Optimal time quantum selection', 'Convoy effect in FCFS'],
        status: 'analyzed',
      },
    ],
    conversations: [
      {
        id: 'conv_sample_1',
        ownerUid: 'preview',
        title: 'Integration by Parts & LIATE',
        subject: 'Mathematics',
        topic: 'Integration by Parts',
        mode: 'Step-by-Step Teaching',
        language: 'en',
        materialId: 'mat_sample_calc',
        messageCount: 2,
      },
    ],
    assessments: [
      {
        id: 'asm_sample_1',
        ownerUid: 'preview',
        title: 'Calculus Limits & Derivatives Check',
        subject: 'Mathematics',
        topic: 'Derivatives',
        difficulty: 'medium',
        timeLimitMinutes: 15,
        status: 'evaluated',
        score: 4,
        maxScore: 5,
        feedbackSummary: 'Strong understanding of chain rule and basic limits; review trigonometric derivative sign rules.',
        questions: [
          { id: 'q1', type: 'mcq', prompt: 'What is d/dx of sin(x)?', options: ['cos(x)', '-cos(x)', 'tan(x)', '-sin(x)'], correctAnswer: 'cos(x)', explanation: 'The derivative of sin(x) is cos(x).', topic: 'Derivatives', points: 1 },
          { id: 'q2', type: 'true_false', prompt: 'The derivative of a constant function is zero.', options: ['True', 'False'], correctAnswer: 'True', explanation: 'A constant has zero rate of change.', topic: 'Derivatives', points: 1 },
        ],
      },
      {
        id: 'asm_sample_2',
        ownerUid: 'preview',
        title: 'Integration Techniques Diagnostic',
        subject: 'Mathematics',
        topic: 'Integration by Parts',
        difficulty: 'medium',
        timeLimitMinutes: 20,
        status: 'evaluated',
        score: 2,
        maxScore: 5,
        feedbackSummary: 'Repeated sign and u/dv choice errors across 3 checks. Revisit LIATE selection before practicing definite integrals.',
        questions: [],
      },
    ],
    topicMastery: [
      { id: 'tm_1', ownerUid: 'preview', subject: 'Mathematics', topic: 'Limits', masteryScore: 88, confidence: 'high', evidenceCount: 6, correctCount: 5, incorrectCount: 1, status: 'demonstrated' },
      { id: 'tm_2', ownerUid: 'preview', subject: 'Mathematics', topic: 'Derivatives', masteryScore: 76, confidence: 'medium', evidenceCount: 5, correctCount: 4, incorrectCount: 1, status: 'in_progress' },
      { id: 'tm_3', ownerUid: 'preview', subject: 'Mathematics', topic: 'Integration by Parts', masteryScore: 44, confidence: 'medium', evidenceCount: 5, correctCount: 2, incorrectCount: 3, status: 'needs_revision' },
      { id: 'tm_4', ownerUid: 'preview', subject: 'Computer Science', topic: 'CPU Scheduling', masteryScore: 82, confidence: 'high', evidenceCount: 5, correctCount: 4, incorrectCount: 1, status: 'demonstrated' },
      { id: 'tm_5', ownerUid: 'preview', subject: 'Physics', topic: 'Electromagnetic Induction', masteryScore: 52, confidence: 'medium', evidenceCount: 4, correctCount: 2, incorrectCount: 2, status: 'needs_revision' },
    ],
    knowledgeGaps: [
      {
        id: 'gap_1',
        ownerUid: 'preview',
        subject: 'Mathematics',
        topic: 'Integration by Parts',
        reason: 'Repeated difficulty across 5 checks (3 missed, estimated mastery 44%).',
        confidence: 'medium',
        evidenceCount: 5,
        recommendedAction: 'Walk through 3 LIATE examples with the AI Tutor, then retake a 5-question check.',
        suggestedMaterialId: 'mat_sample_calc',
        status: 'open',
      },
      {
        id: 'gap_2',
        ownerUid: 'preview',
        subject: 'Physics',
        topic: 'Electromagnetic Induction',
        reason: 'Missed 2 out of 4 recorded checks regarding Lenz law sign conventions.',
        confidence: 'medium',
        evidenceCount: 4,
        recommendedAction: 'Generate formula & sign-convention revision notes and solve 2 numerical problems.',
        status: 'open',
      },
    ],
    knowledgeNodes: [
      { id: 'n_calc', ownerUid: 'preview', label: 'Calculus', subject: 'Mathematics', kind: 'subject', description: 'Differential and integral calculus foundations.', status: 'in_progress', masteryScore: 69, x: 300, y: 180 },
      { id: 'n_lim', ownerUid: 'preview', label: 'Limits', subject: 'Mathematics', kind: 'topic', description: 'Epsilon-delta intuition, continuity, and L’Hospital rule.', status: 'demonstrated', masteryScore: 88, x: 120, y: 90 },
      { id: 'n_der', ownerUid: 'preview', label: 'Derivatives', subject: 'Mathematics', kind: 'topic', description: 'Rates of change, product/quotient, and chain rule.', status: 'in_progress', masteryScore: 76, x: 300, y: 70 },
      { id: 'n_int', ownerUid: 'preview', label: 'Integration by Parts', subject: 'Mathematics', kind: 'topic', description: 'Product-rule reversal with LIATE selection.', status: 'needs_revision', masteryScore: 44, x: 490, y: 140 },
      { id: 'n_os', ownerUid: 'preview', label: 'CPU Scheduling', subject: 'Computer Science', kind: 'topic', description: 'FCFS, SJF, Round Robin, and starvation prevention.', status: 'demonstrated', masteryScore: 82, x: 130, y: 265 },
      { id: 'n_em', ownerUid: 'preview', label: 'EM Induction', subject: 'Physics', kind: 'topic', description: 'Faraday and Lenz law applications.', status: 'needs_revision', masteryScore: 52, x: 470, y: 265 },
    ],
    knowledgeEdges: [
      { id: 'e1', ownerUid: 'preview', sourceId: 'n_lim', targetId: 'n_der', relation: 'prerequisite', verified: true },
      { id: 'e2', ownerUid: 'preview', sourceId: 'n_der', targetId: 'n_int', relation: 'prerequisite', verified: true },
      { id: 'e3', ownerUid: 'preview', sourceId: 'n_calc', targetId: 'n_lim', relation: 'part_of', verified: true },
      { id: 'e4', ownerUid: 'preview', sourceId: 'n_calc', targetId: 'n_der', relation: 'part_of', verified: true },
      { id: 'e5', ownerUid: 'preview', sourceId: 'n_calc', targetId: 'n_int', relation: 'part_of', verified: false },
    ],
    notes: [
      {
        id: 'note_1',
        ownerUid: 'preview',
        title: 'Integration by Parts — Formula Sheet',
        subject: 'Mathematics',
        topic: 'Integration by Parts',
        noteType: 'Formula sheet',
        language: 'en',
        content: '# Integration by Parts\n\n**Formula:** `∫ u dv = u·v − ∫ v du`\n\n## LIATE Selection Priority\n1. **L** — Logarithmic (`ln x`)\n2. **I** — Inverse Trigonometric (`arctan x`)\n3. **A** — Algebraic (`x²`, `3x`)\n4. **T** — Trigonometric (`sin x`, `cos x`)\n5. **E** — Exponential (`eˣ`)\n\n## Quick Check\nAlways differentiate `u` and integrate `dv` — double-check negative signs on trigonometric integrals.',
        materialId: 'mat_sample_calc',
      },
    ],
    decks: [
      {
        id: 'deck_1',
        ownerUid: 'preview',
        title: 'Calculus Core Identities',
        subject: 'Mathematics',
        description: 'Key derivatives and integration rules for semester revision.',
        cardCount: 3,
      },
    ],
    examPlans: [
      {
        id: 'plan_1',
        ownerUid: 'preview',
        title: 'Semester Mid-Term Prep',
        subject: 'Mathematics',
        examDate: future(12),
        dailyHours: 2,
        syllabusTopics: ['Limits & Continuity', 'Chain Rule', 'Integration by Parts', 'Definite Integrals'],
        progress: 25,
        tasks: [
          { id: 't1', date: d(0), topic: 'Limits & Continuity', kind: 'revise', hours: 1, completed: true },
          { id: 't2', date: future(1), topic: 'Integration by Parts', kind: 'learn', hours: 1.5, completed: false },
          { id: 't3', date: future(3), topic: 'Chain Rule', kind: 'practice', hours: 1, completed: false },
          { id: 't4', date: future(10), topic: 'Full Syllabus Mock Assessment', kind: 'mock', hours: 2, completed: false },
        ],
      },
    ],
    learningPaths: [
      {
        id: 'lp_1',
        ownerUid: 'preview',
        title: 'Calculus Mastery Path',
        subject: 'Mathematics',
        goal: 'Move Integration by Parts above 80% mastery before mid-terms.',
        progress: 33,
        steps: [
          { id: 's1', topic: 'Limits', what: 'Verify limit laws.', why: 'Prerequisite foundation.', evidence: '6 checks · 88% mastery', activity: 'Quick spaced review', nextStep: 'Advance to derivatives.', completed: true },
          { id: 's2', topic: 'Integration by Parts', what: 'Resolve LIATE selection & sign errors.', why: 'Repeated errors across recent checks.', evidence: '5 checks · 44% mastery', activity: 'AI Tutor step-by-step walkthrough', nextStep: 'Take 5-question diagnostic.', completed: false },
          { id: 's3', topic: 'Definite Integrals', what: 'Practice boundary substitution.', why: 'Builds directly on integration techniques.', evidence: 'Upcoming syllabus unit', activity: 'Solve 4 practice lab problems', nextStep: 'Run full mock assessment.', completed: false },
        ],
      },
    ],
    studySessions: [
      { id: 'ss1', ownerUid: 'preview', subject: 'Mathematics', activityType: 'Tutor', durationMinutes: 45, date: d(6) },
      { id: 'ss2', ownerUid: 'preview', subject: 'Computer Science', activityType: 'Notes', durationMinutes: 55, date: d(5) },
      { id: 'ss3', ownerUid: 'preview', subject: 'Mathematics', activityType: 'Assessment', durationMinutes: 35, date: d(3) },
      { id: 'ss4', ownerUid: 'preview', subject: 'Physics', activityType: 'Flashcards', durationMinutes: 40, date: d(2) },
      { id: 'ss5', ownerUid: 'preview', subject: 'Mathematics', activityType: 'Practice', durationMinutes: 60, date: d(1) },
      { id: 'ss6', ownerUid: 'preview', subject: 'Computer Science', activityType: 'Tutor', durationMinutes: 30, date: d(0) },
    ],
    practiceSubmissions: [],
    notifications: [
      { id: 'n1', title: 'Sample Preview Mode', message: 'You are viewing local sample curriculum. Sign in with Google to save your own live progress.', kind: 'info', read: false },
    ],
  };
}
