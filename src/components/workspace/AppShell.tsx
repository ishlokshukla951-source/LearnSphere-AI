import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  BookOpen,
  Brain,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Code2,
  FileText,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Network,
  Route,
  Search,
  Settings,
  Shield,
  Sun,
  Target,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { useTheme } from '../../contexts/ThemeContext';
import { MOTION_TOKENS, PageTransition } from '../motion/MotionSystem';
import type { UserProfile } from '../../types';

export type WorkspaceSection =
  | 'overview'
  | 'learning'
  | 'tutor'
  | 'materials'
  | 'knowledge-gaps'
  | 'learning-paths'
  | 'assessments'
  | 'notes'
  | 'flashcards'
  | 'planner'
  | 'practice'
  | 'knowledge-graph'
  | 'study-rooms'
  | 'analytics'
  | 'settings';

export const STUDENT_NAV: Array<{ id: WorkspaceSection; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'learning', label: 'My Learning', icon: Brain },
  { id: 'tutor', label: 'AI Personal Tutor', icon: MessageSquare },
  { id: 'materials', label: 'Study Materials', icon: FileText },
  { id: 'knowledge-gaps', label: 'Knowledge Gaps', icon: AlertTriangle },
  { id: 'learning-paths', label: 'Learning Paths', icon: Route },
  { id: 'assessments', label: 'Assessments', icon: Target },
  { id: 'notes', label: 'Notes', icon: BookOpen },
  { id: 'flashcards', label: 'Flashcards', icon: Layers },
  { id: 'planner', label: 'Exam Planner', icon: CalendarDays },
  { id: 'practice', label: 'Practice Lab', icon: Code2 },
  { id: 'knowledge-graph', label: 'Knowledge Graph', icon: Network },
  { id: 'study-rooms', label: 'Study Rooms', icon: Users },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface Props {
  activeSection: string;
  onSelectSection: (section: WorkspaceSection) => void;
  onNavigate: (path: string) => void;
  profile: UserProfile | null;
  isPreview: boolean;
  isAdmin: boolean;
  onSignOut: () => void;
  globalSearch: string;
  onGlobalSearchChange: (val: string) => void;
  notifications: Array<{ id: string; title: string; message: string; read: boolean }>;
  onMarkAllRead: () => void;
  title: string;
  breadcrumb?: string;
  children: ReactNode;
}

export function AppShell({
  activeSection,
  onSelectSection,
  onNavigate,
  profile,
  isPreview,
  isAdmin,
  onSignOut,
  globalSearch,
  onGlobalSearchChange,
  notifications,
  onMarkAllRead,
  title,
  breadcrumb = 'Workspace',
  children,
}: Props) {
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const displayName = profile?.displayName || (isPreview ? 'Preview Learner' : 'Learner');
  const initials = displayName
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderNav = (onPicked?: () => void, isMobile = false) => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#E8E9F1] dark:border-[#262D42]">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="flex items-center gap-2.5 min-w-0"
        >
          <BrandLogo size={28} />
          {!collapsed && (
            <span className="font-display font-bold text-sm tracking-tight truncate text-[#17172A] dark:text-[#F1F3FA]">
              Learn Sphere AI
            </span>
          )}
        </button>
        <button
          type="button"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-md text-[#73758B] hover:bg-[#F0EDFF] dark:hover:bg-[#1F1D3A] transition-colors"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5" aria-label="Workspace navigation">
        {STUDENT_NAV.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                onPicked?.();
              }}
              title={collapsed ? item.label : undefined}
              className={`relative w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                active
                  ? 'text-[#6257E8] dark:text-[#B4A7FF]'
                  : 'text-[#55586E] dark:text-[#9BA0B8] hover:bg-[#F7F8FC] dark:hover:bg-[#1A2134] hover:text-[#17172A] dark:hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={isMobile ? 'sidebar-active-mobile' : 'sidebar-active-desktop'}
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-[#F0EDFF] dark:bg-[#1F1D3A]"
                />
              )}
              <Icon className="relative z-10 w-4 h-4 shrink-0" />
              {!collapsed && <span className="relative z-10 truncate">{item.label}</span>}
            </button>
          );
        })}

        {!isPreview && (
          <div className="pt-3 mt-3 border-t border-[#E8E9F1] dark:border-[#262D42] space-y-0.5">
            {(profile?.role === 'teacher' || isAdmin) && (
              <button
                type="button"
                onClick={() => {
                  onNavigate('/teacher');
                  onPicked?.();
                }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium text-[#55586E] dark:text-[#9BA0B8] hover:bg-[#F7F8FC] dark:hover:bg-[#1A2134]"
              >
                <GraduationCap className="w-4 h-4 shrink-0 text-[#22BED1]" />
                {!collapsed && <span className="truncate">Teacher Portal</span>}
              </button>
            )}
            {(profile?.role === 'institution' || isAdmin) && (
              <button
                type="button"
                onClick={() => {
                  onNavigate('/institution');
                  onPicked?.();
                }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium text-[#55586E] dark:text-[#9BA0B8] hover:bg-[#F7F8FC] dark:hover:bg-[#1A2134]"
              >
                <Building2 className="w-4 h-4 shrink-0 text-[#9278FF]" />
                {!collapsed && <span className="truncate">Institution Portal</span>}
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  onNavigate('/admin');
                  onPicked?.();
                }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium text-[#55586E] dark:text-[#9BA0B8] hover:bg-[#F7F8FC] dark:hover:bg-[#1A2134]"
              >
                <Shield className="w-4 h-4 shrink-0 text-[#20A66A]" />
                {!collapsed && <span className="truncate">Admin Console</span>}
              </button>
            )}
          </div>
        )}
      </nav>

      <div className="p-3 border-t border-[#E8E9F1] dark:border-[#262D42]">
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between gap-2'}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#6257E8] text-white text-xs font-bold flex items-center justify-center shrink-0">
              {initials}
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#17172A] dark:text-[#F1F3FA] truncate">
                  {displayName}
                </p>
                <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8] capitalize truncate">
                  {isPreview ? 'Sandbox Preview' : profile?.role || 'student'}
                </p>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              type="button"
              aria-label={isPreview ? 'Exit preview' : 'Sign out'}
              onClick={isPreview ? () => onNavigate('/login') : onSignOut}
              className="p-1.5 rounded-lg text-[#73758B] hover:text-[#E65B68] hover:bg-[#E65B68]/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F8FC] dark:bg-[#111329] text-[#17172A] dark:text-[#F1F3FA]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-white dark:bg-[#0D0F23] border-r border-[#E8E9F1] dark:border-[#262D42] sticky top-0 h-screen transition-[width] duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        {renderNav(undefined, false)}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setMobileOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-[#111329]/60 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: MOTION_TOKENS.ease }}
              className="relative z-10 w-64 max-w-[82vw] h-full bg-white dark:bg-[#0D0F23] border-r border-[#E8E9F1] dark:border-[#262D42] flex flex-col shadow-2xl"
            >
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
                className="absolute top-3.5 right-3 p-1.5 rounded-md text-[#73758B] hover:text-[#17172A] dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
              {renderNav(() => setMobileOpen(false), true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {isPreview && (
          <div className="bg-[#F0EDFF] dark:bg-[#1F1D3A] border-b border-[#6257E8]/20 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#17172A] dark:text-[#E7E3FF]">
              Interactive Preview · Displaying local sample curriculum. Changes stay in memory only.
            </span>
            <button
              type="button"
              onClick={() => onNavigate('/signup')}
              className="font-semibold text-[#6257E8] dark:text-[#B4A7FF] hover:underline whitespace-nowrap"
            >
              Sign in with Google to save live data
            </button>
          </div>
        )}

        <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-[#131826]/90 backdrop-blur-md border-b border-[#E8E9F1] dark:border-[#262D42] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#17172A] dark:text-[#F1F3FA]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] text-[#73758B] dark:text-[#9BA0B8] leading-none truncate">
                {breadcrumb} / {title}
              </p>
              <h1 className="font-display font-bold text-base sm:text-lg leading-tight truncate mt-0.5">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#F7F8FC] dark:bg-[#0B0E17] border border-[#E8E9F1] dark:border-[#262D42] w-56 lg:w-64">
              <Search className="w-4 h-4 text-[#73758B] shrink-0" />
              <input
                type="search"
                aria-label="Search workspace"
                value={globalSearch}
                onChange={(e) => onGlobalSearchChange(e.target.value)}
                placeholder="Search subjects, notes..."
                className="bg-transparent text-xs text-[#17172A] dark:text-[#F1F3FA] placeholder:text-[#73758B] focus:outline-none w-full"
              />
            </div>

            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-[#55586E] dark:text-[#9BA0B8] hover:bg-[#F7F8FC] dark:hover:bg-[#1C2336]"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#6257E8] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: MOTION_TOKENS.ease }}
                    className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white dark:bg-[#131826] border border-[#E8E9F1] dark:border-[#262D42] rounded-xl shadow-xl p-3 z-50"
                  >
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#E8E9F1] dark:border-[#262D42]">
                      <span className="text-xs font-display font-bold">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={onMarkAllRead}
                          className="text-[11px] font-medium text-[#6257E8] dark:text-[#A792FF] hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <p className="text-xs text-[#73758B] dark:text-[#9BA0B8] py-4 text-center">No notifications yet.</p>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {notifications.slice(0, 8).map((n) => (
                          <div key={n.id} className="rounded-lg bg-[#F7F8FC] dark:bg-[#0D0F23] p-2.5 text-xs">
                            <p className="font-semibold text-[#17172A] dark:text-[#F1F3FA]">{n.title}</p>
                            <p className="text-[#73758B] dark:text-[#9BA0B8] mt-0.5 leading-snug">{n.message}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              aria-label="Toggle color theme"
              onClick={toggleTheme}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E8E9F1] dark:border-[#262D42] text-[#55586E] dark:text-[#9BA0B8] hover:bg-[#F7F8FC] dark:hover:bg-[#1C2336] transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          <PageTransition transitionKey={activeSection}>
            {children}
          </PageTransition>
        </main>
      </div>
    </div>
  );
}
