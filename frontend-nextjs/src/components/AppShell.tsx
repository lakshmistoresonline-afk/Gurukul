'use client';

import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { StudentNavigation, MobileBottomNavigation } from './StudentNavigation';
import LoginScreen from './LoginScreen';
import {
  GraduationCap,
  LogOut,
  Download
} from 'lucide-react';
import {
  getStudentProgress,
  syncStudentProgressFromFirestore,
  getAuthoritativeClassForUser
} from '../lib/studentProgressStore';

export function AppShell({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isDevLoggedIn, setIsDevLoggedIn] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('gurukul_dev_logged_in') === 'true';
    }
    return false;
  });
  const [initializing, setInitializing] = useState<boolean>(true);
  const [selectedGrade, setSelectedGrade] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const activeEmail = localStorage.getItem('gurukul_active_user_email');
      const activeGrade = localStorage.getItem('gurukul_active_grade');
      if (activeGrade) return activeGrade;
      if (activeEmail) return getAuthoritativeClassForUser({ email: activeEmail }, 'guest');
    }
    return '5';
  });
  const [canInstallPwa, setCanInstallPwa] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const handlePwaAvailable = () => setCanInstallPwa(true);
      window.addEventListener('pwaInstallAvailable', handlePwaAvailable);
      if ((window as any).__pwa_deferred_prompt) setCanInstallPwa(true);
      return () => window.removeEventListener('pwaInstallAvailable', handlePwaAvailable);
    }
  }, []);

  const handlePwaInstallHeaderClick = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('triggerPwaInstall'));
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setInitializing(false);

      if (user) {
        syncStudentProgressFromFirestore(user.uid).then((synced) => {
          const authGrade = synced.selectedGrade || getAuthoritativeClassForUser(user, user.uid);
          setSelectedGrade(authGrade);
        }).catch(() => {
          const authGrade = getAuthoritativeClassForUser(user, user.uid);
          setSelectedGrade(authGrade);
        });
      } else {
        const activeEmail = typeof window !== 'undefined' ? localStorage.getItem('gurukul_active_user_email') : null;
        const mockUser = activeEmail ? { email: activeEmail } : null;
        const local = getStudentProgress('guest');
        const authGrade = local.selectedGrade || (mockUser ? getAuthoritativeClassForUser(mockUser, 'guest') : '5');
        setSelectedGrade(authGrade);
      }
    });

    const handleGradeChanged = () => {
      const authUser = auth.currentUser;
      const activeEmail = typeof window !== 'undefined' ? localStorage.getItem('gurukul_active_user_email') : null;
      const mockUser = authUser || (activeEmail ? { email: activeEmail } : null);
      const targetUid = authUser ? authUser.uid : 'guest';
      const prog = getStudentProgress(targetUid);
      const authGrade = prog.selectedGrade || getAuthoritativeClassForUser(mockUser, targetUid);
      setSelectedGrade(authGrade);
    };

    const handleDevLogin = () => {
      setIsDevLoggedIn(true);
      setInitializing(false);
      const activeEmail = typeof window !== 'undefined' ? localStorage.getItem('gurukul_active_user_email') : null;
      const mockUser = activeEmail ? { email: activeEmail } : null;
      if (mockUser) {
        const authGrade = getAuthoritativeClassForUser(mockUser, 'guest');
        setSelectedGrade(authGrade);
      }
    };

    window.addEventListener('gradeChanged', handleGradeChanged);
    window.addEventListener('dev_login_event', handleDevLogin);
    return () => {
      unsubscribe();
      window.removeEventListener('gradeChanged', handleGradeChanged);
      window.removeEventListener('dev_login_event', handleDevLogin);
    };
  }, []);

  if (initializing) {
    return (
      <div className="min-h-screen bg-[#090D16] flex items-center justify-center text-white">
        <div className="flex items-center gap-3 p-6 rounded-3xl bg-slate-900 border border-white/15 shadow-2xl">
          <div className="w-6 h-6 border-2 border-teal-400 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-black tracking-wide text-white">Opening Gurukul AI Workspace...</span>
        </div>
      </div>
    );
  }

  if (!currentUser && !isDevLoggedIn) {
    return (
      <LoginScreen
        onLoginSuccess={() => {
          if (typeof window !== 'undefined') {
            localStorage.setItem('gurukul_dev_logged_in', 'true');
          }
          setIsDevLoggedIn(true);
        }}
      />
    );
  }

  const activeEmail = typeof window !== 'undefined' ? localStorage.getItem('gurukul_active_user_email') : null;
  const studentName = currentUser?.displayName || currentUser?.email?.split('@')[0] || (activeEmail ? (activeEmail.includes('admin') ? 'System Admin' : `Student ${getAuthoritativeClassForUser({ email: activeEmail }, 'guest')}`) : 'Student 10');

  return (
    <div className="min-h-screen max-w-full overflow-x-hidden bg-[#090D16] text-white flex flex-col md:flex-row antialiased selection:bg-teal-500 selection:text-white">
      {/* Curved Sidebar Navigation */}
      <StudentNavigation />

      {/* Main Container with Top App Header Bar */}
      <main className="flex-1 w-full max-w-full overflow-x-hidden flex flex-col min-w-0 pb-16 md:pb-0 bg-[#090D16]">
        {/* Sticky Top Header Bar */}
        <header className="sticky top-0 z-30 bg-[#0F172A]/90 backdrop-blur-xl border-b border-white/10 px-3 sm:px-8 py-2.5 flex items-center justify-between gap-2 shadow-xl">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-teal-500/20 text-teal-200 text-xs font-black border border-teal-400/40 shadow-md font-mono">
              <GraduationCap className="w-3.5 h-3.5 text-teal-400" />
              <span>NCERT Class {selectedGrade}</span>
            </span>

            {/* PWA Install Action Pinned to Top Header Bar */}
            {canInstallPwa && (
              <button
                onClick={handlePwaInstallHeaderClick}
                className="px-3 py-1.5 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-200 border border-teal-400/40 text-xs font-black transition-all flex items-center gap-1 cursor-pointer shadow-md"
                title="Install Gurukul AI App"
              >
                <Download className="w-3.5 h-3.5 text-teal-300" />
                <span>📲 Install App</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 bg-white/10 p-1 pl-3 rounded-xl border border-white/15">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-teal-400 to-emerald-600 text-white flex items-center justify-center font-black text-xs shadow-md">
                {studentName.charAt(0).toUpperCase()}
              </div>
              <span className="text-xs font-black text-white hidden sm:inline capitalize">{studentName}</span>
            </div>

            {/* Prominent Log Out Button */}
            <button
              onClick={() => {
                if (typeof window !== 'undefined') {
                  localStorage.removeItem('gurukul_dev_logged_in');
                  localStorage.removeItem('gurukul_active_user_email');
                  localStorage.removeItem('gurukul_active_grade');
                  window.dispatchEvent(new Event('dev_login_event'));
                }
                setIsDevLoggedIn(false);
                setCurrentUser(null);
                auth.signOut().catch(() => {});
              }}
              className="px-3 py-1 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-400/40 text-xs font-black transition-all flex items-center gap-1 cursor-pointer shadow-md"
              title="Log Out of Gurukul AI"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-400" />
              <span className="hidden sm:inline">Log Out</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <div className="flex-1 bg-[#090D16]">
          {children}
        </div>
      </main>

      <MobileBottomNavigation />
    </div>
  );
}
