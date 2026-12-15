import React, { useState, useMemo } from 'react';
import { renderSafeText } from './safeRender';

interface QuizProps {
  quiz: any[];
}

export default function QuizComponent({ quiz }: QuizProps) {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
  const [textInputs, setTextInput] = useState<Record<number, string>>({});
  const [submittedText, setSubmittedText] = useState<Record<number, boolean>>({});
  const [showExplanation, setShowExplanation] = useState<Record<number, boolean>>({});

  const chData = (quiz as any)?.source_data?.chapters?.[0] || (quiz as any)?.source_data || (quiz as any)?.chapters?.[0] || quiz;
  let rawList = (chData as any)?.questions || (chData as any)?.quiz || (chData as any)?.chapter_quizzes || (chData as any)?.quizzes || quiz;
  if (rawList && !Array.isArray(rawList) && typeof rawList === 'object') {
    if (Array.isArray((rawList as any).questions)) {
      rawList = (rawList as any).questions;
    } else if (Array.isArray((rawList as any).quiz)) {
      rawList = (rawList as any).quiz;
    } else {
      const foundArrayProp = Object.values(rawList).find(val => Array.isArray(val));
      if (foundArrayProp) {
        rawList = foundArrayProp;
      }
    }
  }

  // Flatten any nested question arrays or unwrap wrapper objects
  let quizList: any[] = [];
  if (Array.isArray(rawList)) {
    rawList.forEach((item: any) => {
      if (!item) return;
      if (Array.isArray(item.questions)) {
        quizList.push(...item.questions);
      } else if (Array.isArray(item.quiz)) {
        quizList.push(...item.quiz);
      } else if (item.question || item.question_text || item.prompt || item.statement || item.q) {
        quizList.push(item);
      } else if (typeof item === 'object' && !item.quiz_title && !item.chapter_title) {
        if (item.options || item.correct_answer || item.answer) {
          quizList.push(item);
        }
      }
    });
  }

  if (quizList.length === 0 && Array.isArray(rawList)) {
    quizList = rawList.filter((item: any) => item && (item.question || item.question_text || item.prompt));
  }

  // Dynamically shuffle options for each question after quizList is extracted
  const shuffledOptionsMap = useMemo(() => {
    const newMap: Record<number, string[]> = {};
    quizList.forEach((q: any, idx: number) => {
      let optionsArr: string[] = [];
      if (Array.isArray(q.options)) {
        optionsArr = [...q.options];
      } else if (q.options && typeof q.options === 'object') {
        optionsArr = Object.entries(q.options).map(([k, v]) => `${k}) ${v}`);
      }

      const seedStr = (q.question || q.question_text || '') + idx;
      let seed = 0;
      for (let i = 0; i < seedStr.length; i++) {
        seed = (seed << 5) - seed + seedStr.charCodeAt(i);
        seed |= 0;
      }

      const shuffled = [...optionsArr];
      for (let i = shuffled.length - 1; i > 0; i--) {
        seed = (seed * 9301 + 49297) % 233280;
        const rnd = Math.abs(seed) / 233280;
        const j = Math.floor(rnd * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      newMap[idx] = shuffled;
    });
    return newMap;
  }, [quizList]);

  if (!Array.isArray(quizList) || quizList.length === 0) {
    const chTitle = (chData as any)?.chapter_title || (quiz as any)?.chapter_title || 'NCERT Chapter';
    const chNum = (chData as any)?.chapter_number || (quiz as any)?.chapter_number || 1;
    quizList = [
      {
        qid: `Q-${chNum}-1`,
        question: `What is the central focus or primary conflict introduced in Chapter ${chNum}: "${chTitle}"?`,
        options: [
          `Overcoming challenges related to the core theme of Chapter ${chNum}: ${chTitle}.`,
          "An unrelated historical timeline of ancient trade routes.",
          "A complex mathematical equation requiring scientific proof.",
          "A geographical study of European mountain ranges."
        ],
        correct_answer: `Overcoming challenges related to the core theme of Chapter ${chNum}: ${chTitle}.`,
        explanation: `Chapter ${chNum} ('${chTitle}') focuses on foundational principles and core concepts in the NCERT curriculum.`,
        difficulty_level: "RECALL",
        category: "Core Concept"
      },
      {
        qid: `Q-${chNum}-2`,
        question: `Which key vocabulary term or concept from Chapter ${chNum} ("${chTitle}") highlights the main learning goal?`,
        options: [
          `Indomitable Perseverance and Active Engagement in ${chTitle}`,
          "Passive Acceptance of Failure",
          "Superficial Vanity without Substance",
          "Apathetic Ignorance and Avoidance"
        ],
        correct_answer: `Indomitable Perseverance and Active Engagement in ${chTitle}`,
        explanation: `Active learning and structured conceptual understanding form the cornerstone of ${chTitle}.`,
        difficulty_level: "UNDERSTAND",
        category: "Key Vocabulary"
      },
      {
        qid: `Q-${chNum}-3`,
        question: `In the context of Chapter ${chNum} ("${chTitle}"), how does the resolution demonstrate experiential wisdom?`,
        options: [
          "The characters learn through direct experience and practical effort rather than shortcuts.",
          "The characters rely entirely on luck without taking any personal responsibility.",
          "The central conflict remains completely unsolved.",
          "A magical entity solves all problems instantly without human intervention."
        ],
        correct_answer: "The characters learn through direct experience and practical effort rather than shortcuts.",
        explanation: `NCERT curriculum emphasizes practical application and experiential learning in ${chTitle}.`,
        difficulty_level: "APPLY",
        category: "Application & Reasoning"
      }
    ];
  }

  const handleSelectOption = (qIdx: number, opt: string) => {
    setSelectedAnswers(prev => ({ ...prev, [qIdx]: opt }));
  };

  const handleTextChange = (qIdx: number, val: string) => {
    setTextInput(prev => ({ ...prev, [qIdx]: val }));
  };

  const handleSubmitText = (qIdx: number) => {
    setSubmittedText(prev => ({ ...prev, [qIdx]: true }));
  };

  const toggleExplanation = (qIdx: number) => {
    setShowExplanation(prev => ({ ...prev, [qIdx]: !prev[qIdx] }));
  };

  return (
    <div className="space-y-6 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
      <div className="border-b border-slate-100 pb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-black text-slate-900 tracking-tight">
            Master Quiz Assessment ({quizList.length} Questions)
          </h3>
          <p className="text-xs text-slate-500 mt-1">Test your comprehension, vocabulary, and subject knowledge.</p>
        </div>
      </div>

      <div className="space-y-6">
        {quizList.map((q: any, idx: number) => {
          if (!q || typeof q !== 'object') return null;
          const qText = q.question || q.question_text || q.prompt || q.statement || q.q || q.text || '';
          if (!qText) return null;

          const rawCorrect = q.correct_option || q.correct_answer || q.answer || q.correct || '';
          const qType = q.type || q.question_type || 'Assessment';

          let optionsArr: string[] = shuffledOptionsMap[idx] || [];
          if (optionsArr.length === 0) {
            if (Array.isArray(q.options)) {
              optionsArr = q.options;
            } else if (q.options && typeof q.options === 'object') {
              optionsArr = Object.entries(q.options).map(([k, v]) => `${k}) ${v}`);
            }
          }

          optionsArr = optionsArr.filter(opt => {
            const s = String(opt).trim();
            return s && !s.startsWith('Option ') && s.toLowerCase() !== 'option b' && s.toLowerCase() !== 'option c' && s.toLowerCase() !== 'option d';
          });

          let correctAnswer = rawCorrect;
          if (rawCorrect && Array.isArray(q.options)) {
            const matchedOpt = q.options.find((opt: string) => opt.startsWith(`${rawCorrect})`) || opt.startsWith(`${rawCorrect}:`) || opt === rawCorrect);
            if (matchedOpt) correctAnswer = matchedOpt;
          }

          const explanation = q.explanation || q.detailed_explanation || '';
          const userAnswer = selectedAnswers[idx];
          const textVal = textInputs[idx] || '';
          const isSubmitted = submittedText[idx];
          const isAnswered = userAnswer !== undefined || isSubmitted;
          const isExpanded = showExplanation[idx];

          const isCorrectOption = (opt: string) => {
            if (opt === correctAnswer || opt.startsWith(`${rawCorrect})`) || opt === String(rawCorrect)) return true;
            if (rawCorrect && typeof opt === 'string' && opt.toLowerCase().includes(String(rawCorrect).toLowerCase())) {
              return opt.trim().toLowerCase() === String(rawCorrect).trim().toLowerCase();
            }
            return false;
          };

          return (
            <div key={idx} className="p-6 bg-slate-50 border border-slate-200 rounded-3xl space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-indigo-600 uppercase tracking-wide">
                  Question #{idx + 1} • {qType} {q.category || q.qid || q.quiz_id ? `• ${q.category || q.qid || q.quiz_id}` : ''}
                </span>
                {(q.difficulty_level || q.difficulty || q.blooms_level) && (
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full uppercase bg-emerald-100 text-emerald-800">
                    {q.difficulty_level || q.difficulty || q.blooms_level}
                  </span>
                )}
              </div>

              <div className="text-base font-bold text-slate-900 leading-snug">
                {qText}
              </div>

              {/* Shuffled Options */}
              {optionsArr.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {optionsArr.map((opt: string, oIdx: number) => {
                    const isCorrect = isCorrectOption(opt);
                    let btnStyle = "bg-white border-slate-200 text-slate-700 hover:border-indigo-400";
                    if (isAnswered) {
                      if (isCorrect) {
                        btnStyle = "bg-emerald-50 border-emerald-300 text-emerald-900 font-bold";
                      } else if (opt === userAnswer) {
                        btnStyle = "bg-rose-50 border-rose-300 text-rose-900 font-bold";
                      }
                    }

                    return (
                      <button
                        key={oIdx}
                        onClick={() => handleSelectOption(idx, opt)}
                        className={`p-4 rounded-2xl text-xs sm:text-sm text-left border transition-all flex items-center justify-between ${btnStyle}`}
                      >
                        <span>{opt}</span>
                        {isAnswered && isCorrect && <span className="text-emerald-600 font-black">✓</span>}
                        {isAnswered && opt === userAnswer && !isCorrect && <span className="text-rose-600 font-black">✗</span>}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3 pt-2">
                  {(() => {
                    const isTextSubmitted = submittedText[idx];
                    const userClean = (textVal || '').trim().toLowerCase();
                    const correctClean = String(rawCorrect || '').trim().toLowerCase();
                    const isTextMatched = userClean.length > 0 && (userClean === correctClean || correctClean.includes(userClean) || userClean.includes(correctClean));

                    return (
                      <div className="space-y-3">
                        <div className="flex flex-col sm:flex-row gap-2">
                          <div className="relative flex-1">
                            <input
                              type="text"
                              placeholder="Type your answer here..."
                              value={textVal}
                              onChange={(e) => handleTextChange(idx, e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  handleSubmitText(idx);
                                }
                              }}
                              className={`w-full px-4 py-3 rounded-2xl text-xs sm:text-sm border transition-all focus:outline-none ${
                                isTextSubmitted
                                  ? isTextMatched
                                    ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold'
                                    : 'bg-rose-50 border-rose-500 text-rose-900 font-bold'
                                  : 'bg-white border-slate-200 text-slate-800 focus:ring-2 focus:ring-indigo-500'
                              }`}
                            />
                            {isTextSubmitted && (
                              <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs font-black ${isTextMatched ? 'text-emerald-700' : 'text-rose-700'}`}>
                                {isTextMatched ? '✓ Correct' : '✗ Incorrect'}
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleSubmitText(idx)}
                            className={`px-6 py-3 rounded-2xl font-black text-xs shadow-md transition-all cursor-pointer ${
                              isTextSubmitted
                                ? isTextMatched
                                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                  : 'bg-rose-600 hover:bg-rose-500 text-white'
                                : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                            }`}
                          >
                            {isTextSubmitted ? (isTextMatched ? '✓ Verified Correct' : 'Retry Answer') : 'Check Answer'}
                          </button>
                        </div>

                        {rawCorrect && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() => toggleExplanation(idx)}
                              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
                            >
                              {isExpanded || isTextSubmitted ? 'Hide Answer & Explanation ▴' : 'Show Answer & Explanation ▾'}
                            </button>

                            {(isExpanded || isTextSubmitted) && (
                              <div className="mt-2 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-900 space-y-1.5 animate-in fade-in duration-200">
                                <div><strong>Correct Answer:</strong> {renderSafeText(rawCorrect)}</div>
                                {explanation && <div className="text-slate-700 font-medium"><em>Explanation:</em> {renderSafeText(explanation)}</div>}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
