import React, { useState } from 'react';
import { renderSafeText, SafeStructuredCard } from './safeRender';

interface QuestionPapersProps {
  data: any;
}

function cleanQuestionText(text: string): string {
  if (!text) return '';
  return text
    .replace(/^Q\d+\.\s*/i, '')
    .replace(/^Question\s*\d*[\.:-]?\s*/i, '')
    .replace(/\(\/'[^']+'\)/g, '')
    .replace(/\/[^\/]{2,25}\//g, '')
    .replace(/\[voh-kab-\d+\]/gi, '')
    .replace(/\[voh-kab\]/gi, '')
    .replace(/\(NCF-SE\s*\d*.*?\)/gi, '')
    .replace(/\(NEP\s*\d*.*?\)/gi, '')
    .replace(/NCF-[A-Z]+-\d+[\.\d]*/gi, '')
    .replace(/CH\d+-CON-\d+/gi, '')
    .replace(/Q-G\d+-[A-Z]+-C\d+/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getQuestionCategory(q: any, sectionName: string = ''): string {
  const typeStr = (q.type || q.question_type || sectionName || '').toLowerCase();
  const hasOptions = (Array.isArray(q.options) && q.options.length > 0) || (q.options && typeof q.options === 'object' && Object.keys(q.options).length > 0);

  if (hasOptions || (typeStr.includes('mcq') && hasOptions)) {
    return 'MCQ';
  } else if (typeStr.includes('short') || typeStr.includes('vsa') || typeStr.includes('very short')) {
    return 'Short Answer';
  } else if (typeStr.includes('long') || typeStr.includes('detail') || typeStr.includes('descriptive') || typeStr.includes('case')) {
    return 'Case-Study / Long Answer';
  } else if (typeStr.includes('fill') || typeStr.includes('blank')) {
    return 'Fill in Blanks';
  } else if (typeStr.includes('true') || typeStr.includes('false')) {
    return 'True/False';
  }
  return hasOptions ? 'MCQ' : 'Short Answer';
}

function shuffleOptions(options: string[]) {
  const arr = [...options];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function QuestionPapersComponent({ data }: QuestionPapersProps) {
  const [activeSetIdx, setActiveSetIdx] = useState<number>(-1); // -1 = All Unique Questions
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [showAnswers, setShowAnswers] = useState<Record<string, boolean>>({});

  const [shuffledMap] = useState<Record<string, string[]>>(() => {
    const map: Record<string, string[]> = {};
    if (!data) return map;
    const chData = data?.source_data?.chapters?.[0] || data?.source_data || data?.chapters?.[0] || data || {};
    const rawPapers = chData.question_papers || chData.papers || chData.questions || data.question_papers || data.papers || (Array.isArray(data) ? data : [data]);
    const papers = Array.isArray(rawPapers) ? rawPapers : [rawPapers];

    papers.forEach((paper: any, pIdx: number) => {
      const sections = paper?.sections || paper?.question_banks || (Array.isArray(chData.sections) ? chData.sections : Array.isArray(data.sections) ? data.sections : [paper]);
      if (Array.isArray(sections)) {
        sections.forEach((sec: any, sIdx: number) => {
          const questions = sec?.questions || [];
          if (Array.isArray(questions)) {
            questions.forEach((q: any, qIdx: number) => {
              let opts: string[] = [];
              if (Array.isArray(q.options)) {
                opts = q.options;
              } else if (q.options && typeof q.options === 'object') {
                opts = Object.values(q.options).map(String);
              }

              opts = opts.filter(opt => {
                if (!opt) return false;
                const s = String(opt).toLowerCase();
                return !s.includes('incorrect distractor') && !s.includes('correct ncert grounded answer') && !s.includes('unrelated topic') && !s.includes('irrelevant statement') && !s.includes('false conclusion');
              });

              if (opts.length > 0) {
                map[`${pIdx}-${sIdx}-${qIdx}`] = shuffleOptions(opts);
              }
            });
          }
        });
      }
    });
    return map;
  });

  if (!data) {
    return <div className="p-8 text-center text-slate-500 font-bold text-lg">No question papers are available for this chapter yet.</div>;
  }

  const chData = data?.source_data?.chapters?.[0] || data?.source_data || data?.chapters?.[0] || data || {};
  const rawPapers = chData.question_papers || chData.papers || chData.questions || data.question_papers || data.papers || (Array.isArray(data) ? data : [data]);
  const papers = Array.isArray(rawPapers) ? rawPapers : [rawPapers];

  // Collect and deduplicate all questions across all paper sets
  const seenQuestionTexts = new Set<string>();
  const allUniqueQuestions: Array<{ q: any; pIdx: number; sIdx: number; qIdx: number; sectionName: string; category: string }> = [];

  papers.forEach((paper: any, pIdx: number) => {
    const sections = paper?.sections || paper?.question_banks || (Array.isArray(chData.sections) ? chData.sections : Array.isArray(data.sections) ? data.sections : [paper]);
    if (Array.isArray(sections)) {
      sections.forEach((sec: any, sIdx: number) => {
        const secName = sec.section_name || sec.title || `Section ${sIdx + 1}`;
        if (Array.isArray(sec.questions)) {
          sec.questions.forEach((q: any, qIdx: number) => {
            const rawText = q.question_text || q.question || '';
            const cleanKey = cleanQuestionText(rawText)
              .replace(/\[case study passage set \d+\]/gi, '')
              .replace(/\[case study passage\]/gi, '')
              .trim()
              .toLowerCase();

            if (cleanKey && !seenQuestionTexts.has(cleanKey)) {
              seenQuestionTexts.add(cleanKey);
              const cat = getQuestionCategory(q, secName);
              const cleanedQ = {
                ...q,
                question_text: cleanQuestionText(q.question_text || q.question || '').replace(/\[case study passage set \d+\]\s*/gi, '').trim()
              };
              allUniqueQuestions.push({ q: cleanedQ, pIdx, sIdx, qIdx, sectionName: secName, category: cat });
            }
          });
        }
      });
    }
  });

  // Collect single set questions if specific set is selected
  const singleSetQuestions: Array<{ q: any; pIdx: number; sIdx: number; qIdx: number; sectionName: string; category: string }> = [];
  if (activeSetIdx >= 0 && papers[activeSetIdx]) {
    const p = papers[activeSetIdx];
    const sections = p?.sections || p?.question_banks || (Array.isArray(chData.sections) ? chData.sections : Array.isArray(data.sections) ? data.sections : [p]);
    if (Array.isArray(sections)) {
      sections.forEach((sec: any, sIdx: number) => {
        const secName = sec.section_name || sec.title || `Section ${sIdx + 1}`;
        if (Array.isArray(sec.questions)) {
          sec.questions.forEach((q: any, qIdx: number) => {
            const cat = getQuestionCategory(q, secName);
            singleSetQuestions.push({ q, pIdx: activeSetIdx, sIdx, qIdx, sectionName: secName, category: cat });
          });
        }
      });
    }
  }

  const questionsToDisplay = activeSetIdx >= 0 ? singleSetQuestions : allUniqueQuestions;
  const categories = ['All', 'MCQ', 'Short Answer', 'Case-Study / Long Answer', 'Fill in Blanks', 'True/False'];
  const filteredQuestions = selectedCategory === 'All'
    ? questionsToDisplay
    : questionsToDisplay.filter(item => item.category === selectedCategory);

  const handleSelectOption = (qKey: string, opt: string) => {
    setSelectedOptions(prev => ({ ...prev, [qKey]: opt }));
  };

  const toggleAnswer = (qKey: string) => {
    setShowAnswers(prev => ({ ...prev, [qKey]: !prev[qKey] }));
  };

  const activeSetTitle = activeSetIdx >= 0
    ? (papers[activeSetIdx]?.paper_title || papers[activeSetIdx]?.title || `Set ${activeSetIdx + 1} Examination Paper`)
    : `CHAPTER UNIFIED QUESTION BANK (${allUniqueQuestions.length} UNIQUE QUESTIONS)`;

  return (
    <div className="space-y-8 bg-white p-6 sm:p-10 rounded-3xl border border-slate-200 shadow-sm select-none">
      {/* Paper Set Selector Bar */}
      {papers.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-xs font-mono font-black text-indigo-900 uppercase tracking-wider px-2">
            📋 SELECT EXAMINATION SET:
          </span>
          <button
            type="button"
            onClick={() => { setActiveSetIdx(-1); setSelectedCategory('All'); }}
            className={`px-4.5 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
              activeSetIdx === -1 ? 'bg-indigo-600 text-white shadow-md scale-105' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            All Unique Questions ({allUniqueQuestions.length})
          </button>
          {papers.map((p: any, pIdx: number) => (
            <button
              key={pIdx}
              type="button"
              onClick={() => { setActiveSetIdx(pIdx); setSelectedCategory('All'); }}
              className={`px-4.5 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
                activeSetIdx === pIdx ? 'bg-indigo-600 text-white shadow-md scale-105' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              Set {pIdx + 1} ({p.sections?.reduce((acc: number, s: any) => acc + (s.questions?.length || 0), 0) || 15} Qs)
            </button>
          ))}
        </div>
      )}

      {/* Header */}
      <div className="border-b border-slate-100 pb-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="px-3.5 py-1.5 bg-indigo-50 text-indigo-800 rounded-full text-xs font-black uppercase tracking-wider font-mono border border-indigo-200">
              {activeSetTitle}
            </span>
            <h3 className="text-3xl font-black text-slate-900 tracking-tight mt-2">
              CBSE / NCERT Board Practice Assessment
            </h3>
          </div>
          <div className="flex items-center gap-3 text-xs font-bold text-slate-600 font-mono">
            <span className="px-3 py-1.5 bg-slate-100 rounded-xl">Total Marks: 50</span>
            <span className="px-3 py-1.5 bg-slate-100 rounded-xl">Time: 90 mins</span>
          </div>
        </div>
      </div>

      {/* Question Type Filter Tabs */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-xs font-black tracking-widest text-slate-500 uppercase font-mono">
            Showing Category: {selectedCategory}
          </div>
          <div className="text-xs font-bold text-slate-500 font-mono">
            {filteredQuestions.length} Questions
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {categories.map((cat) => {
            const count = cat === 'All' ? questionsToDisplay.length : questionsToDisplay.filter(item => item.category === cat).length;
            if (count === 0 && cat !== 'All') return null;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4.5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Render Filtered Questions List */}
      <div className="space-y-6">
        {filteredQuestions.length > 0 ? (
          filteredQuestions.map(({ q, pIdx, sIdx, qIdx, sectionName }, index: number) => {
            const qKey = `${pIdx}-${sIdx}-${qIdx}`;
            const isAnswerVisible = showAnswers[qKey];

            const modelAnswer = q.model_answer || q.marking_scheme_answer || q.solution || q.detailed_answer || q.answer || '';
            const correctOption = (typeof q.correct_option === 'string' && q.correct_option) ||
                                 (typeof q.correct_answer === 'string' && q.correct_answer && q.correct_answer.length < 120 ? q.correct_answer : '');
            const explanation = q.explanation || q.marking_scheme_answer || q.marking_scheme || q.marking_scheme_solution || '';
            const keyMarkingPoints = q.key_marking_points || q.value_points || '';
            const rubric = q.rubric || null;

            const correctAnswer = modelAnswer || correctOption || explanation || keyMarkingPoints;
            const displayQuestionText = cleanQuestionText(q.question_text || q.question || JSON.stringify(q));

            let rawOptions = shuffledMap[qKey];
            if (!rawOptions || rawOptions.length === 0) {
              let opts = q.options;
              if (opts && typeof opts === 'object' && !Array.isArray(opts)) {
                opts = Object.values(opts).map(String);
              }
              if (Array.isArray(opts)) {
                rawOptions = shuffleOptions(opts.map(String));
              } else {
                rawOptions = [];
              }
            }

            const optionsToRender = (Array.isArray(rawOptions) ? rawOptions : []).filter((opt: any) => Boolean(opt));

            const isCorrectOption = (opt: string) => {
              if (!correctOption || typeof correctOption !== 'string' || correctOption.trim() === '') {
                return false;
              }
              const cleanOpt = String(opt).trim().toLowerCase();
              const cleanKey = String(correctOption).trim().toLowerCase();

              if (cleanKey.length === 1) {
                return cleanOpt.startsWith(`${cleanKey})`) || cleanOpt.startsWith(`${cleanKey}.`) || cleanOpt === cleanKey;
              }

              if (cleanOpt === cleanKey) return true;
              if (cleanOpt.startsWith(`${cleanKey})`) || cleanOpt.startsWith(`${cleanKey}.`)) return true;

              return false;
            };

            const isMcq = optionsToRender.length > 0;

            return (
              <div key={index} className="p-6 sm:p-8 bg-white border border-slate-200/90 rounded-3xl shadow-sm space-y-4 hover:border-indigo-300 transition-all">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-black text-indigo-700">QUESTION #{index + 1}</span>
                    <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-black uppercase font-mono">{isMcq ? 'MULTIPLE CHOICE' : sectionName}</span>
                  </div>
                  <span className="px-3 py-1 bg-indigo-50 text-indigo-800 rounded-full font-black font-mono border border-indigo-200">[{q.marks || 1} Mark{q.marks > 1 ? 's' : ''}]</span>
                </div>

                <h5 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug">
                  {renderSafeText(displayQuestionText)}
                </h5>

                {/* Shuffled Options if MCQ */}
                {isMcq ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {optionsToRender.map((opt: string, oIdx: number) => {
                      const selectedOpt = selectedOptions[qKey];
                      const isSelected = selectedOpt === opt;
                      const isCorrect = isCorrectOption(opt);
                      const isAnswered = selectedOpt !== undefined;

                      let optStyle = 'bg-slate-50 border-slate-200 text-slate-800 hover:border-indigo-400 cursor-pointer';

                      if (isAnswered || isAnswerVisible) {
                        if (isCorrect) {
                          optStyle = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-black shadow-md';
                        } else if (isSelected && !isCorrect) {
                          optStyle = 'bg-rose-50 border-rose-500 text-rose-950 font-black shadow-md';
                        }
                      } else if (isSelected) {
                        optStyle = 'bg-indigo-50 border-indigo-400 text-indigo-950 font-black shadow-sm';
                      }

                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() => handleSelectOption(qKey, opt)}
                          className={`p-4 rounded-2xl text-sm sm:text-base font-bold border text-left transition-all flex items-center justify-between ${optStyle}`}
                        >
                          <span>{renderSafeText(opt)}</span>
                          {(isAnswered || isAnswerVisible) && isCorrect && <span className="text-emerald-700 font-black text-xs sm:text-sm">✓ Correct</span>}
                          {(isAnswered || isAnswerVisible) && isSelected && !isCorrect && <span className="text-rose-700 font-black text-xs sm:text-sm">✗ Incorrect</span>}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  /* Practice Answer Input Box for Short / Long / Case Study Questions */
                  <div className="pt-2 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Type your response / working steps here..."
                        value={selectedOptions[qKey] || ''}
                        onChange={(e) => handleSelectOption(qKey, e.target.value)}
                        className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm sm:text-base text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={() => toggleAnswer(qKey)}
                        className="px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer shrink-0"
                      >
                        Check Model Answer
                      </button>
                    </div>
                  </div>
                )}

                {/* Marking Scheme / Step-by-step Solution Toggle */}
                {(correctAnswer || modelAnswer || explanation || keyMarkingPoints || rubric) && (
                  <div className="pt-3 border-t border-slate-100 mt-3">
                    <button
                      type="button"
                      onClick={() => toggleAnswer(qKey)}
                      className="text-xs sm:text-sm font-black text-indigo-700 hover:text-indigo-900 transition-colors cursor-pointer"
                    >
                      {isAnswerVisible ? 'Hide Step-by-Step Solution & Marking Scheme ▴' : 'Show Step-by-Step Solution & Marking Scheme ▾'}
                    </button>

                    {isAnswerVisible && (
                      <div className="mt-3 p-5 bg-emerald-50 border border-emerald-200 rounded-2xl text-sm sm:text-base text-emerald-950 space-y-3 animate-in fade-in duration-200">
                        <div className="flex items-center justify-between border-b border-emerald-200/80 pb-2">
                          <span className="font-mono font-black uppercase text-emerald-900 text-xs">
                            🎓 NCERT Senior Educator Commentary &amp; CBSE Marking Scheme
                          </span>
                        </div>

                        {correctAnswer && (
                          <div className="space-y-1">
                            <strong className="text-xs font-black uppercase text-emerald-800 tracking-wider font-mono">Model Answer / Solution:</strong>
                            <div className="font-semibold text-emerald-950 leading-relaxed">
                              {renderSafeText(correctAnswer)}
                            </div>
                          </div>
                        )}

                        {explanation && explanation !== correctAnswer && (
                          <div className="space-y-1 pt-2 border-t border-emerald-200/60">
                            <strong className="text-xs font-black uppercase text-emerald-800 tracking-wider font-mono">Pedagogical Explanation:</strong>
                            <div className="font-semibold text-emerald-950 leading-relaxed">
                              {renderSafeText(explanation)}
                            </div>
                          </div>
                        )}

                        {keyMarkingPoints && (
                          <div className="space-y-1 pt-2 border-t border-emerald-200/60">
                            <strong className="text-xs font-black uppercase text-emerald-800 tracking-wider font-mono">CBSE Examiner Key Marking Points:</strong>
                            <div className="font-semibold text-emerald-950 leading-relaxed">
                              {renderSafeText(keyMarkingPoints)}
                            </div>
                          </div>
                        )}

                        {rubric && (
                          <div className="pt-2 border-t border-emerald-200/60">
                            <strong className="text-xs font-black uppercase text-emerald-800 tracking-wider font-mono block mb-1">Scoring Rubric:</strong>
                            <SafeStructuredCard item={rubric} />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="p-8 text-center text-slate-500 font-bold text-lg">
            No questions found for category: {selectedCategory}.
          </div>
        )}
      </div>
    </div>
  );
}
