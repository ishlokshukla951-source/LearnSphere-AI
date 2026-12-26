import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Brain,
  CalendarDays,
  Check,
  ChevronDown,
  Code2,
  FileText,
  Globe2,
  GraduationCap,
  Layers,
  Menu,
  MessageSquare,
  Mic,
  Moon,
  Network,
  Play,
  Sun,
  Target,
  Users,
  X,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BrandLogo } from './BrandLogo';
import { useTheme } from '../contexts/ThemeContext';
import {
  AnimatedAccordionItem,
  AnimatedCounter,
  GlowBorder,
  LetterGridReveal,
  MagneticButton,
  MOTION_TOKENS,
  ParallaxElement,
  ScrollProgressBar,
  ScrollReveal,
  SpotlightCard,
  SpotlightContainer,
  TextReveal,
} from './motion/MotionSystem';

interface Props {
  onNavigate: (path: string) => void;
  isAuthenticated: boolean;
}

const PREVIEW_PROGRESS = [
  { label: 'Week 1', mastery: 38 },
  { label: 'Week 2', mastery: 46 },
  { label: 'Week 3', mastery: 54 },
  { label: 'Week 4', mastery: 61 },
  { label: 'Week 5', mastery: 72 },
  { label: 'Week 6', mastery: 78 },
];

type FeatureCategory = 'all' | 'intelligence' | 'study' | 'collab';

interface FeatureModule {
  num: string;
  title: string;
  desc: string;
  detail: string;
  benefits: string[];
  outcome: string;
  category: Exclude<FeatureCategory, 'all'>;
  icon: typeof Brain;
}

const ALL_FEATURES: FeatureModule[] = [
  {
    num: '01',
    title: 'AI Learning DNA',
    desc: 'Editable learning profile shaped by your goals, language, time budget, and real assessment history.',
    detail: 'Adapts continuously from recorded study sessions, assessment accuracy, and your explicit targets without making unsupported personality assumptions.',
    benefits: ['Editable daily study budget', 'Strength & revision topic breakdowns', 'Multi-session history tracking'],
    outcome: 'Every recommendation reflects real evidence.',
    category: 'intelligence',
    icon: Brain,
  },
  {
    num: '02',
    title: 'Smart Study Material Analyzer',
    desc: 'Upload PDFs or notes to extract text (with OCR support), concepts, definitions, formulas, and outlines.',
    detail: 'Organizes lecture slides and syllabus documents into structured concepts, term glossaries, and equations ready for grounded tutoring.',
    benefits: ['Native PDF & Markdown ingestion', 'Automatic formula & definition extraction', 'Folder grouping & instant search'],
    outcome: 'Turns raw handouts into searchable study context.',
    category: 'study',
    icon: FileText,
  },
  {
    num: '03',
    title: 'AI Personal Tutor',
    desc: 'Context-aware tutor with six pedagogy modes grounded directly in your uploaded study materials.',
    detail: 'Switch between Explain Simply, Deep Concept, Step-by-Step, Practice With Me, Exam Revision, and Doubt Solver while keeping citations strictly anchored.',
    benefits: ['Zero fabricated citations', 'Attached material grounding', 'Persistent threaded conversations'],
    outcome: 'Clear explanations tailored to your pace.',
    category: 'study',
    icon: MessageSquare,
  },
  {
    num: '04',
    title: 'Adaptive Assessment Engine',
    desc: 'MCQ, true/false, numerical, short, and descriptive checks with rubric-based AI evaluation.',
    detail: 'Combines deterministic objective scoring (including numerical tolerance) with structured rubric feedback for open-ended reasoning.',
    benefits: ['5 question formats in one check', 'Optional countdown timer', 'Updates topic mastery automatically'],
    outcome: 'Turns every quiz into actionable evidence.',
    category: 'intelligence',
    icon: Target,
  },
  {
    num: '05',
    title: 'Knowledge Gap Detector',
    desc: 'Flags repeated difficulties across multiple checks — never from a single wrong answer.',
    detail: 'Protects learners from false positives by requiring at least two pieces of evidence before surfacing a concept for targeted revision.',
    benefits: ['Multi-evidence confidence scoring', 'Direct handoff to AI Tutor', 'Track open, reviewed & resolved states'],
    outcome: 'Focus revision time where it matters most.',
    category: 'intelligence',
    icon: BarChart3,
  },
  {
    num: '06',
    title: 'AI Knowledge Graph',
    desc: 'Interactive pan-and-zoom map of subjects, prerequisites, dependencies, and topic mastery states.',
    detail: 'Visualize how foundational concepts unlock advanced units, inspect prerequisite chains, and edit AI-suggested links freely.',
    benefits: ['Pan, zoom & inspect any node', 'Color-coded mastery status rings', 'Generate concept maps from materials'],
    outcome: 'See the structure of your entire syllabus.',
    category: 'intelligence',
    icon: Network,
  },
  {
    num: '07',
    title: 'Intelligent Notes Generator',
    desc: 'Creates chapter notes, formula sheets, summaries, and Q&A notes you can edit and export.',
    detail: 'Choose from 9 academic note formats, edit every word inline, translate cleanly to Hindi while preserving equations, and export Markdown.',
    benefits: ['9 structured note formats', 'EN/HI notation-safe translation', 'One-click Markdown (.md) export'],
    outcome: 'Clean revision sheets in seconds.',
    category: 'study',
    icon: BookOpen,
  },
  {
    num: '08',
    title: 'Smart Exam Preparation Planner',
    desc: 'Generates balanced daily schedules, revision blocks, and mock checks around your exam date.',
    detail: 'Distributes learn, practice, revise, and final mock sessions deterministically across your available daily hours.',
    benefits: ['List & calendar views', 'Inline completion & rescheduling', 'Automatic progress calculation'],
    outcome: 'Calm, structured countdown to exam day.',
    category: 'study',
    icon: CalendarDays,
  },
  {
    num: '09',
    title: 'AI Flashcard Generator',
    desc: 'Builds flip decks from topics or documents using SM-2 spaced repetition review scheduling.',
    detail: 'Rate recall difficulty (Needs Review, Hard, Good, Easy) to compute optimal next review intervals using the proven SM-2 algorithm.',
    benefits: ['Smooth 3D card flip interaction', 'Custom card creation & shuffle', 'Persistent SM-2 ease & intervals'],
    outcome: 'Long-term retention with less cramming.',
    category: 'study',
    icon: Layers,
  },
  {
    num: '10',
    title: 'Interactive Practice Lab',
    desc: 'Practice programming, math, and science with step-by-step hints, solutions, and code review.',
    detail: 'Explicitly runs in safe static Practice Mode — offering progressive hints, complexity notes, and worked derivations without executing untrusted code.',
    benefits: ['Math, logic, physics & coding presets', 'Progressive hints before solutions', 'Saved submission history'],
    outcome: 'Strengthen problem solving safely.',
    category: 'study',
    icon: Code2,
  },
  {
    num: '11',
    title: 'Learning Intelligence Dashboard',
    desc: 'Charts comparing actual assessment scores against estimated topic mastery and study time.',
    detail: 'Clean analytical visuals with subject/date filters, 12-week consistency heatmaps, CSV export, and clear separation of measured vs estimated data.',
    benefits: ['Line, bar, donut & heatmap views', 'Measured vs estimated metric clarity', 'Downloadable CSV reports'],
    outcome: 'Honest visibility into learning momentum.',
    category: 'intelligence',
    icon: BarChart3,
  },
  {
    num: '12',
    title: 'Voice-Based AI Tutor',
    desc: 'Speech-to-text input and spoken playback via browser speech APIs, with reliable typed fallback.',
    detail: 'Ask questions aloud with real-time animated voice feedback, listen to spoken tutor responses, or fall back effortlessly to typing.',
    benefits: ['Browser Web Speech API support', 'Play/stop spoken playback', 'Graceful fallback when mic is off'],
    outcome: 'Hands-free concept revision anywhere.',
    category: 'study',
    icon: Mic,
  },
  {
    num: '13',
    title: 'Multilingual Learning Assistant',
    desc: 'Switch smoothly between English, Hindi, and bilingual explanations while preserving formulas.',
    detail: 'Learn complex STEM concepts comfortably in English, Hindi (Devanagari), or side-by-side bilingual explanations without losing technical precision.',
    benefits: ['English, Hindi & bilingual modes', 'Preserves equations & notation', 'Persisted language preference'],
    outcome: 'Deeper clarity in your preferred language.',
    category: 'collab',
    icon: Globe2,
  },
  {
    num: '14',
    title: 'Collaborative Study Rooms',
    desc: 'Create or join topic rooms with real-time chat, shared resources, group quizzes, and moderation.',
    detail: 'Share invite codes with peers for live discussions, collaborative notes, and built-in content flagging routed to the admin moderation queue.',
    benefits: ['Real-time room messaging', 'Shared notes & quiz prompts', 'Participant moderation reporting'],
    outcome: 'Focused peer learning with guardrails.',
    category: 'collab',
    icon: Users,
  },
  {
    num: '15',
    title: 'Teacher & Institution Portals',
    desc: 'Manage classrooms, invite students, publish assignments, and review authorized analytics.',
    detail: 'Dedicated role-protected dashboards give educators classroom invite codes and cohort overviews while keeping private student notes isolated.',
    benefits: ['Classroom invite codes & rosters', 'Assignment publishing & tracking', 'Strict role-based database rules'],
    outcome: 'Institutional insight that respects privacy.',
    category: 'collab',
    icon: GraduationCap,
  },
];

const CHALLENGES = [
  { title: 'Not knowing what to study next', detail: 'Adaptive paths rank topics by evidence and prerequisites.' },
  { title: 'Missing hidden knowledge gaps', detail: 'Multi-evidence checks surface repeated concept errors early.' },
  { title: 'Unstructured exam preparation', detail: 'Timetables balance learning, revision, and mock checks.' },
  { title: 'Scattered study resources', detail: 'Uploaded PDFs and notes power tutoring, quizzes, and cards.' },
  { title: 'Unclear real progress', detail: 'Separate actual quiz scores from evolving mastery estimates.' },
];

const FAQS = [
  {
    q: 'Does Learn Sphere AI invent citations or fabricate quiz results?',
    a: 'No. Every tutor answer cites uploaded materials only when attached, and mastery estimates are derived from your actual saved assessments and practice records.',
  },
  {
    q: 'How does the Knowledge Gap Detector avoid false positives?',
    a: 'A single wrong answer never triggers a gap. Our deterministic engine requires at least two pieces of evidence showing repeated difficulty before flagging a topic for revision.',
  },
  {
    q: 'Can I study in Hindi or switch between English and Hindi?',
    a: 'Yes. The AI tutor, notes generator, flashcards, assessments, and translation helper support English, Hindi (Devanagari), and bilingual explanations while keeping scientific terms and formulas intact.',
  },
  {
    q: 'How do Voice Tutor features work if my browser denies microphone access?',
    a: 'Speech input uses the browser Web Speech API when available and degrades gracefully to standard typed input so the workspace stays fully usable.',
  },
  {
    q: 'Is my study data private from other students and teachers?',
    a: 'Yes. Personal study records, emails, materials, and tutor conversations are strictly isolated per user account with database security rules.',
  },
];

const SAMPLE_GRAPH_NODES = [
  { id: 'calc', label: 'Calculus', x: 160, y: 120, status: 'demonstrated', note: 'Core hub · 88% est. mastery across 6 checks' },
  { id: 'lim', label: 'Limits', x: 65, y: 55, status: 'demonstrated', note: 'Prerequisite verified · strong foundation' },
  { id: 'der', label: 'Derivatives', x: 255, y: 55, status: 'in_progress', note: 'Chain rule solid · review trig signs' },
  { id: 'int', label: 'Integrals', x: 255, y: 185, status: 'needs_revision', note: '3 repeated errors · practice LIATE selection' },
  { id: 'series', label: 'Series', x: 65, y: 185, status: 'not_started', note: 'Unlocked after Integrals assessment' },
];

export function LandingPage({ onNavigate, isAuthenticated }: Props) {
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [featureCat, setFeatureCat] = useState<FeatureCategory>('all');
  const [activeFeatureNum, setActiveFeatureNum] = useState('01');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [selectedNode, setSelectedNode] = useState('int');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const visibleFeatures =
    featureCat === 'all' ? ALL_FEATURES : ALL_FEATURES.filter((f) => f.category === featureCat);

  const selectedFeature =
    visibleFeatures.find((f) => f.num === activeFeatureNum) || visibleFeatures[0];

  const activeNodeInfo = SAMPLE_GRAPH_NODES.find((n) => n.id === selectedNode) || SAMPLE_GRAPH_NODES[0];

  const primaryAction = () => onNavigate(isAuthenticated ? '/app' : '/signup');

  const navLinks = [
    ['#features', 'Features'],
    ['#how-it-works', 'How It Works'],
    ['#solutions', 'Solutions'],
    ['#pricing', 'Pricing'],
    ['#about', 'About'],
  ] as const;

  return (
    <div className="min-h-screen bg-[#F7F8FC] dark:bg-[#111329] text-[#17172A] dark:text-[#F1F3FA]">
      <ScrollProgressBar />

      {/* Sticky 3-Zone Header with smooth scroll elevation */}
      <motion.header
        initial={{ y: -12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4, ease: MOTION_TOKENS.ease }}
        className={`sticky top-0 z-40 border-b transition-[border-color,box-shadow] duration-200 ${
          scrolled
            ? 'bg-white/95 dark:bg-[#111329]/94 backdrop-blur-xl border-[#E8E9F1] dark:border-[#262A4C] shadow-[0_6px_28px_-18px_rgba(23,23,42,0.18)]'
            : 'bg-[#F7F8FC]/90 dark:bg-[#111329]/88 backdrop-blur-md border-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="group flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <span className="transition-transform duration-300 group-hover:rotate-6">
              <BrandLogo size={28} />
            </span>
            <span className="font-display font-bold text-base tracking-tight text-[#17172A] dark:text-[#F1F3FA]">
              Learn Sphere AI
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#73758B] dark:text-[#9BA0C2]">
            {navLinks.map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="relative py-1 hover:text-[#17172A] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[2px] after:w-0 after:bg-gradient-to-r after:from-[#6257E8] after:to-[#22BED1] after:transition-all after:duration-250 hover:after:w-full"
              >
                {label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#73758B] dark:text-[#9BA0C2] hover:bg-[#E8E9F1]/70 dark:hover:bg-[#1E2244] transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <MagneticButton
              type="button"
              onClick={primaryAction}
              className="px-4 py-2 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] text-white text-sm font-semibold shadow-[0_8px_22px_-12px_rgba(98,87,232,0.75)] whitespace-nowrap shrink-0"
            >
              {isAuthenticated ? 'Open Workspace' : 'Get Started'}
            </MagneticButton>
            <button
              type="button"
              aria-label="Toggle menu"
              onClick={() => setMenuOpen((o) => !o)}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#17172A] dark:text-[#F1F3FA]"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: MOTION_TOKENS.ease }}
              className="md:hidden overflow-hidden border-t border-[#E8E9F1] dark:border-[#262A4C] bg-white dark:bg-[#151836]"
            >
              <div className="px-4 py-4 space-y-2">
                {navLinks.map(([href, label]) => (
                  <a
                    key={href}
                    href={href}
                    onClick={() => setMenuOpen(false)}
                    className="block py-2 text-sm font-medium text-[#17172A] dark:text-[#F1F3FA]"
                  >
                    {label}
                  </a>
                ))}
                <div className="pt-2 border-t border-[#E8E9F1] dark:border-[#262A4C] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => { setMenuOpen(false); onNavigate('/login'); }}
                    className="text-sm font-medium text-[#6257E8] dark:text-[#A792FF]"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="text-xs text-[#73758B] dark:text-[#9BA0C2]"
                  >
                    {theme === 'dark' ? 'Light theme' : 'Dark theme'}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

      {/* Cinematic Spotlight Hero Section */}
      <SpotlightContainer
        intensity={0.16}
        className="border-b border-[#E8E9F1] dark:border-[#262A4C]"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center opacity-40 dark:opacity-14 pointer-events-none"
          style={{ backgroundImage: 'url(/src/assets/images/hero_abstract_mesh_1798275719466.jpg)' }}
        />
        <div aria-hidden="true" className="absolute inset-0 bg-grid-pattern opacity-70 pointer-events-none" />
        {/* Restrained ambient light fields */}
        <div
          aria-hidden="true"
          className="animate-ambient-drift pointer-events-none absolute -top-24 -left-20 w-[440px] h-[440px] rounded-full bg-[#6257E8]/18 dark:bg-[#6257E8]/26 blur-[110px]"
        />
        <div
          aria-hidden="true"
          className="animate-ambient-drift pointer-events-none absolute -bottom-24 right-0 w-[380px] h-[380px] rounded-full bg-[#22BED1]/15 dark:bg-[#22BED1]/20 blur-[110px]"
          style={{ animationDelay: '-6s' }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: MOTION_TOKENS.ease }}
                className="text-xs font-semibold tracking-wide text-[#6257E8] dark:text-[#A792FF]"
              >
                Adaptive AI Education Platform · English &amp; Hindi
              </motion.p>

              <LetterGridReveal
                as="h1"
                immediate
                text="Your Learning Journey, Powered by Intelligence."
                highlightWords={['Intelligence.']}
                className="font-display font-extrabold text-[clamp(2.35rem,4.3vw,3.75rem)] leading-[1.06] tracking-[-0.025em] text-balance text-[#17172A] dark:text-[#F1F3FA]"
              />

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.35, ease: MOTION_TOKENS.ease }}
                className="text-base sm:text-lg text-[#55586E] dark:text-[#B8BCE0] max-w-xl leading-relaxed"
              >
                An adaptive AI learning platform that understands your progress, identifies knowledge gaps, and builds a personalized path to mastering every concept.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.48, ease: MOTION_TOKENS.ease }}
                className="flex flex-wrap items-center gap-3 pt-1"
              >
                <MagneticButton
                  type="button"
                  onClick={primaryAction}
                  className="group inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] text-white text-sm font-semibold shadow-[0_12px_28px_-12px_rgba(98,87,232,0.8)] whitespace-nowrap"
                >
                  Start Learning
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </MagneticButton>
                <MagneticButton
                  type="button"
                  onClick={() => onNavigate('/preview')}
                  className="group inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white/95 dark:bg-[#171B3B] dark:hover:bg-[#1F244A] border border-[#E8E9F1] dark:border-[#2C3159] hover:border-[#6257E8]/55 dark:hover:border-[#9278FF]/60 text-[#17172A] dark:text-[#F1F3FA] text-sm font-semibold whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 text-[#6257E8] dark:text-[#9278FF] transition-transform duration-200 group-hover:scale-110" />
                  Explore Platform
                </MagneticButton>
              </motion.div>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.62 }}
                className="text-xs text-[#73758B] dark:text-[#9BA0C2]"
              >
                Learn Smarter. Understand Deeper. Achieve More.
                {!isAuthenticated && (
                  <>
                    {' · '}
                    <button
                      type="button"
                      onClick={() => onNavigate('/login')}
                      className="font-semibold text-[#6257E8] dark:text-[#A792FF] hover:underline"
                    >
                      Sign In
                    </button>
                  </>
                )}
              </motion.p>
            </div>

            {/* Right Column: Illuminated 3D-Tilt Workspace Preview */}
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.25, ease: MOTION_TOKENS.ease }}
              className="lg:col-span-6 flex items-center relative"
            >
              <ParallaxElement offset={16} className="w-full">
                <GlowBorder>
                  <SpotlightCard tilt className="border-0 rounded-[17px]" contentClassName="p-5 sm:p-6 flex flex-col justify-between gap-5">
                    <div className="flex items-center justify-between gap-4 border-b border-[#E8E9F1] dark:border-[#262A4C] pb-3">
                      <div>
                        <p className="text-sm font-display font-bold text-[#17172A] dark:text-[#F1F3FA]">
                          Student Workspace Preview
                        </p>
                        <p className="text-xs text-[#73758B] dark:text-[#9BA0C2]">
                          Illustrative sample view · Live data appears after sign-in
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('/preview')}
                        className="text-xs font-semibold text-[#6257E8] dark:text-[#A792FF] hover:underline whitespace-nowrap shrink-0"
                      >
                        Open Sandbox
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-3 text-left">
                      <div className="rounded-xl bg-[#F0EDFF]/75 dark:bg-[#1E204A] p-3.5 transition-transform duration-200 hover:-translate-y-0.5">
                        <p className="text-xs text-[#55586E] dark:text-[#B8BCE0]">Estimated mastery</p>
                        <p className="font-display font-bold text-2xl text-[#6257E8] dark:text-[#B4A7FF] mt-1">
                          <AnimatedCounter value={78} suffix="%" />
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#EBF3FF]/85 dark:bg-[#18294A] p-3.5 transition-transform duration-200 hover:-translate-y-0.5">
                        <p className="text-xs text-[#55586E] dark:text-[#B8BCE0]">Active subjects</p>
                        <p className="font-display font-bold text-2xl text-[#17172A] dark:text-[#F1F3FA] mt-1">
                          <AnimatedCounter value={4} />
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#F7F8FC] dark:bg-[#111329] border border-[#E8E9F1] dark:border-[#262A4C] p-3.5 transition-transform duration-200 hover:-translate-y-0.5">
                        <p className="text-xs text-[#55586E] dark:text-[#B8BCE0]">Open gaps</p>
                        <p className="font-display font-bold text-2xl text-[#E65B68] mt-1">
                          <AnimatedCounter value={2} />
                        </p>
                      </div>
                    </div>

                    <div className="h-44 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={PREVIEW_PROGRESS} margin={{ top: 8, right: 12, left: -24, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#262A4C' : '#E8E9F1'} />
                          <XAxis dataKey="label" tick={{ fontSize: 11, fill: theme === 'dark' ? '#9BA0C2' : '#73758B' }} axisLine={false} tickLine={false} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: theme === 'dark' ? '#9BA0C2' : '#73758B' }} axisLine={false} tickLine={false} />
                          <Tooltip
                            contentStyle={{
                              borderRadius: '10px',
                              border: `1px solid ${theme === 'dark' ? '#262A4C' : '#E8E9F1'}`,
                              backgroundColor: theme === 'dark' ? '#171B3B' : '#FFFFFF',
                              fontSize: '12px',
                            }}
                          />
                          <Line
                            type="monotone"
                            dataKey="mastery"
                            name="Mastery %"
                            stroke="#6257E8"
                            strokeWidth={2.5}
                            dot={{ r: 3.5, fill: '#6257E8' }}
                            activeDot={{ r: 6, fill: '#22BED1' }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E8E9F1] dark:border-[#262A4C] text-xs">
                      <span className="text-[#55586E] dark:text-[#B8BCE0]">
                        Next recommended: <strong className="text-[#17172A] dark:text-[#F1F3FA]">Integration by Parts</strong>
                      </span>
                      <span className="text-[#73758B] dark:text-[#9BA0C2]">20 min practice · Evidence-backed</span>
                    </div>
                  </SpotlightCard>
                </GlowBorder>
              </ParallaxElement>
            </motion.div>
          </div>

          {/* 4-column spotlight summary strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-14">
            {[
              { value: <AnimatedCounter value={15} />, label: 'Integrated adaptive modules' },
              { value: 'EN · HI', label: 'Bilingual tutoring & notes' },
              { value: 'SM-2', label: 'Spaced-repetition flashcards' },
              { value: <AnimatedCounter value={4} />, label: 'Role portals (Student to Admin)' },
            ].map((item, idx) => (
              <ScrollReveal key={item.label} delay={idx * 0.06} y={12}>
                <SpotlightCard className="h-full px-5 py-4 bg-white/92 dark:bg-[#171B3B]/90">
                  <p className="font-display font-bold text-xl tabular-nums text-[#17172A] dark:text-[#F1F3FA]">
                    {item.value}
                  </p>
                  <p className="text-xs text-[#73758B] dark:text-[#9BA0C2] mt-1">{item.label}</p>
                </SpotlightCard>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </SpotlightContainer>

      {/* Challenges Strip with Letter-Grid Headline */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-24">
        <div className="max-w-2xl mb-12 space-y-3">
          <LetterGridReveal
            text="Learn Smarter. Understand Deeper."
            highlightWords={['Deeper.']}
            className="font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.02em] text-balance"
          />
          <TextReveal delay={0.12}>
            <p className="text-sm sm:text-base text-[#73758B] dark:text-[#9BA0C2]">
              Static courses hand everyone the same chapter list. Learn Sphere AI adapts to what your evidence actually shows.
            </p>
          </TextReveal>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {CHALLENGES.map((item, idx) => (
            <ScrollReveal key={item.title} delay={idx * 0.05} y={16}>
              <SpotlightCard className="h-full" contentClassName="p-5 flex flex-col gap-2">
                <span className="font-mono text-xs font-semibold text-[#6257E8] dark:text-[#A792FF] tabular-nums">
                  0{idx + 1}
                </span>
                <h3 className="font-display font-semibold text-sm text-[#17172A] dark:text-[#F1F3FA] leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs text-[#73758B] dark:text-[#9BA0C2] leading-relaxed">{item.detail}</p>
              </SpotlightCard>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Interactive Expanding 15-Module Feature Explorer */}
      <SpotlightContainer
        intensity={0.1}
        className="border-y border-[#E8E9F1] dark:border-[#262A4C] bg-white dark:bg-[#0D0F23]"
      >
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <TextReveal>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-balance">
                  Fifteen connected modules, one coherent workspace
                </h2>
              </TextReveal>
              <TextReveal delay={0.08}>
                <p className="text-sm sm:text-base text-[#73758B] dark:text-[#9BA0C2] mt-2">
                  Select any module below to expand its capabilities, benefits, and live workflow.
                </p>
              </TextReveal>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F7F8FC] dark:bg-[#171B3B] border border-[#E8E9F1] dark:border-[#262A4C] self-start overflow-x-auto">
              {[
                { id: 'all' as const, label: 'All 15' },
                { id: 'intelligence' as const, label: 'Intelligence' },
                { id: 'study' as const, label: 'Study Tools' },
                { id: 'collab' as const, label: 'Collaboration' },
              ].map((tab) => {
                const active = featureCat === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setFeatureCat(tab.id);
                      const nextList = tab.id === 'all' ? ALL_FEATURES : ALL_FEATURES.filter((f) => f.category === tab.id);
                      if (!nextList.some((f) => f.num === activeFeatureNum) && nextList[0]) {
                        setActiveFeatureNum(nextList[0].num);
                      }
                    }}
                    className={`relative px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'text-[#17172A] dark:text-white'
                        : 'text-[#73758B] dark:text-[#9BA0C2] hover:text-[#17172A] dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="feature-tab-active"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-white dark:bg-[#252A54] shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Expanded Selected Module Showcase Panel */}
          {selectedFeature && (
            <div className="mb-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedFeature.num}
                  initial={{ opacity: 0, y: 12, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.99 }}
                  transition={{ duration: 0.3, ease: MOTION_TOKENS.ease }}
                >
                  <GlowBorder>
                    <SpotlightCard className="border-0 rounded-[17px]" contentClassName="p-6 sm:p-8 grid lg:grid-cols-12 gap-6 items-center">
                      <div className="lg:col-span-7 space-y-3">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#6257E8] to-[#9278FF] text-white flex items-center justify-center shrink-0">
                            <selectedFeature.icon className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-mono text-xs text-[#6257E8] dark:text-[#A792FF]">
                              Module {selectedFeature.num} · {selectedFeature.category}
                            </p>
                            <h3 className="font-display font-bold text-xl text-[#17172A] dark:text-[#F1F3FA]">
                              {selectedFeature.title}
                            </h3>
                          </div>
                        </div>
                        <p className="text-sm sm:text-base text-[#55586E] dark:text-[#B8BCE0] leading-relaxed">
                          {selectedFeature.detail}
                        </p>
                        <p className="text-xs font-medium text-[#22BED1]">
                          Outcome: {selectedFeature.outcome}
                        </p>
                      </div>

                      <div className="lg:col-span-5 flex flex-col justify-between gap-4 rounded-xl bg-[#F7F8FC] dark:bg-[#111329] border border-[#E8E9F1] dark:border-[#262A4C] p-5">
                        <ul className="space-y-2.5 text-sm text-[#17172A] dark:text-[#E5E8F8]">
                          {selectedFeature.benefits.map((b) => (
                            <li key={b} className="flex items-start gap-2.5">
                              <Check className="w-4 h-4 mt-0.5 text-[#20A66A] shrink-0" />
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                        <MagneticButton
                          type="button"
                          onClick={() => onNavigate('/preview')}
                          className="group w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] text-white text-xs font-semibold"
                        >
                          Explore in Interactive Sandbox
                          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                        </MagneticButton>
                      </div>
                    </SpotlightCard>
                  </GlowBorder>
                </motion.div>
              </AnimatePresence>
            </div>
          )}

          {/* Expanding Grid of 15 Modules */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleFeatures.map((feat, idx) => {
              const Icon = feat.icon;
              const isSelected = feat.num === selectedFeature?.num;
              return (
                <ScrollReveal key={feat.num} delay={(idx % 6) * 0.04} y={12}>
                  <SpotlightCard
                    onClick={() => setActiveFeatureNum(feat.num)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveFeatureNum(feat.num);
                      }
                    }}
                    className={`h-full p-5 text-left cursor-pointer ${
                      isSelected
                        ? 'border-[#6257E8] dark:border-[#9278FF] bg-[#F0EDFF]/55 dark:bg-[#1B1E44]'
                        : ''
                    }`}
                  >
                    <div className="flex gap-3.5 items-start">
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-[#6257E8] text-white'
                            : 'bg-[#F0EDFF] dark:bg-[#1F2246] text-[#6257E8] dark:text-[#B4A7FF]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <h3 className="font-display font-semibold text-sm text-[#17172A] dark:text-[#F1F3FA]">
                          {feat.num}. {feat.title}
                        </h3>
                        <p className="text-xs leading-relaxed text-[#73758B] dark:text-[#9BA0C2]">
                          {feat.desc}
                        </p>
                      </div>
                    </div>
                  </SpotlightCard>
                </ScrollReveal>
              );
            })}
          </div>
        </section>
      </SpotlightContainer>

      {/* How It Works & Animated Knowledge Graph Showcase */}
      <SpotlightContainer intensity={0.11} className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-24">
        <section id="how-it-works" className="grid lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 space-y-6">
            <div>
              <LetterGridReveal
                text="Your Knowledge. Your Learning Path."
                highlightWords={['Learning', 'Path.']}
                className="font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.02em] text-balance"
              />
              <TextReveal delay={0.1}>
                <p className="text-sm sm:text-base text-[#73758B] dark:text-[#9BA0C2] mt-3">
                  Deterministic scoring combines with structured AI guidance to recommend your next best action — with full transparency into why.
                </p>
              </TextReveal>
            </div>
            <ol className="space-y-4">
              {[
                { step: '01', title: 'Collect real learning evidence', body: 'Assessments, practice attempts, flashcards, and uploaded course materials populate your record.' },
                { step: '02', title: 'Verify conceptual gaps', body: 'Repeated difficulties across at least two checks flag topics needing revision rather than single slips.' },
                { step: '03', title: 'Trace prerequisite dependencies', body: 'The knowledge graph maps which foundational topics unlock harder chapters.' },
                { step: '04', title: 'Recommend explainable actions', body: 'Every learning path step states what to study, why, what evidence supports it, and what comes next.' },
                { step: '05', title: 'Re-evaluate and adapt', body: 'New assessment results continuously refine mastery estimates and exam timetables.' },
              ].map((s, idx) => (
                <ScrollReveal key={s.step} delay={idx * 0.05} y={10}>
                  <li className="flex gap-4 items-start p-3 rounded-xl transition-colors hover:bg-white/70 dark:hover:bg-[#171B3B]/60">
                    <span className="font-mono text-xs font-semibold text-[#6257E8] dark:text-[#A792FF] pt-1 tabular-nums">
                      {s.step}
                    </span>
                    <div>
                      <h3 className="font-display font-semibold text-sm text-[#17172A] dark:text-[#F1F3FA]">{s.title}</h3>
                      <p className="text-xs sm:text-sm text-[#73758B] dark:text-[#9BA0C2] mt-0.5 leading-relaxed">{s.body}</p>
                    </div>
                  </li>
                </ScrollReveal>
              ))}
            </ol>
          </div>

          <ScrollReveal delay={0.1} clipReveal className="lg:col-span-6 flex">
            <SpotlightCard tilt className="w-full" contentClassName="p-6 flex flex-col gap-4">
              <div>
                <h3 className="font-display font-semibold text-base text-[#17172A] dark:text-[#F1F3FA]">
                  Interactive Knowledge Graph Preview
                </h3>
                <p className="text-xs text-[#73758B] dark:text-[#9BA0C2] mt-0.5">
                  Click any node to inspect prerequisite mastery states (sample topic map).
                </p>
              </div>
              <svg
                viewBox="0 0 320 240"
                preserveAspectRatio="xMidYMid meet"
                className="w-full flex-1 min-h-[260px] bg-[#F7F8FC] dark:bg-[#0D0F23] rounded-xl border border-[#E8E9F1] dark:border-[#262A4C]"
                role="img"
                aria-label="Sample Calculus Knowledge Graph"
              >
                <line x1="65" y1="55" x2="160" y2="120" stroke="#9278FF" strokeWidth="1.6" strokeOpacity="0.6" />
                <line x1="160" y1="120" x2="255" y2="55" stroke="#9278FF" strokeWidth="1.6" strokeOpacity="0.6" />
                <line
                  x1="255"
                  y1="55"
                  x2="255"
                  y2="185"
                  stroke="#6257E8"
                  strokeWidth="1.8"
                  strokeDasharray="5 5"
                  className="graph-flow-edge"
                />
                <line x1="160" y1="120" x2="255" y2="185" stroke="#9278FF" strokeWidth="1.6" strokeOpacity="0.6" />
                <line x1="160" y1="120" x2="65" y2="185" stroke="#94A3B8" strokeWidth="1.5" strokeOpacity="0.5" />
                {SAMPLE_GRAPH_NODES.map((node) => {
                  const color =
                    node.status === 'demonstrated'
                      ? '#20A66A'
                      : node.status === 'in_progress'
                        ? '#6257E8'
                        : node.status === 'needs_revision'
                          ? '#E65B68'
                          : '#73758B';
                  const isSel = selectedNode === node.id;
                  const nodeW = 86;
                  const nodeH = 34;
                  return (
                    <g
                      key={node.id}
                      onClick={() => setSelectedNode(node.id)}
                      className="cursor-pointer"
                    >
                      {isSel && (
                        <rect
                          x={node.x - nodeW / 2 - 6}
                          y={node.y - nodeH / 2 - 6}
                          width={nodeW + 12}
                          height={nodeH + 12}
                          rx={(nodeH + 12) / 2}
                          fill={color}
                          fillOpacity={0.14}
                        />
                      )}
                      <rect
                        x={node.x - nodeW / 2}
                        y={node.y - nodeH / 2}
                        width={nodeW}
                        height={nodeH}
                        rx={nodeH / 2}
                        fill={theme === 'dark' ? '#171B3B' : '#FFFFFF'}
                        stroke={color}
                        strokeWidth={isSel ? 2.5 : 1.75}
                      />
                      <circle
                        cx={node.x - nodeW / 2 + 13}
                        cy={node.y}
                        r={3.5}
                        fill={color}
                      />
                      <text
                        x={node.x + 5}
                        y={node.y + 3.5}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="600"
                        fill={theme === 'dark' ? '#F1F3FA' : '#17172A'}
                      >
                        {node.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeNodeInfo.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs rounded-lg bg-[#F7F8FC] dark:bg-[#111329] px-3.5 py-2.5 border border-[#E8E9F1] dark:border-[#262A4C]"
                >
                  <span className="text-[#17172A] dark:text-[#F1F3FA]">
                    <strong>{activeNodeInfo.label}</strong> · {activeNodeInfo.note}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('/preview')}
                    className="text-[#6257E8] dark:text-[#A792FF] font-semibold hover:underline shrink-0"
                  >
                    Try full graph
                  </button>
                </motion.div>
              </AnimatePresence>
            </SpotlightCard>
          </ScrollReveal>
        </section>
      </SpotlightContainer>

      {/* Solutions Editorial Split with Mask Image Reveals */}
      <section id="solutions" className="border-y border-[#E8E9F1] dark:border-[#262A4C] bg-white dark:bg-[#0D0F23]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-24 space-y-20">
          <div className="grid lg:grid-cols-2 gap-10 items-stretch">
            <ScrollReveal clipReveal className="group rounded-2xl overflow-hidden border border-[#E8E9F1] dark:border-[#262A4C] bg-[#F0EDFF]">
              <img
                src="/src/assets/images/students_study_editorial_1798275721303.jpg"
                alt="University students collaborating with laptops and notebooks"
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-72 lg:h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
            </ScrollReveal>
            <ScrollReveal delay={0.08} className="flex flex-col justify-center space-y-4">
              <p className="text-xs font-semibold text-[#6257E8] dark:text-[#A792FF]">For Students &amp; Study Groups</p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-balance">
                Turn raw lecture PDFs into structured mastery
              </h2>
              <p className="text-sm sm:text-base text-[#73758B] dark:text-[#9BA0C2] leading-relaxed">
                Keep notes, spaced-repetition flashcards, bilingual tutor conversations, and mock assessments inside one calm workspace — or collaborate in real-time study rooms with classmates.
              </p>
              <div className="pt-2">
                <MagneticButton
                  type="button"
                  onClick={primaryAction}
                  className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#6257E8] hover:bg-[#5246D8] text-white text-sm font-semibold"
                >
                  Open Student Workspace
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </MagneticButton>
              </div>
            </ScrollReveal>
          </div>

          <div className="grid lg:grid-cols-2 gap-10 items-stretch">
            <ScrollReveal delay={0.08} className="flex flex-col justify-center space-y-4 order-2 lg:order-1">
              <p className="text-xs font-semibold text-[#22BED1]">For Teachers &amp; Institutions</p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-balance">
                Classroom visibility without compromising student privacy
              </h2>
              <p className="text-sm sm:text-base text-[#73758B] dark:text-[#9BA0C2] leading-relaxed">
                Create classrooms with invite codes, assign topic checks, monitor recurring conceptual gaps across cohorts, and view aggregated institution metrics while keeping personal student notes private.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <MagneticButton
                  type="button"
                  onClick={() => onNavigate('/signup')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#E8E9F1] dark:border-[#2C3159] bg-[#F7F8FC] dark:bg-[#171B3B] hover:border-[#6257E8]/50 text-[#17172A] dark:text-[#F1F3FA] text-sm font-semibold"
                >
                  Start Teacher Portal
                </MagneticButton>
              </div>
            </ScrollReveal>
            <ScrollReveal clipReveal className="group rounded-2xl overflow-hidden border border-[#E8E9F1] dark:border-[#262A4C] bg-[#EBF3FF] order-1 lg:order-2">
              <img
                src="/src/assets/images/educator_workspace_editorial_1798275720744.jpg"
                alt="Bright modern educator workspace desk with laptop and notebook"
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-72 lg:h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Pricing Spotlight Presentation */}
      <section id="pricing" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-24">
        <TextReveal className="max-w-2xl mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
            Transparent plans for learners and campuses
          </h2>
          <p className="text-sm text-[#73758B] dark:text-[#9BA0C2] mt-2">
            Presentation overview only — no paid checkout is required to explore Learn Sphere AI.
          </p>
        </TextReveal>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              name: 'Student Starter',
              price: 'Free',
              desc: 'Core adaptive learning workspace for individual learners.',
              items: ['AI Personal Tutor (EN & HI)', 'Material uploads & outlines', 'SM-2 flashcards & notes', 'Exam planner & practice lab'],
            },
            {
              name: 'Educator Classroom',
              price: 'Custom',
              desc: 'Designed for teachers guiding active student cohorts.',
              items: ['Classroom invite codes', 'Assignments & due dates', 'Cohort gap summaries', 'Private per-student isolation'],
            },
            {
              name: 'Institution Suite',
              price: 'Custom',
              desc: 'Central oversight for colleges, schools, and departments.',
              items: ['Multi-classroom analytics', 'Authorized teacher directory', 'Content moderation workflows', 'Role-based access controls'],
            },
          ].map((plan, idx) => (
            <ScrollReveal key={plan.name} delay={idx * 0.07} y={14}>
              <SpotlightCard
                tilt={idx === 0}
                className={`h-full ${
                  idx === 0 ? 'border-[#6257E8]/70 dark:border-[#9278FF]/70' : ''
                }`}
                contentClassName="p-6 flex flex-col justify-between gap-6"
              >
                <div className="space-y-3">
                  <h3 className="font-display font-bold text-lg text-[#17172A] dark:text-[#F1F3FA]">{plan.name}</h3>
                  <p className="font-display font-extrabold text-3xl tabular-nums text-[#17172A] dark:text-[#F1F3FA]">{plan.price}</p>
                  <p className="text-xs text-[#73758B] dark:text-[#9BA0C2]">{plan.desc}</p>
                  <ul className="space-y-2 pt-3 border-t border-[#E8E9F1] dark:border-[#262A4C] text-sm text-[#55586E] dark:text-[#B8BCE0]">
                    {plan.items.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-[#20A66A] shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <MagneticButton
                  type="button"
                  onClick={primaryAction}
                  className={`w-full py-2.5 rounded-lg text-sm font-semibold ${
                    idx === 0
                      ? 'bg-[#6257E8] hover:bg-[#5246D8] text-white'
                      : 'bg-[#F7F8FC] dark:bg-[#111329] border border-[#E8E9F1] dark:border-[#2C3159] hover:border-[#6257E8]/50 text-[#17172A] dark:text-[#F1F3FA]'
                  }`}
                >
                  {idx === 0 ? 'Get Started Free' : 'Create Account'}
                </MagneticButton>
              </SpotlightCard>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* About & Smooth Animated FAQ */}
      <section id="about" className="border-t border-[#E8E9F1] dark:border-[#262A4C] bg-white dark:bg-[#0D0F23]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 lg:py-24">
          <TextReveal className="mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              Frequently asked questions
            </h2>
            <p className="text-sm text-[#73758B] dark:text-[#9BA0C2] mt-2">
              Learn Sphere AI treats knowledge mastery as an evolving estimate supported by multiple pieces of evidence.
            </p>
          </TextReveal>
          <div className="divide-y divide-[#E8E9F1] dark:divide-[#262A4C] border-y border-[#E8E9F1] dark:border-[#262A4C]">
            {FAQS.map((faq, idx) => {
              const open = openFaq === idx;
              return (
                <div key={faq.q} className="py-4">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left font-display font-semibold text-sm sm:text-base text-[#17172A] dark:text-[#F1F3FA]"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown className={`w-4 h-4 shrink-0 text-[#73758B] transition-transform duration-300 ${open ? 'rotate-180 text-[#6257E8]' : ''}`} />
                  </button>
                  <AnimatedAccordionItem open={open}>
                    <p className="text-sm text-[#73758B] dark:text-[#9BA0C2] leading-relaxed pt-2.5 pr-8">
                      {faq.a}
                    </p>
                  </AnimatedAccordionItem>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final Cinematic Spotlight CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
        <SpotlightContainer
          darkModeTint
          intensity={0.22}
          className="rounded-3xl bg-[#111329] text-white border border-[#262A4C] p-8 sm:p-14"
        >
          <div aria-hidden="true" className="absolute inset-0 bg-grid-pattern opacity-45 pointer-events-none" />
          <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-xl space-y-3">
              <LetterGridReveal
                text="Build a Smarter Way to Learn."
                highlightWords={['Smarter']}
                className="font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.02em] text-balance text-white"
              />
              <p className="text-sm sm:text-base text-[#B8BCE0]">
                Sign in with Google to save materials, progress, and tutoring sessions — or launch the interactive preview first.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <MagneticButton
                type="button"
                onClick={primaryAction}
                className="group inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#6257E8] hover:bg-[#7A70F5] text-white text-sm font-semibold shadow-[0_12px_30px_-10px_rgba(98,87,232,0.8)] whitespace-nowrap"
              >
                Start Learning
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </MagneticButton>
              <MagneticButton
                type="button"
                onClick={() => onNavigate('/preview')}
                className="px-5 py-3 rounded-lg border border-white/25 hover:bg-white/10 text-white text-sm font-semibold whitespace-nowrap"
              >
                Explore Preview
              </MagneticButton>
            </div>
          </div>
        </SpotlightContainer>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E8E9F1] dark:border-[#262A4C] bg-white dark:bg-[#0D0F23]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={24} />
            <span className="font-display font-bold text-sm text-[#17172A] dark:text-[#F1F3FA]">Learn Sphere AI</span>
            <span className="text-xs text-[#73758B] dark:text-[#9BA0C2]">· © 2026</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-[#73758B] dark:text-[#9BA0C2]">
            <button type="button" onClick={() => onNavigate('/privacy')} className="hover:text-[#17172A] dark:hover:text-white transition-colors">Privacy Policy</button>
            <button type="button" onClick={() => onNavigate('/terms')} className="hover:text-[#17172A] dark:hover:text-white transition-colors">Terms</button>
            <button type="button" onClick={() => onNavigate('/preview')} className="hover:text-[#17172A] dark:hover:text-white transition-colors">Preview Sandbox</button>
            <button type="button" onClick={() => onNavigate('/login')} className="hover:text-[#17172A] dark:hover:text-white transition-colors">Sign In</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
