'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../lib/firebase';
import {
  BookOpen,
  Sparkles,
  ArrowRight,
  Compass,
  Target,
  Flame,
  Trophy,
  Bot,
  FlaskConical,
  HelpCircle,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  X,
  Check,
  GraduationCap,
  Calculator,
  Feather,
  Globe,
  Layers,
  Star,
  Zap,
  Play,
  CheckCircle2,
  Award
} from 'lucide-react';
import { getCurriculumHierarchy, getFallbackHierarchy, buildCurriculumUrl, CurriculumApiClient } from '../lib/curriculumClient';
import {
  getStudentProgress,
  StudentProgressState,
  syncStudentProgressFromFirestore,
  saveSelectedGradePreference,
  recordFlashcardReviewEvent,
  getAuthoritativeClassForUser
} from '../lib/studentProgressStore';

interface SubjectTheme {
  icon: any;
  emoji: string;
  bgGradient: string;
  borderColor: string;
  badgeBg: string;
  badgeText: string;
  btnBg: string;
  btnHoverBg: string;
}

const SUBJECT_THEMES: Record<string, SubjectTheme> = {
  english: {
    icon: BookOpen,
    emoji: '📘',
    bgGradient: 'from-indigo-50/90 via-purple-50/40 to-white',
    borderColor: 'border-indigo-200/90 hover:border-indigo-400',
    badgeBg: 'bg-indigo-100',
    badgeText: 'text-indigo-800',
    btnBg: 'bg-indigo-600',
    btnHoverBg: 'hover:bg-indigo-500'
  },
  hindi: {
    icon: Feather,
    emoji: '📜',
    bgGradient: 'from-amber-50/90 via-orange-50/40 to-white',
    borderColor: 'border-amber-200/90 hover:border-amber-400',
    badgeBg: 'bg-amber-100',
    badgeText: 'text-amber-800',
    btnBg: 'bg-amber-600',
    btnHoverBg: 'hover:bg-amber-500'
  },
  mathematics: {
    icon: Calculator,
    emoji: '📐',
    bgGradient: 'from-emerald-50/90 via-teal-50/40 to-white',
    borderColor: 'border-emerald-200/90 hover:border-emerald-400',
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-emerald-800',
    btnBg: 'bg-emerald-600',
    btnHoverBg: 'hover:bg-emerald-500'
  },
  maths: {
    icon: Calculator,
    emoji: '📐',
    bgGradient: 'from-emerald-50/90 via-teal-50/40 to-white',
    borderColor: 'border-emerald-200/90 hover:border-emerald-400',
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-emerald-800',
    btnBg: 'bg-emerald-600',
    btnHoverBg: 'hover:bg-emerald-500'
  },
  science: {
    icon: FlaskConical,
    emoji: '🧪',
    bgGradient: 'from-cyan-50/90 via-sky-50/40 to-white',
    borderColor: 'border-cyan-200/90 hover:border-cyan-400',
    badgeBg: 'bg-cyan-100',
    badgeText: 'text-cyan-800',
    btnBg: 'bg-cyan-600',
    btnHoverBg: 'hover:bg-cyan-500'
  },
  socialscience: {
    icon: Globe,
    emoji: '🌍',
    bgGradient: 'from-rose-50/90 via-pink-50/40 to-white',
    borderColor: 'border-rose-200/90 hover:border-rose-400',
    badgeBg: 'bg-rose-100',
    badgeText: 'text-rose-800',
    btnBg: 'bg-rose-600',
    btnHoverBg: 'hover:bg-rose-500'
  },
  social: {
    icon: Globe,
    emoji: '🌍',
    bgGradient: 'from-rose-50/90 via-pink-50/40 to-white',
    borderColor: 'border-rose-200/90 hover:border-rose-400',
    badgeBg: 'bg-rose-100',
    badgeText: 'text-rose-800',
    btnBg: 'bg-rose-600',
    btnHoverBg: 'hover:bg-rose-500'
  },
  social_science: {
    icon: Globe,
    emoji: '🌍',
    bgGradient: 'from-rose-50/90 via-pink-50/40 to-white',
    borderColor: 'border-rose-200/90 hover:border-rose-400',
    badgeBg: 'bg-rose-100',
    badgeText: 'text-rose-800',
    btnBg: 'bg-rose-600',
    btnHoverBg: 'hover:bg-rose-500'
  }
};

export default function StudentDashboard() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [hierarchy, setHierarchy] = useState<any[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const cached = sessionStorage.getItem('gurukul_cached_hierarchy');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {}
    }
    return getFallbackHierarchy();
  });
  const [loadingHierarchy, setLoadingHierarchy] = useState<boolean>(false);
  const [hierarchyError, setHierarchyError] = useState<string | null>(null);

  const [progress, setProgress] = useState<StudentProgressState>(() => {
    if (typeof window !== 'undefined') {
      const activeEmail = localStorage.getItem('gurukul_active_user_email');
      const activeGrade = localStorage.getItem('gurukul_active_grade');
      const targetUid = auth.currentUser ? auth.currentUser.uid : 'guest';
      const localProg = getStudentProgress(targetUid);
      const authGrade = activeGrade || (activeEmail ? getAuthoritativeClassForUser({ email: activeEmail }, 'guest') : localProg.selectedGrade || '5');
      return {
        ...localProg,
        selectedGrade: authGrade
      };
    }
    return {
      completedChapters: [],
      lastActivity: null,
      quizScores: [],
      streakDays: 0,
      lastActiveDate: null,
      bookmarks: [],
      practiceMarked: [],
      eventsLedger: [],
      selectedGrade: '5'
    };
  });

  // Grade Selector Modal State
  const [gradeModalOpen, setGradeModalOpen] = useState(false);

  // Dynamic Real Flashcards State
  const [realFlashcards, setRealFlashcards] = useState<any[]>([]);
  const [loadingFlashcards, setLoadingFlashcards] = useState<boolean>(false);
  const [flashcardError, setFlashcardError] = useState<string | null>(null);
  const [flashcardFlipped, setFlashcardFlipped] = useState<boolean>(false);
  const [flashcardIdx, setFlashcardIdx] = useState<number>(0);

  const reqIdRef = useRef<number>(0);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      const activeEmail = typeof window !== 'undefined' ? localStorage.getItem('gurukul_active_user_email') : null;
      const mockUser = user || (activeEmail ? { email: activeEmail } : null);
      const targetUid = user ? user.uid : 'guest';
      const synced = await syncStudentProgressFromFirestore(targetUid);
      const authGrade = synced.selectedGrade || getAuthoritativeClassForUser(mockUser, targetUid);
      setProgress({
        ...synced,
        selectedGrade: authGrade
      });
    });

    const handleGradeChanged = () => {
      const authUser = auth.currentUser;
      const activeEmail = typeof window !== 'undefined' ? localStorage.getItem('gurukul_active_user_email') : null;
      const mockUser = authUser || (activeEmail ? { email: activeEmail } : null);
      const targetUid = authUser ? authUser.uid : 'guest';
      const prog = getStudentProgress(targetUid);
      const authGrade = prog.selectedGrade || getAuthoritativeClassForUser(mockUser, targetUid);
      setProgress((prev) => ({ ...prev, selectedGrade: authGrade }));
    };

    window.addEventListener('gradeChanged', handleGradeChanged);
    return () => {
      unsubscribe();
      window.removeEventListener('gradeChanged', handleGradeChanged);
    };
  }, []);

  useEffect(() => {
    async function loadData() {
      try {
        setLoadingHierarchy(true);
        setHierarchyError(null);
        const data = await getCurriculumHierarchy();
        if (data && data.length > 0) {
          setHierarchy(data);
        } else {
          setHierarchy([]);
          setHierarchyError('Curriculum hierarchy data is currently unavailable.');
        }
      } catch (e: any) {
        console.error('Failed to load curriculum hierarchy:', e);
        setHierarchyError('Failed to connect to authoritative curriculum registry.');
      } finally {
        setLoadingHierarchy(false);
      }
    }
    loadData();
  }, []);

  // Selected Grade Source of Truth
  const selectedGrade = progress.selectedGrade || '5';
  const isGradeInHierarchy = hierarchy.some((item: any) => String(item.grade) === String(selectedGrade));
  const gradeData = hierarchy.find((item: any) => String(item.grade) === String(selectedGrade));
  const rawSubjects = gradeData?.subjects || [];

  // Validate lastActivity against hierarchy
  const lastAct = progress.lastActivity;
  let isValidLastActivity = false;
  let continueUrl = '/subjects';
  let continueSubjectTitle = '';
  let continueChapterTitle = '';

  if (lastAct && lastAct.grade && lastAct.subject && lastAct.chapter_id && rawSubjects.length > 0) {
    const subjMatch = rawSubjects.find((s: any) =>
      s.subject?.toLowerCase() === lastAct.subject.toLowerCase() ||
      s.canonical_subject?.toLowerCase() === lastAct.subject.toLowerCase()
    );
    if (subjMatch) {
      let foundCh: any = null;
      (subjMatch.books || []).forEach((b: any) => {
        (b.units || []).forEach((u: any) => {
          const ch = (u.chapters || []).find((c: any) => c.chapter_id === lastAct.chapter_id);
          if (ch) foundCh = ch;
        });
      });

      if (foundCh) {
        isValidLastActivity = true;
        continueSubjectTitle = subjMatch.subject || lastAct.subject;
        continueChapterTitle = foundCh.chapter_title || foundCh.chapter_id;
        continueUrl = buildCurriculumUrl({
          grade: String(lastAct.grade),
          subject: lastAct.subject,
          book: lastAct.book || 'main',
          part: lastAct.part || 'main',
          unit: lastAct.unit || 'U01',
          chapter_id: lastAct.chapter_id
        });
      }
    }
  }

  // Load Real Flashcards dynamically for validated active chapter
  useEffect(() => {
    async function loadRealFlashcards() {
      if (!isValidLastActivity || !lastAct) {
        setRealFlashcards([]);
        setFlashcardError(null);
        return;
      }

      const currentToken = ++reqIdRef.current;
      try {
        setLoadingFlashcards(true);
        setFlashcardError(null);
        const res = await CurriculumApiClient.fetchContent({
          grade: String(lastAct.grade),
          subject: lastAct.subject,
          book: lastAct.book || 'main',
          part: lastAct.part || 'main',
          unit: lastAct.unit || 'U01',
          chapter_id: lastAct.chapter_id,
          content_type: 'flashcards'
        });

        if (currentToken !== reqIdRef.current) return;

        let cards: any[] = [];
        if (Array.isArray(res.data)) {
          cards = res.data;
        } else if (res.data && Array.isArray(res.data.flashcards)) {
          cards = res.data.flashcards;
        } else if (res.data && (res.data.front || res.data.back)) {
          cards = [res.data];
        }

        const validCards = cards.filter(c => c && (c.front || c.word || c.term) && (c.back || c.definition || c.meaning));
        setRealFlashcards(validCards);
        setFlashcardIdx(0);
        setFlashcardFlipped(false);
      } catch (e: any) {
        if (currentToken === reqIdRef.current) {
          setRealFlashcards([]);
          setFlashcardError(e.message || 'Failed to load chapter flashcards.');
        }
      } finally {
        if (currentToken === reqIdRef.current) {
          setLoadingFlashcards(false);
        }
      }
    }
    loadRealFlashcards();
  }, [isValidLastActivity, lastAct]);

  const handleGradeChange = async (newGrade: string) => {
    const targetUid = currentUser?.uid || 'guest';
    const updated = await saveSelectedGradePreference(newGrade, targetUid);
    setProgress(updated.state);
    setGradeModalOpen(false);
    window.dispatchEvent(new Event('gradeChanged'));
  };

  const studentName = currentUser?.displayName || currentUser?.email?.split('@')[0] || 'Learner';
  const todayLocalDateStr = new Date().toLocaleDateString('en-CA');

  const validEventIds = new Set<string>();
  const todayValidEvents = (progress.eventsLedger || []).filter((e: any) => {
    if (!e || !e.timestamp || isNaN(new Date(e.timestamp).getTime())) return false;
    const eventDate = new Date(e.timestamp).toLocaleDateString('en-CA');
    if (eventDate !== todayLocalDateStr) return false;

    const key = e.event_id || `${e.type}_${e.chapter_id}_${e.timestamp}`;
    if (validEventIds.has(key)) return false;
    validEventIds.add(key);

    return ['quiz_completion', 'chapter_completion', 'flashcard_review'].includes(e.type);
  });

  const todayEventsCount = todayValidEvents.length;
  const currentCard = realFlashcards.length > 0 ? realFlashcards[flashcardIdx] : null;

  // Gamification Metrics
  const xpPoints = (progress.completedChapters.length * 100) + (progress.quizScores.length * 50) + (todayEventsCount * 20);
  const currentLevel = Math.floor(xpPoints / 250) + 1;
  const levelProgressXp = xpPoints % 250;

  return (
    <div className="w-full max-w-full px-4 sm:px-8 py-6 space-y-8 bg-[#F5F6F8] min-h-screen">
      {/* Student Gamified Hero Banner (Ultra-Modern High-Tech 2026 Design System) */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-teal-950 text-white p-6 sm:p-10 shadow-2xl border border-white/10 select-none">
        <div className="absolute right-0 top-0 w-[500px] h-[500px] bg-gradient-to-br from-teal-500/20 via-indigo-500/10 to-purple-500/0 rounded-full blur-3xl pointer-events-none -mr-32 -mt-32" />
        <div className="absolute inset-0 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:24px_24px] opacity-15 pointer-events-none" />

        <div className="relative z-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-teal-500/20 backdrop-blur-md border border-teal-400/40 text-xs font-black uppercase tracking-wider text-teal-200 shadow-lg">
              <Sparkles className="w-4 h-4 text-amber-300 animate-bounce" />
              <span>WELCOME BACK, {studentName.toUpperCase()}!</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {currentUser?.email?.includes('admin') ? (
                <button
                  onClick={() => setGradeModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white text-slate-950 text-xs font-black shadow-lg hover:bg-teal-50 transition-all cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5 text-teal-600" /> Class {selectedGrade} • Switch Grade
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/15 backdrop-blur-md text-white text-xs font-black border border-white/20 shadow-md">
                  <GraduationCap className="w-4 h-4 text-teal-300" />
                  <span>Class {selectedGrade} Authoritative Student</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight text-white drop-shadow-sm">
                NCERT Class {selectedGrade} <span className="bg-gradient-to-r from-teal-300 via-emerald-300 to-indigo-200 bg-clip-text text-transparent">Curriculum &amp; Board Examination</span> Portal
              </h2>
              <p className="text-teal-100/90 text-xs sm:text-sm font-semibold leading-relaxed">
                Study official NCERT textbook chapters, master literature &amp; STEM concepts, and practice CBSE board exam model papers with senior educator marking schemes.
              </p>
            </div>
            <div className="hidden lg:block w-40 h-32 shrink-0 opacity-95">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/illustrations/learning_welcome.svg"
                alt="Learning Welcome Illustration"
                className="w-full h-full object-contain filter drop-shadow-lg"
              />
            </div>
          </div>

          {/* Stat Badges Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
            <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 space-y-0.5">
              <div className="text-[10px] font-mono font-black uppercase text-teal-300 tracking-wider">BOARD COMPLIANCE</div>
              <div className="text-sm font-black text-white">CBSE / NCERT 2024–25 Verified</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 space-y-0.5">
              <div className="text-[10px] font-mono font-black uppercase text-amber-300 tracking-wider">CURRICULUM MASTERY</div>
              <div className="text-sm font-black text-white">{progress.completedChapters.length} Chapters Completed</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 space-y-0.5 col-span-2 sm:col-span-1">
              <div className="text-[10px] font-mono font-black uppercase text-indigo-300 tracking-wider">PEDAGOGICAL FRAMEWORK</div>
              <div className="text-sm font-black text-white">NCF-SE / NEP 2020 Level 4</div>
            </div>
          </div>

          {/* 1-Click Resume Learning Hero Card */}
          {isValidLastActivity && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/20 via-indigo-500/20 to-teal-500/20 backdrop-blur-md border border-amber-400/40 flex flex-wrap items-center justify-between gap-3 shadow-xl mt-4">
              <div className="space-y-0.5">
                <span className="text-[10px] font-mono font-black text-amber-300 uppercase tracking-widest flex items-center gap-1">
                  <Play className="w-3.5 h-3.5 text-amber-300 fill-amber-300 animate-pulse" /> CONTINUE WHERE YOU LEFT OFF
                </span>
                <p className="text-sm font-black text-white">{continueSubjectTitle}: {continueChapterTitle}</p>
              </div>
              <Link
                href={continueUrl}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-200 text-slate-950 font-black text-xs shadow-xl hover:scale-105 transition-all flex items-center gap-2 cursor-pointer shrink-0 border border-white/40"
              >
                Resume Lesson ➔
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Class Selector Modal for Admin */}
      {gradeModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full border border-slate-200 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-extrabold text-slate-900 text-base">Select Admin Grade</h3>
              <button onClick={() => setGradeModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              {['5', '6', '7'].map((g) => (
                <button
                  key={g}
                  onClick={() => handleGradeChange(g)}
                  className={`w-full p-4 rounded-2xl border text-left font-bold text-sm transition-all flex items-center justify-between ${
                    String(selectedGrade) === g
                      ? 'bg-teal-50 border-teal-300 text-teal-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>NCERT Class {g}</span>
                  {String(selectedGrade) === g && <Check className="w-4 h-4 text-teal-600" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Loading / Error States for Hierarchy */}
      {loadingHierarchy && (
        <div className="p-12 text-center text-slate-500 bg-white rounded-3xl border border-slate-200 shadow-sm flex items-center justify-center gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
          <span className="text-sm font-bold">Loading Class {selectedGrade} curriculum modules...</span>
        </div>
      )}

      {hierarchyError && !loadingHierarchy && (
        <div className="p-6 rounded-3xl bg-amber-50 border border-amber-200 text-amber-900 text-sm font-semibold flex items-center gap-3 shadow-sm">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
          <span>{hierarchyError}</span>
        </div>
      )}

      {/* Class Subject Workspaces Quick Access Grid */}
      {!loadingHierarchy && rawSubjects.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono font-black uppercase tracking-wider text-slate-600 flex items-center gap-2">
              <Layers className="w-4 h-4 text-teal-600" /> CLASS {selectedGrade} SUBJECT WORKSPACES
            </h3>

            <Link href="/subjects" className="text-xs font-black text-teal-700 hover:text-teal-900 hover:underline flex items-center gap-1">
              <span>View All Subjects</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {rawSubjects.map((subjObj: any) => {
              const canonSubj = (subjObj.canonical_subject || subjObj.subject || '').toLowerCase().replace(/\s+/g, '');
              const displayName = subjObj.subject || canonSubj;
              const theme = SUBJECT_THEMES[canonSubj] || SUBJECT_THEMES['english'];
              const totalChs = (subjObj.books || []).reduce((acc: number, b: any) => acc + (b.units || []).reduce((uAcc: number, u: any) => uAcc + (u.chapters || []).length, 0), 0);

              return (
                <Link
                  key={canonSubj}
                  href={`/subjects?subject=${canonSubj}`}
                  className="p-6 rounded-3xl border border-slate-200/90 bg-white hover:border-teal-400 shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 group cursor-pointer space-y-4 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between">
                    <div className={`w-12 h-12 rounded-2xl ${theme.badgeBg} flex items-center justify-center text-2xl shadow-inner shrink-0 group-hover:scale-110 transition-transform`}>
                      <span>{theme.emoji}</span>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-[10px] font-black uppercase tracking-wider font-mono">
                      NCERT Module
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-base sm:text-lg font-black text-slate-900 capitalize group-hover:text-teal-700 transition-colors">
                      {displayName}
                    </h4>
                    <p className="text-xs text-slate-500 font-semibold">
                      {totalChs} Interactive Textbook Chapters
                    </p>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                      <span>Curriculum Modules</span>
                      <span className="text-teal-700 font-extrabold">{totalChs} / {totalChs} Active</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-teal-500 to-emerald-500 rounded-full w-full" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
}
