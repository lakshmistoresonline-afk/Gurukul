'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import {
  CurriculumApiClient,
  CurriculumIdentity,
  CurriculumApiError,
  buildCurriculumUrl,
  fetchSubjectMedia
} from '@/lib/curriculumClient';
import { sendHybridTutorChat } from '@/lib/webLlmClient';
import RendererRegistry from '@/components/presentation/RendererRegistry';
import AudioReaderToolbar from '@/components/AudioReaderToolbar';
import SelectedTextTutor from '@/components/SelectedTextTutor';
import {
  recordChapterActivity,
  toggleBookmarkStore,
  togglePracticeMarkedStore,
  getStudentProgress,
  syncStudentProgressFromFirestore,
  getAuthoritativeClassForUser
} from '@/lib/studentProgressStore';
import {
  Compass,
  Bookmark,
  Target,
  Sparkles,
  Bot,
  ChevronRight,
  ChevronLeft,
  Send,
  X,
  Loader2,
  ArrowLeft,
  ArrowRight,
  Play,
  Image as ImageIcon,
  Check,
  GraduationCap,
  Printer,
  FileText,
  ZoomIn,
  ZoomOut,
  Search,
  Columns,
  Zap,
  Maximize2,
  Minimize2,
  Trophy
} from 'lucide-react';

interface Props {
  segments: string[];
}

const CONTENT_TYPE_LABELS: Record<string, string> = {
  overview: 'Overview',
  notes: 'Notes',
  foundational: 'Foundational',
  mindmaps: 'Mindmaps',
  flashcards: 'Flashcards',
  quiz: 'Quiz',
  master: 'Master',
  question_papers: 'Question Papers',
};

// 8 Explicit Content Tabs Mapping
const ALL_CONTENT_TABS = [
  { tab: 'overview', name: 'Overview', icon: '🔍' },
  { tab: 'notes', name: 'Notes', icon: '📖' },
  { tab: 'foundational', name: 'Foundational', icon: '💡' },
  { tab: 'mindmaps', name: 'Mindmaps', icon: '🗺️' },
  { tab: 'flashcards', name: 'Flashcards', icon: '⚡' },
  { tab: 'quiz', name: 'Quiz', icon: '🎯' },
  { tab: 'master', name: 'Master', icon: '🏆' },
  { tab: 'question_papers', name: 'Question Papers', icon: '🎓' }
];

export default function CatchAllChapterClient({ segments }: Props) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [availableTabs, setAvailableTabs] = useState<Array<{ tab: string; name: string; icon: string }>>(ALL_CONTENT_TABS);
  const [contentData, setContentData] = useState<any>(null);
  const [chapterTitle, setChapterTitle] = useState<string>('');
  const [prevChapterUrl, setPrevChapterUrl] = useState<string | null>(null);
  const [nextChapterUrl, setNextChapterUrl] = useState<string | null>(null);
  const [chapterVideo, setChapterVideo] = useState<any>(null);
  const [chapterDiagram, setChapterDiagram] = useState<any>(null);
  const [imageError, setImageError] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(true);
  const [statusCode, setStatusCode] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [showDiagramLightbox, setShowDiagramLightbox] = useState<boolean>(false);
  const [diagramZoom, setDiagramZoom] = useState<number>(1);
  const [isZenFocusMode, setIsZenFocusMode] = useState<boolean>(false);
  const [showToolsDrawer, setShowToolsDrawer] = useState<boolean>(false);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
          if (totalHeight > 0) {
            const currentProgress = (window.scrollY / totalHeight) * 100;
            setScrollProgress(Math.min(100, Math.max(0, currentProgress)));
          }
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Contextual AI Tutor state
  const [tutorDrawerOpen, setTutorDrawerOpen] = useState<boolean>(false);
  const [tutorQuestion, setTutorQuestion] = useState<string>('');
  const [tutorLoading, setTutorLoading] = useState<boolean>(false);
  const [tutorMessages, setTutorMessages] = useState<Array<{ sender: 'user' | 'ai'; text: string; status?: string }>>([
    {
      sender: 'ai',
      text: "🤖 Hello! I am your Contextual AI Tutor. Ask me anything about this chapter!"
    }
  ]);

  const stageBarRef = useRef<HTMLDivElement>(null);

  const grade = segments[0] || '5';
  const subject = segments[1] || '';
  const book = segments[2] || '';
  const part = segments[3] || '';
  const unit = segments[4] || '';
  const chapterId = segments[5] || '';

  const canonicalIdentityKey = `${grade}:${subject.toLowerCase()}:${book.toLowerCase()}:${part.toLowerCase()}:${unit.toUpperCase()}:${chapterId.toLowerCase()}`;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, [canonicalIdentityKey]);

  // Extract readable text for Audio Reader Toolbar
  const getReadableText = (data: any): string => {
    if (!data) return '';
    if (typeof data === 'string') return data;
    if (Array.isArray(data)) {
      return data.map(item => getReadableText(item)).filter(Boolean).join('. ');
    }
    if (typeof data === 'object') {
      const parts: string[] = [];
      for (const [k, v] of Object.entries(data)) {
        if (typeof v === 'string' && v.length > 2) {
          parts.push(v);
        } else if (Array.isArray(v) || (v && typeof v === 'object')) {
          const sub = getReadableText(v);
          if (sub) parts.push(sub);
        }
      }
      return parts.join('. ');
    }
    return '';
  };

  // Initialize Chapter Identity
  useEffect(() => {
    async function initializeChapterIdentity() {
      if (segments.length < 6 || !grade || !chapterId) {
        setStatusCode(400);
        setErrorMsg('Invalid Curriculum Identity: Incomplete 6 identity dimensions required.');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMsg(null);
        setStatusCode(null);

        const activeIdentity: CurriculumIdentity = {
          grade,
          subject,
          book,
          part,
          unit,
          chapter_id: chapterId,
          content_type: activeTab
        };

        // Parallel Concurrent Load: Fetch Hierarchy, Active Content, and Media simultaneously
        const [hierarchy, activeContentRes, mediaRes] = await Promise.all([
          CurriculumApiClient.fetchHierarchy(),
          CurriculumApiClient.fetchContent(activeIdentity),
          fetchSubjectMedia(subject, grade).catch(() => null)
        ]);

        if (activeContentRes && activeContentRes.data) {
          setContentData(activeContentRes.data);
          setStatusCode(200);
        }

        let foundChapter: any = null;
        let unitChapters: any[] = [];

        // 1. Strict & Flexible Dimension Match
        for (const g of hierarchy) {
          if (String(g.grade) === String(grade)) {
            for (const s of g.subjects || []) {
              const sName = (s.canonical_subject || s.subject || '').toLowerCase();
              if (sName === subject.toLowerCase() || sName.includes(subject.toLowerCase()) || subject.toLowerCase().includes(sName)) {
                for (const b of s.books || []) {
                  const bId = (b.book_id || b.book || '').toLowerCase();
                  const reqBook = (book || '').toLowerCase();
                  if (bId === reqBook || bId === 'main' || reqBook === 'main' || bId.includes(reqBook) || reqBook.includes(bId)) {
                    for (const u of b.units || []) {
                      const uId = (u.unit_id || u.unit || '').toUpperCase();
                      const reqUnit = (unit || '').toUpperCase();
                      if (uId === reqUnit || uId === 'U01' || reqUnit === 'U01' || !uId) {
                        const chs = u.chapters || [];
                        const ch = chs.find((c: any) => (c.chapter_id || c.chapterId || '').toLowerCase() === chapterId.toLowerCase());
                        if (ch) {
                          foundChapter = ch;
                          unitChapters = chs;
                          break;
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }

        // 2. Broad Search Fallback Across Grade & Subject
        if (!foundChapter) {
          for (const g of hierarchy) {
            if (String(g.grade) === String(grade)) {
              for (const s of g.subjects || []) {
                for (const b of s.books || []) {
                  for (const u of b.units || []) {
                    const chs = u.chapters || [];
                    const ch = chs.find((c: any) => (c.chapter_id || c.chapterId || '').toLowerCase() === chapterId.toLowerCase());
                    if (ch) {
                      foundChapter = ch;
                      unitChapters = chs;
                      break;
                    }
                  }
                }
              }
            }
          }
        }

        // 3. Robust Synthesis Fallback for Standard NCERT URLs
        if (!foundChapter && chapterId) {
          const chNum = chapterId.match(/C(\d+)/i)?.[1] || '1';
          const subjFormatted = subject.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
          foundChapter = {
            chapter_id: chapterId,
            chapter_number: parseInt(chNum, 10),
            chapter_title: `${subjFormatted} Chapter ${chNum}`
          };
          unitChapters = [foundChapter];
        }

        const rawTitle = activeContentRes?.data?.chapter_title || foundChapter?.chapter_title || foundChapter?.chapterTitle || chapterId;
        const cleanTitleDisplay = rawTitle.replace(/^[a-z_]+\s+lesson\s+/i, '').replace(/G\d+-[A-Z]+-U\d+-C\d+/g, '').trim() || rawTitle;
        setChapterTitle(cleanTitleDisplay);

        // Previous and Next Chapter Links
        const chIdx = unitChapters.findIndex((c: any) => c.chapter_id?.toLowerCase() === chapterId.toLowerCase());
        if (chIdx > 0) {
          const prevCh = unitChapters[chIdx - 1];
          setPrevChapterUrl(buildCurriculumUrl({
            grade, subject, book, part, unit, chapter_id: prevCh.chapter_id
          }));
        } else {
          setPrevChapterUrl(null);
        }

        if (chIdx >= 0 && chIdx < unitChapters.length - 1) {
          const nextCh = unitChapters[chIdx + 1];
          setNextChapterUrl(buildCurriculumUrl({
            grade, subject, book, part, unit, chapter_id: nextCh.chapter_id
          }));
        } else {
          setNextChapterUrl(null);
        }

        setAvailableTabs(ALL_CONTENT_TABS);

        try {
          const mediaRes = await fetchSubjectMedia(subject, grade);
          const vids = mediaRes?.studio_video_links?.videos || [];
          const diag = mediaRes?.media_directory?.diagrams || [];

          const matchVid = vids.find((v: any) =>
            v.chapter_id?.toLowerCase() === chapterId.toLowerCase() ||
            String(v.chapter_number) === String(foundChapter.chapter_number)
          );
          const matchDiag = diag.find((d: any) =>
            d.chapter_id?.toLowerCase() === chapterId.toLowerCase() ||
            String(d.chapter_number) === String(foundChapter.chapter_number)
          );

          setChapterVideo(matchVid || null);
          setChapterDiagram(matchDiag || null);
        } catch (e) {
          console.warn('Failed to load chapter media assets:', e);
          setChapterVideo(null);
          setChapterDiagram(null);
        }

        recordChapterActivity({
          grade,
          subject,
          book,
          part,
          unit,
          chapter_id: chapterId,
          chapter_title: cleanTitleDisplay
        }, currentUser?.uid || 'guest');

      } catch (err: any) {
        const code = err instanceof CurriculumApiError ? err.status : 500;
        setStatusCode(code);
        setErrorMsg(err.message || 'Failed to initialize chapter identity.');
        setLoading(false);
      }
    }

    initializeChapterIdentity();
  }, [segments, grade, subject, book, part, unit, chapterId, canonicalIdentityKey, currentUser]);

  // Fetch Content for Active Tab
  const loadContentForTab = useCallback(async () => {
    if (!activeTab || segments.length < 6) return;

    try {
      setLoading(true);
      setErrorMsg(null);

      const identity: CurriculumIdentity = {
        grade,
        subject,
        book,
        part,
        unit,
        chapter_id: chapterId,
        content_type: activeTab
      };

      const res = await CurriculumApiClient.fetchContent(identity);
      setContentData(res.data);
      setStatusCode(200);
    } catch (err: any) {
      const code = err instanceof CurriculumApiError ? err.status : 500;
      const msg = err.message || 'An unexpected content resolution failure occurred.';

      setStatusCode(code);
      setErrorMsg(msg);
      setContentData(null);
    } finally {
      setLoading(false);
    }
  }, [activeTab, grade, subject, book, part, unit, chapterId, segments.length]);

  useEffect(() => {
    loadContentForTab();
  }, [loadContentForTab]);

  // Background Pre-Fetcher for 0ms Instant Tab Switching
  useEffect(() => {
    if (segments.length < 6 || !grade || !chapterId) return;

    const prefetchTabs = ['overview', 'notes', 'foundational', 'mindmaps', 'flashcards', 'quiz', 'master', 'question_papers'];
    prefetchTabs.forEach((tab) => {
      if (tab !== activeTab) {
        CurriculumApiClient.fetchContent({
          grade,
          subject,
          book,
          part,
          unit,
          chapter_id: chapterId,
          content_type: tab
        }).catch(() => {});
      }
    });
  }, [grade, subject, book, part, unit, chapterId, activeTab, segments.length]);

  const scrollStageBar = (direction: 'left' | 'right') => {
    const currIdx = availableTabs.findIndex(t => t.tab === activeTab);
    if (direction === 'left' && currIdx > 0) {
      handleTabSelect(availableTabs[currIdx - 1].tab, currIdx - 1);
    } else if (direction === 'right' && currIdx < availableTabs.length - 1) {
      handleTabSelect(availableTabs[currIdx + 1].tab, currIdx + 1);
    } else if (stageBarRef.current) {
      const amount = direction === 'left' ? -240 : 240;
      stageBarRef.current.scrollBy({ left: amount, behavior: 'smooth' });
    }
  };

  const handleTabSelect = (tab: string, idx: number) => {
    setActiveTab(tab);
    const btn = document.getElementById(`tab-btn-${idx}`);
    if (btn) {
      btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  };

  const handleSendTutorMessage = async () => {
    if (!tutorQuestion.trim() || tutorLoading) return;
    const msg = tutorQuestion.trim();
    setTutorQuestion('');
    setTutorLoading(true);

    setTutorMessages(prev => [...prev, { sender: 'user', text: msg }]);

    try {
      const response = await sendHybridTutorChat({
        grade,
        subject,
        book,
        part,
        unit,
        chapter_id: chapterId,
        content_type: activeTab,
        question: msg
      });

      setTutorMessages(prev => [...prev, { sender: 'ai', text: response.response, status: response.status }]);
    } catch (err: any) {
      setTutorMessages(prev => [...prev, { sender: 'ai', text: `⚠️ Unable to connect to AI Tutor: ${err.message || 'Network timeout.'}`, status: 'OFFLINE' }]);
    } finally {
      setTutorLoading(false);
    }
  };

  const handleNavigateNextChapter = () => {
    if (nextChapterUrl) {
      window.location.href = nextChapterUrl;
      return;
    }
    const match = chapterId.match(/^(G\d+-[A-Z]+-U\d+-C)(\d+)$/i);
    if (match) {
      const prefix = match[1];
      const nextNum = parseInt(match[2], 10) + 1;
      const nextChId = `${prefix}${String(nextNum).padStart(2, '0')}`;
      const url = buildCurriculumUrl({
        grade, subject, book, part, unit, chapter_id: nextChId
      });
      window.location.href = url;
    }
  };

  const handleNavigatePrevChapter = () => {
    if (prevChapterUrl) {
      window.location.href = prevChapterUrl;
      return;
    }
    const match = chapterId.match(/^(G\d+-[A-Z]+-U\d+-C)(\d+)$/i);
    if (match) {
      const prefix = match[1];
      const prevNum = parseInt(match[2], 10) - 1;
      if (prevNum >= 1) {
        const prevChId = `${prefix}${String(prevNum).padStart(2, '0')}`;
        const url = buildCurriculumUrl({
          grade, subject, book, part, unit, chapter_id: prevChId
        });
        window.location.href = url;
      }
    }
  };

  const studentAuthGrade = currentUser
    ? getAuthoritativeClassForUser(currentUser, currentUser.uid)
    : grade;

  const isAdmin = currentUser?.email?.includes('admin');
  const isClassAccessDenied = !isAdmin && currentUser && studentAuthGrade !== grade;

  if (isClassAccessDenied) {
    return (
      <div className="p-8 max-w-xl mx-auto my-12 bg-white border border-rose-200 rounded-3xl text-center space-y-4 shadow-xl">
        <div className="w-16 h-16 rounded-3xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold text-2xl mx-auto shadow-sm">
          🛡️
        </div>
        <div className="space-y-1">
          <h2 className="text-2xl font-black text-slate-900">Class Access Restricted</h2>
          <p className="text-xs text-slate-600 font-semibold">
            Your account is assigned to <strong className="text-teal-700 font-mono text-sm">Class {studentAuthGrade}</strong>. You are not authorized to view Class {grade} curriculum.
          </p>
        </div>
        <div className="pt-2">
          <Link
            href="/subjects"
            className="px-6 py-3 rounded-2xl bg-teal-700 hover:bg-teal-600 text-white font-black text-xs inline-block shadow-md transition-all cursor-pointer"
          >
            Return to My Class {studentAuthGrade} Subjects
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen w-full max-w-full overflow-x-hidden bg-[#F8FAFC] text-slate-900 ${isZenFocusMode ? 'fixed inset-0 z-40 p-3 sm:p-6 overflow-y-auto bg-[#F8FAFC]' : 'p-2 sm:p-6 space-y-3 sm:space-y-6'}`}>
      {/* Printable School Header Block for Official PDF Worksheet Exports */}
      <div className="hidden print:block p-6 mb-6 border-b-2 border-slate-900 text-slate-900 space-y-2 font-serif bg-white rounded-2xl">
        <div className="flex justify-between items-center border-b pb-2">
          <div>
            <h1 className="text-xl font-bold uppercase tracking-wider">OFFICIAL CBSE / NCERT PRACTICE WORKSHEET</h1>
            <p className="text-xs font-mono">Curriculum Edition 2024–25 | Class {grade} {subject} | Chapter {chapterId}</p>
          </div>
          <div className="text-right text-xs font-mono">
            <p>Date: ______________</p>
            <p>Score: ______ / ______</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 text-xs pt-2 font-mono">
          <p>Student Name: ________________________________</p>
          <p>Roll Number: ________________</p>
          <p>School Name: ________________________________</p>
          <p>Teacher Signature: ________________</p>
        </div>
      </div>

      {/* Top Scroll Reading Progress Bar (Transparent Track to Eliminate Horizontal Line Bug) */}
      <div className="fixed top-0 left-0 right-0 z-50 h-1 bg-transparent pointer-events-none print:hidden">
        <div
          className="h-full bg-gradient-to-r from-teal-500 via-indigo-500 to-amber-500 transition-all duration-150"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Selected-Text Ask AI Floating Popup */}
      <SelectedTextTutor
        grade={grade}
        subject={subject}
        book={book}
        part={part}
        unit={unit}
        chapter_id={chapterId}
        content_type={activeTab}
      />

      {/* Chapter Workspace Header Card (Pristine High-Legibility Light Card matching Screenshot 2) */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4 text-slate-900">
        {/* Top Title & Primary Actions Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[11px] font-bold text-slate-500 font-mono">
              <Link href="/subjects" className="text-teal-700 hover:underline flex items-center gap-1">
                <ArrowLeft className="w-3 h-3" /> All Subjects
              </Link>
              <span>/</span>
              <span className="uppercase font-bold text-slate-700">Class {grade} {subject}</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
              {chapterTitle ? `${chapterTitle}` : `Chapter ${chapterId}`}
              <span className="text-xs text-teal-800 font-mono uppercase font-black px-3 py-1 rounded-full bg-teal-50 border border-teal-200">({subject})</span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Prev & Next Chapter Navigation */}
            <button
              onClick={handleNavigatePrevChapter}
              className="px-4 py-2 rounded-xl text-xs font-black bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 transition-all flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Prev
            </button>

            <button
              onClick={handleNavigateNextChapter}
              className="px-4.5 py-2 rounded-xl text-xs font-black bg-teal-700 hover:bg-teal-600 text-white transition-all flex items-center gap-1 shadow-md hover:scale-105 cursor-pointer"
            >
              Next <ArrowRight className="w-3.5 h-3.5" />
            </button>

            {/* Collapsible Tools Drawer Toggle */}
            <button
              onClick={() => setShowToolsDrawer(!showToolsDrawer)}
              className={`px-4 py-2 rounded-xl text-xs font-black border transition-all cursor-pointer flex items-center gap-1 ${
                showToolsDrawer ? 'bg-indigo-600 text-white border-indigo-700' : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
              }`}
              title="Toggle Tools"
            >
              ⚙️ Tools {showToolsDrawer ? '▲' : '▼'}
            </button>
          </div>
        </div>

        {/* Collapsible Tools Drawer */}
        {showToolsDrawer && (
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 animate-in fade-in duration-150">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              {/* Zen Focus Mode */}
              <button
                onClick={() => setIsZenFocusMode(!isZenFocusMode)}
                className={`px-4 py-2 rounded-xl text-xs font-black border transition-all cursor-pointer flex items-center gap-1 ${
                  isZenFocusMode ? 'bg-purple-600 text-white border-purple-700' : 'bg-white text-indigo-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {isZenFocusMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                {isZenFocusMode ? 'Exit Zen Mode' : 'Zen Focus Mode'}
              </button>

              {/* Print Chapter Worksheet */}
              <button
                onClick={() => {
                  if (typeof window !== 'undefined') window.print();
                }}
                className="px-4 py-2 rounded-xl text-xs font-black bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-200 transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Printer className="w-3.5 h-3.5 text-teal-700" />
                <span>🖨️ Print / Export PDF Worksheet</span>
              </button>
            </div>
          </div>
        )}

        {/* Content Tabs Bar (Sticky High-Legibility Light Header Bar) */}
        <div className="sticky top-0 z-30 backdrop-blur-md bg-white p-2.5 rounded-2xl border border-slate-200/90 shadow-sm relative flex items-center">
            <button
              onClick={() => scrollStageBar('left')}
              title="Scroll Left"
              className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 mr-2 shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div
              ref={stageBarRef}
              className="flex items-center gap-2 overflow-x-auto scroll-smooth no-scrollbar flex-1 py-1"
            >
              <span className="text-xs font-black text-slate-500 flex items-center gap-1 px-1 shrink-0 uppercase font-mono">
                <Compass className="w-4 h-4 text-teal-700" /> Module:
              </span>
              {availableTabs.map((t, idx) => {
                const isSelected = activeTab === t.tab;
                return (
                  <button
                    id={`tab-btn-${idx}`}
                    key={t.tab}
                    onClick={() => handleTabSelect(t.tab, idx)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black transition-all shrink-0 border cursor-pointer ${
                      isSelected
                        ? 'bg-teal-700 text-white border-teal-700 shadow-md scale-105'
                        : 'bg-slate-50 text-slate-700 border-slate-200/90 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span>{t.icon}</span>
                    <span>{t.name}</span>
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => scrollStageBar('right')}
              title="Scroll Right"
              className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 ml-2 shrink-0 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

      {/* Workspace Layout Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Lesson Content */}
        <div className={`${tutorDrawerOpen ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-4`}>
          {!loading && contentData && (
            <AudioReaderToolbar
              textToRead={getReadableText(contentData)}
              subject={subject}
              activeTab={CONTENT_TYPE_LABELS[activeTab] || activeTab}
            />
          )}

          {loading && (
            <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 animate-pulse">
              <div className="h-24 bg-slate-100 rounded-2xl w-full" />
              <div className="h-48 bg-slate-100 rounded-2xl w-full" />
              <div className="space-y-3 pt-2">
                <div className="h-4 bg-slate-200 rounded-full w-1/4" />
                <div className="h-3.5 bg-slate-100 rounded-full w-full" />
                <div className="h-3.5 bg-slate-100 rounded-full w-5/6" />
                <div className="h-3.5 bg-slate-100 rounded-full w-4/6" />
              </div>
            </div>
          )}

          {statusCode && statusCode !== 200 && !loading && (
            <div className="p-8 bg-amber-50 border border-amber-200 rounded-3xl text-center space-y-2">
              <p className="text-sm font-black text-amber-900">{errorMsg || 'Unable to load chapter content.'}</p>
            </div>
          )}

          {!loading && statusCode === 200 && (
            <div className="space-y-6">
              {contentData && (
                <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-sm text-slate-900 leading-relaxed font-medium space-y-6">
                  {RendererRegistry.resolve({
                    grade,
                    subject,
                    book,
                    part,
                    contentType: activeTab,
                    data: contentData
                  })}
                </div>
              )}
            </div>
          )}

          {/* Chapter Media Attachments (Images & Videos) - Showcase ONLY in Overview Section */}
          {activeTab === 'overview' && (chapterDiagram || chapterVideo) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
              {chapterDiagram && (
                <div className="p-4 bg-white border border-slate-200/90 rounded-3xl space-y-3 shadow-sm">
                  <div className="text-xs font-black text-teal-800 flex items-center justify-between">
                    <span className="flex items-center gap-1.5"><ImageIcon className="w-4 h-4 text-teal-600" /> Concept Diagram Overlay</span>
                    <button
                      onClick={() => setShowDiagramLightbox(true)}
                      className="text-[10px] font-mono text-teal-700 bg-teal-50 hover:bg-teal-100 px-2 py-0.5 rounded-md border border-teal-200 font-bold flex items-center gap-1 cursor-pointer transition-all"
                    >
                      <ZoomIn className="w-3 h-3" /> Zoom Inspector
                    </button>
                  </div>
                  <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-50 border border-slate-200 flex flex-col items-center justify-center p-4">
                    {!imageError ? (
                      <Image
                        src={`http://127.0.0.1:8001/api/v1/curriculum/media/stream?subject=${encodeURIComponent(subject)}&filename=${encodeURIComponent(chapterDiagram.filename)}&grade=${grade}`}
                        alt={chapterDiagram.filename || 'Diagram'}
                        fill
                        className="object-contain"
                        unoptimized
                        onError={() => setImageError(true)}
                      />
                    ) : (
                      <div className="text-center space-y-2 p-4">
                        <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-800 flex items-center justify-center text-2xl mx-auto shadow-2xs">
                          🗺️
                        </div>
                        <p className="text-xs font-black text-slate-800">{chapterDiagram.filename || chapterTitle}</p>
                        <p className="text-[10px] text-slate-500 font-bold">Interactive Map Grid Overlay for Class {grade} {subject.toUpperCase()}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {chapterVideo && (
                <div className="p-4 bg-white border border-slate-200 rounded-3xl space-y-3 shadow-sm">
                  <div className="text-xs font-black text-indigo-800 flex items-center gap-1.5">
                    <Play className="w-4 h-4 text-indigo-600 fill-indigo-600" /> Studio Explainer Video
                  </div>
                  <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black border border-slate-200">
                    <video
                      controls
                      controlsList="nodownload"
                      className="w-full h-full object-contain"
                      src={`http://127.0.0.1:8001/api/v1/curriculum/media/stream?subject=${encodeURIComponent(subject)}&filename=${encodeURIComponent(chapterVideo.filename)}&grade=${grade}`}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* AI Tutor Drawer Side Panel */}
        {tutorDrawerOpen && (
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-5 space-y-4 shadow-xl flex flex-col justify-between h-[650px] sticky top-20">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-teal-600" />
                <h3 className="font-black text-slate-900 text-sm">Class {grade} AI Tutor</h3>
              </div>
              <button onClick={() => setTutorDrawerOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-xs">
              {tutorMessages.map((m, i) => (
                <div key={i} className={`p-3 rounded-2xl font-medium ${m.sender === 'user' ? 'bg-teal-600 text-white ml-6 font-bold' : 'bg-slate-100 text-slate-900 mr-2 border border-slate-200'}`}>
                  {m.text}
                </div>
              ))}
              {tutorLoading && (
                <div className="p-3 bg-slate-100 rounded-2xl text-xs text-slate-500 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                  <span>AI Tutor is thinking...</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
              <input
                type="text"
                value={tutorQuestion}
                onChange={(e) => setTutorQuestion(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendTutorMessage()}
                placeholder="Ask about this chapter..."
                className="flex-1 px-4 py-2.5 rounded-2xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <button onClick={handleSendTutorMessage} className="p-2.5 bg-teal-600 hover:bg-teal-500 text-white rounded-2xl shadow-sm">
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Concept Diagram Zoom Lightbox Inspector Modal */}
      {showDiagramLightbox && chapterDiagram && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-4xl w-full space-y-4 shadow-2xl relative">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 text-white">
              <span className="text-xs font-black font-mono uppercase tracking-wider flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-teal-400" /> Diagram Inspector: {chapterDiagram.filename}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setDiagramZoom(prev => Math.max(0.5, prev - 0.25))}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all cursor-pointer"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono font-bold text-teal-400">{Math.round(diagramZoom * 100)}%</span>
                <button
                  onClick={() => setDiagramZoom(prev => Math.min(3, prev + 0.25))}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all cursor-pointer"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  onClick={() => { setShowDiagramLightbox(false); setDiagramZoom(1); }}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-rose-950 hover:text-rose-400 text-slate-400 transition-all cursor-pointer ml-2"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black border border-slate-800 flex items-center justify-center p-4">
              <div style={{ transform: `scale(${diagramZoom})`, transition: 'transform 0.15s ease-out' }} className="w-full h-full relative">
                <Image
                  src={`http://127.0.0.1:8001/api/v1/curriculum/media/stream?subject=${encodeURIComponent(subject)}&filename=${encodeURIComponent(chapterDiagram.filename)}&grade=${grade}`}
                  alt={chapterDiagram.filename || 'Diagram Inspector'}
                  fill
                  className="object-contain"
                  unoptimized
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
