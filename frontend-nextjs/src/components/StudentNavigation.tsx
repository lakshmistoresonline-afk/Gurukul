'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../lib/firebase';
import {
  BookOpen,
  LayoutDashboard,
  Bot,
  Target,
  Sparkles,
  User as UserIcon,
  Menu,
  X,
  GraduationCap
} from 'lucide-react';
import { getStudentProgress, syncStudentProgressFromFirestore, saveSelectedGradePreference } from '../lib/studentProgressStore';
import { getCurriculumHierarchy } from '../lib/curriculumClient';

export const NAV_ITEMS = [
  { label: 'My Learning', href: '/', icon: LayoutDashboard },
  { label: 'Subjects', href: '/subjects', icon: BookOpen },
  { label: 'AI Tutor', href: '/tutor', icon: Bot },
  { label: 'Practice Arena', href: '/practice', icon: Target },
];

export function StudentNavigation() {
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [selectedGrade, setSelectedGrade] = useState<string>('5');
  const [availableGrades, setAvailableGrades] = useState<string[]>(['5', '6', '7', '8', '9']);

  useEffect(() => {
    async function loadHierarchyGrades() {
      try {
        const hier = await getCurriculumHierarchy();
        if (hier && hier.length > 0) {
          const grades = hier.map((h: any) => String(h.grade)).sort();
          if (grades.length > 0) setAvailableGrades(grades);
        }
      } catch (e) {
        console.warn('Failed to load hierarchy grades for navigation:', e);
      }
    }
    loadHierarchyGrades();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      const targetUid = user ? user.uid : 'guest';
      const synced = await syncStudentProgressFromFirestore(targetUid);
      setSelectedGrade(synced.selectedGrade || '5');
    });
    return () => unsubscribe();
  }, []);

  const handleGradeSelect = async (g: string) => {
    setSelectedGrade(g);
    const targetUid = currentUser ? currentUser.uid : 'guest';
    await saveSelectedGradePreference(g, targetUid);
    window.dispatchEvent(new CustomEvent('gradeChanged', { detail: { uid: targetUid, grade: g } }));
  };

  return (
    <aside className="w-64 bg-white text-slate-900 border-r border-slate-200/90 flex flex-col h-screen sticky top-0 z-40 hidden md:flex shadow-sm shrink-0 rounded-r-3xl my-0 overflow-hidden select-none">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-teal-700 text-white flex items-center justify-center font-black text-xl shadow-md shrink-0">
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          <div className="whitespace-nowrap overflow-hidden">
            <h1 className="font-black text-slate-900 tracking-wide text-lg flex items-center gap-1.5">
              Gurukul <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-100 text-teal-900 font-mono border border-teal-300">AI</span>
            </h1>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">NCERT Digital Companion</p>
          </div>
        </div>
      </div>

      {/* Authoritative Student Assigned Class Badge */}
      <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/80 space-y-1.5 shrink-0 overflow-hidden">
        <div className="flex items-center justify-between text-[11px] text-slate-600 font-black uppercase tracking-wider whitespace-nowrap">
          <span className="flex items-center gap-1.5"><GraduationCap className="w-4 h-4 text-teal-700 shrink-0" /> <span>AUTHORITATIVE CLASS:</span></span>
          <span className="text-teal-900 font-mono font-black text-xs px-2 py-0.5 bg-teal-100 rounded-md border border-teal-300">C{selectedGrade}</span>
        </div>

        {currentUser?.email?.includes('admin') ? (
          <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 mt-1">
            {availableGrades.map((g) => (
              <button
                key={g}
                onClick={() => handleGradeSelect(g)}
                className={`py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                  selectedGrade === g
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-slate-200'
                }`}
              >
                Class {g}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-[10px] text-slate-500 font-medium">Assigned by Firestore Student Profile</p>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto no-scrollbar">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          let isActive = false;

          if (item.href === '/') {
            isActive = pathname === '/';
          } else if (item.label === 'AI Tutor') {
            isActive = pathname === '/tutor';
          } else {
            isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center gap-3.5 px-4 py-3 rounded-2xl text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-teal-700 text-white shadow-md border border-teal-700 font-black'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-white' : 'text-slate-500'}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Student Profile & Auth Status */}
      <div className="p-4 border-t border-slate-100 bg-slate-50/80 rounded-br-3xl">
        <div className="p-3 rounded-2xl bg-white border border-slate-200 flex items-center gap-2.5 shadow-2xs">
          <div className="w-9 h-9 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center shrink-0 border border-teal-200 font-black">
            <UserIcon className="w-4 h-4" />
          </div>
          <div className="overflow-hidden">
            <p className="text-xs font-black text-slate-900 truncate capitalize">
              {currentUser?.displayName || (typeof window !== 'undefined' && localStorage.getItem('gurukul_active_user_email') ? localStorage.getItem('gurukul_active_user_email')?.split('@')[0] : 'Learner')}
            </p>
            <p className="text-[10px] text-slate-500 truncate font-mono">
              {currentUser?.email || (typeof window !== 'undefined' && localStorage.getItem('gurukul_active_user_email')) || 'Logged In'}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function MobileBottomNavigation() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 p-2 flex items-center justify-around md:hidden shadow-lg select-none">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        let isActive = false;

        if (item.href === '/') {
          isActive = pathname === '/';
        } else if (item.label === 'AI Tutor') {
          isActive = pathname === '/tutor';
        } else {
          isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center gap-1 p-2 rounded-xl text-[10px] font-black transition-all ${
              isActive ? 'text-teal-700 scale-105' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
