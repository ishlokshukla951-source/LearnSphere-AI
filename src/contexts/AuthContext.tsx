import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
  logOutUser,
  OperationType,
  signInWithGooglePopup,
} from '../lib/firebase';
import type { UserProfile, UserRole } from '../types';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  email: string;
  isAdmin: boolean;
  authReady: boolean;
  profileLoading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  completeOnboarding: (data: {
    displayName: string;
    role: Exclude<UserRole, 'admin'>;
    language: 'en' | 'hi';
    educationLevel: string;
    institution: string;
    subjects: string[];
    learningGoals: string;
    dailyMinutes: number;
    examGoal: string;
  }) => Promise<void>;
  updateProfile: (patch: Partial<Pick<UserProfile, 'displayName' | 'language' | 'educationLevel' | 'institution' | 'subjects' | 'learningGoals' | 'dailyMinutes' | 'examGoal' | 'theme'>>) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);

  const loadProfile = useCallback(async (user: User | null) => {
    if (!user) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }
    setProfileLoading(true);
    const path = `users/${user.uid}`;
    try {
      const snap = await getDoc(doc(db, 'users', user.uid));
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      } else {
        setProfile(null);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      void loadProfile(user).catch(() => setProfile(null));
    });
    return unsub;
  }, [loadProfile]);

  const signIn = async () => {
    await signInWithGooglePopup();
  };

  const signOut = async () => {
    await logOutUser();
    setProfile(null);
  };

  const completeOnboarding = async (data: {
    displayName: string;
    role: Exclude<UserRole, 'admin'>;
    language: 'en' | 'hi';
    educationLevel: string;
    institution: string;
    subjects: string[];
    learningGoals: string;
    dailyMinutes: number;
    examGoal: string;
  }) => {
    if (!firebaseUser) throw new Error('Not signed in');
    const uid = firebaseUser.uid;
    const cleanProfile = {
      uid,
      displayName: data.displayName.trim().slice(0, 120) || 'Learner',
      photoURL: (firebaseUser.photoURL || '').slice(0, 500),
      role: data.role,
      language: data.language,
      educationLevel: data.educationLevel.trim().slice(0, 80),
      institution: data.institution.trim().slice(0, 160),
      subjects: data.subjects.slice(0, 20),
      learningGoals: data.learningGoals.trim().slice(0, 1000),
      dailyMinutes: Math.max(5, Math.min(720, Math.round(data.dailyMinutes || 60))),
      examGoal: data.examGoal.trim().slice(0, 200),
      onboardingCompleted: true,
      theme: (document.documentElement.classList.contains('dark') ? 'dark' : 'light') as 'light' | 'dark',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'users', uid), cleanProfile);
      await setDoc(doc(db, 'users', uid, 'private', 'info'), {
        uid,
        email: (firebaseUser.email || '').slice(0, 200),
        emailReminders: true,
        revisionReminders: true,
        updatedAt: serverTimestamp(),
      });
      await loadProfile(firebaseUser);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    }
  };

  const updateProfile = async (
    patch: Partial<Pick<UserProfile, 'displayName' | 'language' | 'educationLevel' | 'institution' | 'subjects' | 'learningGoals' | 'dailyMinutes' | 'examGoal' | 'theme'>>,
  ) => {
    if (!firebaseUser || !profile) return;
    const uid = firebaseUser.uid;
    const payload: Record<string, unknown> = { ...patch, updatedAt: serverTimestamp() };
    try {
      await updateDoc(doc(db, 'users', uid), payload);
      setProfile((prev) => (prev ? { ...prev, ...patch } : prev));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const isAdmin = Boolean(
    firebaseUser?.emailVerified && firebaseUser.email === ADMIN_EMAIL,
  );

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        email: firebaseUser?.email || '',
        isAdmin,
        authReady,
        profileLoading,
        signIn,
        signOut,
        completeOnboarding,
        updateProfile,
        refreshProfile: () => loadProfile(firebaseUser),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
