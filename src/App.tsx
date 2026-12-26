/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './components/ToastProvider';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { PageTransition } from './components/motion/MotionSystem';
import { LandingPage } from './components/LandingPage';
import { AuthOnboardingView } from './components/AuthOnboardingView';
import { LegalPage } from './components/LegalPages';
import { StudentWorkspace } from './components/workspace/StudentWorkspace';
import { TeacherPortal } from './components/portals/TeacherPortal';
import { InstitutionPortal } from './components/portals/InstitutionPortal';
import { AdminPortal } from './components/portals/AdminPortal';

function normalizePath(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return clean;
}

function RouterOutlet() {
  const { firebaseUser, profile, authReady, profileLoading } = useAuth();
  const [path, setPath] = useState(() => normalizePath(window.location.pathname));

  const navigate = useCallback((nextPath: string) => {
    const clean = normalizePath(nextPath);
    if (window.location.pathname !== clean) {
      window.history.pushState({}, '', clean);
    }
    setPath(clean);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPop = () => setPath(normalizePath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Redirect authenticated users cleanly once profile state resolves
  useEffect(() => {
    if (!authReady || profileLoading) return;
    if (firebaseUser && !profile?.onboardingCompleted && (path === '/login' || path === '/signup' || path === '/app')) {
      return; // handled inline below to show onboarding wizard cleanly
    }
    if (firebaseUser && profile?.onboardingCompleted && (path === '/login' || path === '/signup')) {
      navigate(profile.role === 'teacher' ? '/teacher' : profile.role === 'institution' ? '/institution' : '/app');
    }
  }, [authReady, profileLoading, firebaseUser, profile, path, navigate]);

  const routeGroup =
    path === '/privacy' || path === '/terms' || path === '/preview' || path === '/login' || path === '/signup'
      ? path
      : path === '/app' || path.startsWith('/app/')
        ? 'app'
        : path === '/teacher' || path.startsWith('/teacher/')
          ? 'teacher'
          : path === '/institution' || path.startsWith('/institution/')
            ? 'institution'
            : path === '/admin' || path.startsWith('/admin/')
              ? 'admin'
              : 'landing';

  const isProtectedOrAuth =
    path === '/login' ||
    path === '/signup' ||
    path === '/app' ||
    path.startsWith('/app/') ||
    path === '/teacher' ||
    path.startsWith('/teacher/') ||
    path === '/institution' ||
    path.startsWith('/institution/') ||
    path === '/admin' ||
    path.startsWith('/admin/');

  let content = <LandingPage onNavigate={navigate} isAuthenticated={Boolean(firebaseUser)} />;

  if (path === '/privacy') {
    content = <LegalPage page="privacy" onNavigate={navigate} />;
  } else if (path === '/terms') {
    content = <LegalPage page="terms" onNavigate={navigate} />;
  } else if (path === '/preview') {
    content = <StudentWorkspace isPreview={true} onNavigate={navigate} />;
  } else if (isProtectedOrAuth && (!authReady || (firebaseUser && profileLoading))) {
    content = (
      <div className="min-h-screen bg-[#F7F8FC] dark:bg-[#111329] flex flex-col items-center justify-center gap-3 text-sm text-[#73758B]">
        <Loader2 className="w-6 h-6 animate-spin text-[#6257E8]" />
        Initializing Learn Sphere AI...
      </div>
    );
  } else if (path === '/login') {
    content = <AuthOnboardingView mode={firebaseUser && !profile?.onboardingCompleted ? 'onboarding' : 'login'} onNavigate={navigate} />;
  } else if (path === '/signup') {
    content = <AuthOnboardingView mode={firebaseUser && !profile?.onboardingCompleted ? 'onboarding' : 'signup'} onNavigate={navigate} />;
  } else if (path === '/app' || path.startsWith('/app/')) {
    if (!firebaseUser) {
      content = <AuthOnboardingView mode="login" onNavigate={navigate} />;
    } else if (!profile?.onboardingCompleted) {
      content = <AuthOnboardingView mode="onboarding" onNavigate={navigate} />;
    } else {
      content = <StudentWorkspace isPreview={false} onNavigate={navigate} />;
    }
  } else if (path === '/teacher' || path.startsWith('/teacher/')) {
    content = <TeacherPortal onNavigate={navigate} />;
  } else if (path === '/institution' || path.startsWith('/institution/')) {
    content = <InstitutionPortal onNavigate={navigate} />;
  } else if (path === '/admin' || path.startsWith('/admin/')) {
    content = <AdminPortal onNavigate={navigate} />;
  }

  return <PageTransition transitionKey={routeGroup}>{content}</PageTransition>;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <RouterOutlet />
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}
