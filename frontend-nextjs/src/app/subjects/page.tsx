'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import {
  BookOpen,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  ChevronRight,
  Layers,
  Search,
  AlertCircle,
  Loader2,
  GraduationCap,
  Calculator,
  FlaskConical,
  Globe,
  Feather
} from 'lucide-react';
import { getCurriculumHierarchy, getFallbackHierarchy, buildCurriculumUrl } from '../../lib/curriculumClient';
import {
  getStudentProgress,
  syncStudentProgressFromFirestore,
  saveSelectedGradePreference,
  getAuthoritativeClassForUser
} from '../../lib/studentProgressStore';

interface SubjectTheme {
  icon: any;
  emoji: string;
  bgGradient: string;
  borderColor: string;
  badgeBg: string;
  badgeText: string;
  pillBg: string;
  pillHoverBg: string;
  pillText: string;
  pillBorder: string;
  btnBg: string;
  btnHoverBg: string;
  accentText: string;
}

const SUBJECT_THEMES: Record<string, SubjectTheme> = {
  english: {
    icon: BookOpen,
    emoji: '📘',
    bgGradient: 'from-indigo-50/90 via-purple-50/40 to-white',
    borderColor: 'border-indigo-200/90 hover:border-indigo-400',
    badgeBg: 'bg-indigo-100',
    badgeText: 'text-indigo-800',
    pillBg: 'bg-indigo-50/80',
    pillHoverBg: 'hover:bg-indigo-600 hover:text-white',
    pillText: 'text-indigo-950',
    pillBorder: 'border-indigo-200/80 hover:border-indigo-500',
    btnBg: 'bg-indigo-600',
    btnHoverBg: 'hover:bg-indigo-500',
    accentText: 'text-indigo-700'
  },
  hindi: {
    icon: Feather,
    emoji: '📜',
    bgGradient: 'from-amber-50/90 via-orange-50/40 to-white',
    borderColor: 'border-amber-200/90 hover:border-amber-400',
    badgeBg: 'bg-amber-100',
    badgeText: 'text-amber-800',
    pillBg: 'bg-amber-50/80',
    pillHoverBg: 'hover:bg-amber-600 hover:text-white',
    pillText: 'text-amber-950',
    pillBorder: 'border-amber-200/80 hover:border-amber-500',
    btnBg: 'bg-amber-600',
    btnHoverBg: 'hover:bg-amber-500',
    accentText: 'text-amber-800'
  },
  mathematics: {
    icon: Calculator,
    emoji: '📐',
    bgGradient: 'from-emerald-50/90 via-teal-50/40 to-white',
    borderColor: 'border-emerald-200/90 hover:border-emerald-400',
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-emerald-800',
    pillBg: 'bg-emerald-50/80',
    pillHoverBg: 'hover:bg-emerald-600 hover:text-white',
    pillText: 'text-emerald-950',
    pillBorder: 'border-emerald-200/80 hover:border-emerald-500',
    btnBg: 'bg-emerald-600',
    btnHoverBg: 'hover:bg-emerald-500',
    accentText: 'text-emerald-800'
  },
  maths: {
    icon: Calculator,
    emoji: '📐',
    bgGradient: 'from-emerald-50/90 via-teal-50/40 to-white',
    borderColor: 'border-emerald-200/90 hover:border-emerald-400',
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-emerald-800',
    pillBg: 'bg-emerald-50/80',
    pillHoverBg: 'hover:bg-emerald-600 hover:text-white',
    pillText: 'text-emerald-950',
    pillBorder: 'border-emerald-200/80 hover:border-emerald-500',
    btnBg: 'bg-emerald-600',
    btnHoverBg: 'hover:bg-emerald-500',
    accentText: 'text-emerald-800'
  },
  science: {
    icon: FlaskConical,
    emoji: '🧪',
    bgGradient: 'from-cyan-50/90 via-sky-50/40 to-white',
    borderColor: 'border-cyan-200/90 hover:border-cyan-400',
    badgeBg: 'bg-cyan-100',
    badgeText: 'text-cyan-800',
    pillBg: 'bg-cyan-50/80',
    pillHoverBg: 'hover:bg-cyan-600 hover:text-white',
    pillText: 'text-cyan-950',
    pillBorder: 'border-cyan-200/80 hover:border-cyan-500',
    btnBg: 'bg-cyan-600',
    btnHoverBg: 'hover:bg-cyan-500',
    accentText: 'text-cyan-800'
  },
  socialscience: {
    icon: Globe,
    emoji: '🌍',
    bgGradient: 'from-rose-50/90 via-pink-50/40 to-white',
    borderColor: 'border-rose-200/90 hover:border-rose-400',
    badgeBg: 'bg-rose-100',
    badgeText: 'text-rose-800',
    pillBg: 'bg-rose-50/80',
    pillHoverBg: 'hover:bg-rose-600 hover:text-white',
    pillText: 'text-rose-950',
    pillBorder: 'border-rose-200/80 hover:border-rose-500',
    btnBg: 'bg-rose-600',
    btnHoverBg: 'hover:bg-rose-500',
    accentText: 'text-rose-800'
  }
};

export default function SubjectsPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [hierarchy, setHierarchy] = useState<any[]>(() => getFallbackHierarchy());
  const [loading, setLoading] = useState<boolean>(false);
  const [authLoaded, setAuthLoaded] = useState<boolean>(false);
  const [hierarchyError, setHierarchyError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedGrade, setSelectedGrade] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const activeGrade = localStorage.getItem('gurukul_active_grade');
      if (activeGrade) return activeGrade;
      const activeEmail = localStorage.getItem('gurukul_active_user_email');
      if (activeEmail) return getAuthoritativeClassForUser({ email: activeEmail }, 'guest');
    }
    return '8';
  });
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('all');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const subj = params.get('subject');
      if (subj) {
        setSelectedSubjectFilter(subj.toLowerCase().replace(/\s+/g, ''));
      }
    }
  }, []);

  useEffect(() => {
    async function loadData() {
      try {
        const isCloudHost = typeof window !== 'undefined' && !window.location.hostname.includes('localhost') && !window.location.hostname.includes('127.0.0.1');
        if (isCloudHost) {
          setHierarchy(getFallbackHierarchy());
          return;
        }
        const data = await getCurriculumHierarchy();
        if (data && data.length > 0) {
          setHierarchy(data);
        }
      } catch (e) {
        setHierarchy(getFallbackHierarchy());
      }
    }

    loadData();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      const activeEmail = typeof window !== 'undefined' ? localStorage.getItem('gurukul_active_user_email') : null;
      const mockUser = user || (activeEmail ? { email: activeEmail } : null);
      const targetUid = user ? user.uid : 'guest';
      const synced = await syncStudentProgressFromFirestore(targetUid);
      const authGrade = synced.selectedGrade || getAuthoritativeClassForUser(mockUser, targetUid);
      setSelectedGrade(authGrade);
      setAuthLoaded(true);
    });

    const handleGradeChanged = () => {
      const authUser = auth.currentUser;
      const activeEmail = typeof window !== 'undefined' ? localStorage.getItem('gurukul_active_user_email') : null;
      const mockUser = authUser || (activeEmail ? { email: activeEmail } : null);
      const targetUid = authUser ? authUser.uid : 'guest';
      const prog = getStudentProgress(targetUid);
      setSelectedGrade(prog.selectedGrade || getAuthoritativeClassForUser(mockUser, targetUid));
    };

    window.addEventListener('gradeChanged', handleGradeChanged);
    return () => {
      unsubscribe();
      window.removeEventListener('gradeChanged', handleGradeChanged);
    };
  }, []);

  const handleGradeSelect = async (g: string) => {
    setSelectedGrade(g);
    const targetUid = currentUser ? currentUser.uid : 'guest';
    await saveSelectedGradePreference(g, targetUid);
  };

  const selectedGradeData = hierarchy.find((item: any) => String(item.grade) === String(selectedGrade));
  const allSubjectsList = selectedGradeData?.subjects || [];
  const rawSubjects = selectedSubjectFilter === 'all'
    ? allSubjectsList
    : allSubjectsList.filter((s: any) => {
        const canon = (s.canonical_subject || s.subject || '').toLowerCase().replace(/[\s_]+/g, '');
        const targetFilter = selectedSubjectFilter.toLowerCase().replace(/[\s_]+/g, '');
        if (targetFilter === 'science') {
          return canon === 'science' || canon === 'sci';
        }
        if (targetFilter.includes('social')) {
          return canon.includes('social') || canon.includes('soc');
        }
        return canon === targetFilter || (s.subject || '').toLowerCase().trim() === selectedSubjectFilter.toLowerCase().trim();
      });

  if (loading || !authLoaded) {
    return (
      <div className="p-16 max-w-7xl mx-auto text-center text-slate-400 bg-slate-900/80 rounded-3xl border border-white/10 shadow-2xl flex flex-col items-center justify-center my-12 space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-teal-400" />
        <span className="text-xs font-black text-white">Loading your NCERT Class Curriculum...</span>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-8 bg-slate-950 text-white min-h-screen relative select-none">
      {/* Background Ambient Glow Effects */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-teal-500/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[140px] pointer-events-none" />

      {/* Header Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 border border-white/10 p-6 sm:p-10 shadow-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-teal-500/20 text-teal-300 text-xs font-black border border-teal-400/40 shadow-lg">
              <Sparkles className="w-4 h-4 text-amber-300 animate-bounce" /> NCERT Interactive Curriculum
            </div>
            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
              Subject Explorer — <span className="bg-gradient-to-r from-teal-300 via-emerald-300 to-indigo-200 bg-clip-text text-transparent">Class {selectedGrade}</span>
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm font-semibold max-w-2xl">
              Explore your Class {selectedGrade} subjects and tap any chapter to start learning immediately with zero-omission precision!
            </p>
          </div>

          {/* Search Bar */}
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chapters or topics..."
              className="w-full pl-11 pr-4 py-3 rounded-2xl bg-slate-900/90 border border-white/20 text-xs text-white placeholder-slate-400 font-bold focus:outline-none focus:ring-2 focus:ring-teal-400 shadow-xl transition-all"
            />
          </div>
        </div>

        {/* Subject Filter Pills Bar */}
        {allSubjectsList.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 bg-slate-900/80 p-2.5 rounded-2xl border border-white/15 shadow-xl backdrop-blur-md">
            <button
              onClick={() => setSelectedSubjectFilter('all')}
              className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                selectedSubjectFilter === 'all'
                  ? 'bg-gradient-to-r from-teal-500 to-emerald-600 text-white shadow-lg shadow-teal-500/30'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10'
              }`}
            >
              All Subjects ({allSubjectsList.length})
            </button>
            {allSubjectsList.map((s: any) => {
              const canon = (s.canonical_subject || s.subject || '').toLowerCase().replace(/\s+/g, '');
              const isSel = selectedSubjectFilter === canon;
              const theme = SUBJECT_THEMES[canon] || SUBJECT_THEMES['english'];

              return (
                <button
                  key={canon}
                  onClick={() => setSelectedSubjectFilter(canon)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer capitalize ${
                    isSel
                      ? 'bg-gradient-to-r from-teal-500 to-emerald-600 text-white shadow-lg shadow-teal-500/30'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10'
                  }`}
                >
                  <span>{theme.emoji}</span>
                  <span>{s.subject || canon}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Class Switcher Badge */}
        {currentUser?.email?.includes('admin') ? (
          <div className="flex items-center gap-2 bg-slate-900/80 p-2 rounded-2xl border border-white/15 shadow-md w-fit">
            <span className="text-xs font-black text-slate-300 px-2 flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-teal-400" /> Admin Class Switcher:
            </span>
            {['5', '6', '7', '8', '9'].map((g) => (
              <button
                key={g}
                onClick={() => handleGradeSelect(g)}
                className={`px-4 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  selectedGrade === g
                    ? 'bg-teal-500 text-white shadow-md'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300'
                }`}
              >
                Class {g}
              </button>
            ))}
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-slate-900/80 border border-teal-400/40 text-teal-200 text-xs font-extrabold shadow-md">
            <GraduationCap className="w-4 h-4 text-teal-400" />
            <span>Assigned Class: <strong className="font-mono text-teal-300">Class {selectedGrade}</strong></span>
          </div>
        )}
      </div>

      {loading && (
        <div className="p-16 text-center text-slate-400 bg-slate-900/80 rounded-3xl border border-white/10 shadow-xl flex items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-teal-400" />
          <span className="text-sm font-black text-white">Loading Class {selectedGrade} Subject Workspaces...</span>
        </div>
      )}

      {hierarchyError && !loading && (
        <div className="p-8 text-center bg-slate-900/80 rounded-3xl border border-amber-500/30 text-amber-200 shadow-xl space-y-3">
          <AlertCircle className="w-10 h-10 text-amber-400 mx-auto" />
          <h3 className="text-base font-black text-white">Curriculum Hierarchy Unavailable</h3>
          <p className="text-xs text-amber-200/90 font-medium">{hierarchyError}</p>
        </div>
      )}

      {!loading && !hierarchyError && rawSubjects.length === 0 && (
        <div className="p-16 text-center text-slate-400 bg-slate-900/80 rounded-3xl border border-white/10 shadow-xl">
          <p className="text-sm font-extrabold text-white">No subjects currently available for Class {selectedGrade} hierarchy.</p>
        </div>
      )}

      {!loading && !hierarchyError && rawSubjects.length > 0 && (() => {
        const expandedSubjectCards: any[] = [];
        rawSubjects.forEach((subjectObj: any) => {
          const canonSubj = (subjectObj.canonical_subject || subjectObj.subject || '').toLowerCase().replace(/\s+/g, '');
          const books = subjectObj.books || [];

          if (books.length > 1) {
            books.forEach((bookObj: any, bIdx: number) => {
              const bookPart = bookObj.part || (bIdx === 0 ? 'part1' : 'part2');
              const bookTitle = bookObj.book_title || `${subjectObj.subject} Part ${bIdx + 1}`;
              expandedSubjectCards.push({
                cardKey: `${canonSubj}_${bookPart}`,
                canonical_subject: canonSubj,
                subject: bookTitle,
                books: [bookObj]
              });
            });
          } else {
            expandedSubjectCards.push({
              cardKey: canonSubj,
              canonical_subject: canonSubj,
              subject: subjectObj.subject || canonSubj,
              books: books
            });
          }
        });

        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {expandedSubjectCards.map((subjectObj: any) => {
              const canonSubj = (subjectObj.canonical_subject || subjectObj.subject || '').toLowerCase().replace(/\s+/g, '');
              const displayName = subjectObj.subject || canonSubj;
              const books = subjectObj.books || [];

              const theme = SUBJECT_THEMES[canonSubj] || SUBJECT_THEMES['english'];

              const allChapters: any[] = [];
              let firstChapterItem: any = null;

              books.forEach((bookObj: any) => {
                const bookId = bookObj.book_id || canonSubj;
                const partId = bookObj.part || 'main';

                (bookObj.units || []).forEach((unitObj: any) => {
                  const unitId = unitObj.unit || 'U01';

                  (unitObj.chapters || []).forEach((chObj: any) => {
                    const chItem = {
                      grade: String(selectedGrade),
                      subject: canonSubj,
                      book: bookId,
                      part: partId,
                      unit: unitId,
                      chapter_id: chObj.chapter_id,
                      chapter_number: chObj.chapter_number,
                      chapter_title: chObj.chapter_title || chObj.chapter_id
                    };
                    allChapters.push(chItem);
                    if (!firstChapterItem) {
                      firstChapterItem = chItem;
                    }
                  });
                });
              });

              const filteredChs = searchQuery.trim()
                ? allChapters.filter((c) =>
                    c.chapter_title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    c.chapter_id.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                : allChapters;

              const launchUrl = firstChapterItem
                ? buildCurriculumUrl(firstChapterItem)
                : null;

              return (
                <div
                  key={subjectObj.cardKey || canonSubj}
                  className="rounded-3xl border border-white/15 bg-slate-900/90 backdrop-blur-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6 shadow-2xl hover:border-teal-400 hover:shadow-teal-500/20 hover:-translate-y-2 transition-all duration-300 group"
                >
                  <div className="space-y-5">
                    {/* Card Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-600 text-white flex items-center justify-center text-2xl font-black shadow-lg shadow-teal-500/30 border border-white/20 shrink-0 group-hover:scale-110 transition-transform">
                          <span>{theme.emoji}</span>
                        </div>
                        <div>
                          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight capitalize group-hover:text-teal-300 transition-colors">
                            Class {selectedGrade} {displayName}
                          </h2>
                          <p className="text-xs font-extrabold text-teal-300/90 mt-0.5">NCERT Standard Study Track</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 px-3.5 py-1.5 bg-teal-500/20 rounded-full border border-teal-400/40 text-xs font-mono font-black text-teal-200 shadow-lg">
                        <CheckCircle2 className="w-4 h-4 text-teal-300" />
                        <span>{allChapters.length} Modules Ready</span>
                      </div>
                    </div>

                    {/* Chapter Selector Grid */}
                    <div className="space-y-3">
                      <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-400 font-mono flex items-center gap-2">
                        <Layers className="w-4 h-4 text-teal-400" /> SELECT A CHAPTER TO STUDY:
                      </h3>

                      {filteredChs.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1 no-scrollbar">
                          {filteredChs.map((ch) => {
                            const chapterUrl = buildCurriculumUrl(ch);
                            const chNumDisplay = ch.chapter_number || ch.chapter_id.slice(-2);
                            return (
                              <Link
                                key={ch.chapter_id}
                                href={chapterUrl}
                                className="text-xs px-4 py-3 rounded-2xl border border-white/15 bg-white/10 hover:bg-gradient-to-r hover:from-teal-500 hover:to-emerald-600 hover:text-white text-slate-100 font-bold transition-all flex items-center justify-between group/link shadow-md hover:scale-[1.02] cursor-pointer"
                              >
                                <span className="flex items-center gap-2 truncate">
                                  <span className="font-mono font-black text-teal-300 group-hover/link:text-white shrink-0">{chNumDisplay}.</span>
                                  <span className="truncate">{ch.chapter_title}</span>
                                </span>
                                <ChevronRight className="w-4 h-4 text-teal-300 group-hover/link:text-white shrink-0 ml-1 transition-transform group-hover/link:translate-x-0.5" />
                              </Link>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 font-bold italic p-3 bg-white/5 rounded-2xl border border-white/10">No chapters matching &ldquo;{searchQuery}&rdquo;</p>
                      )}
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>{allChapters.length} / {allChapters.length} Active Modules</span>
                    </div>

                    {launchUrl ? (
                      <Link
                        href={launchUrl}
                        className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-teal-400 via-emerald-400 to-teal-300 hover:from-teal-300 hover:to-emerald-200 text-slate-950 font-black text-xs uppercase tracking-wider shadow-xl hover:scale-105 transition-all cursor-pointer border border-white/30"
                      >
                        <span>Start Chapter 1</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    ) : (
                      <button disabled className="px-6 py-3.5 rounded-2xl bg-white/10 text-slate-500 font-black text-xs cursor-not-allowed">
                        Unavailable
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        );
      })()}
    </div>
  );
}
