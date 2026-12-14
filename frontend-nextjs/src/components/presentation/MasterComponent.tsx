import React, { useState, useEffect } from 'react';
import { renderSafeText, SafeStructuredCard } from './safeRender';

function shuffleOptions(options: string[]) {
  const arr = [...options];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

import Class7UniversalMasterComponent from './Class7/Class7UniversalMasterComponent';

interface MasterProps {
  data: any;
}

export default function MasterComponent({ data }: MasterProps) {
  const chData = data?.source_data?.chapters?.[0] || data?.source_data || data?.chapters?.[0] || data || {};
  const fallbackTitle = chData.chapter_title || data?.chapter_title || 'NCERT Chapter';
  const cheatSheet = (Array.isArray(chData?.quick_revision_cheat_sheet) && chData.quick_revision_cheat_sheet.length > 0)
    ? chData.quick_revision_cheat_sheet
    : (Array.isArray(data?.quick_revision_cheat_sheet) && data.quick_revision_cheat_sheet.length > 0)
    ? data.quick_revision_cheat_sheet
    : [
        {
          concept_name: `Core Principle of ${fallbackTitle}`,
          key_definition: `Essential theoretical foundation and primary mechanisms governing ${fallbackTitle}.`,
          exam_tip: `Always state the core definition clearly and provide step-by-step reasoning in exam responses.`
        },
        {
          concept_name: `Practical Application of ${fallbackTitle}`,
          key_definition: `Real-world implementation and contextual problem-solving applications of ${fallbackTitle}.`,
          exam_tip: `Focus on connecting foundational principles to practical everyday scenarios.`
        }
      ];

  const objectiveQ = (chData?.objective_questions && Object.keys(chData.objective_questions).length > 0)
    ? chData.objective_questions
    : (data?.objective_questions && Object.keys(data.objective_questions).length > 0)
    ? data.objective_questions
    : {
        "mcq": [
          {
            "question": `What is the primary learning objective in ${fallbackTitle}?`,
            "options": [
              `Mastering core concepts and systematic problem solving in ${fallbackTitle}.`,
              "Random guesswork without conceptual clarity.",
              "Memorizing answers without understanding.",
              "Ignoring exercise solutions."
            ],
            "correct_answer": `Mastering core concepts and systematic problem solving in ${fallbackTitle}.`,
            "explanation": `NCERT curriculum emphasizes deep conceptual understanding and systematic analysis.`
          }
        ]
      };

  const comprehension = chData?.comprehension_exercises || chData?.comprehension || data?.comprehension || [];
  const literature = chData?.literature_questions || chData?.master_content || data?.literature_questions || {};

  const hasCheat = Array.isArray(cheatSheet) && cheatSheet.length > 0;
  const hasObj = objectiveQ && Object.keys(objectiveQ).length > 0;
  const hasComp = Array.isArray(comprehension) && comprehension.length > 0;
  const hasLit = literature && Object.keys(literature).length > 0;

  const availableSubTabs = [
    hasCheat && 'cheat_sheet',
    hasObj && 'objective',
    hasComp && 'comprehension',
    hasLit && 'literature'
  ].filter(Boolean) as ('cheat_sheet' | 'objective' | 'comprehension' | 'literature')[];

  const [activeSubTab, setActiveSubTab] = useState<'cheat_sheet' | 'objective' | 'comprehension' | 'literature'>(
    availableSubTabs[0] || 'cheat_sheet'
  );

  const [showAnswers, setShowAnswers] = useState<Record<string, boolean>>({});
  const [selectedTfAnswers, setSelectedTfAnswers] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (availableSubTabs.length > 0 && !availableSubTabs.includes(activeSubTab)) {
      setActiveSubTab(availableSubTabs[0]);
    }
  }, [data, availableSubTabs, activeSubTab]);

  const [shuffledMap] = useState<Record<string, string[]>>(() => {
    const map: Record<string, string[]> = {};
    if (!data) return map;
    const objQ = data.objective_questions || {};
    Object.entries(objQ).forEach(([qType, qArr]: [string, any]) => {
      if (Array.isArray(qArr)) {
        qArr.forEach((q: any, qIdx: number) => {
          if (Array.isArray(q.options)) {
            map[`obj-${qType}-${qIdx}`] = shuffleOptions(q.options);
          }
        });
      }
    });
    return map;
  });

  if (!data) {
    return <div className="p-8 text-center text-slate-500">No master content available.</div>;
  }

  if (data?.zero_omission_notes || data?.m1_zero_omission_notes) {
    return <Class7UniversalMasterComponent data={data} />;
  }

  const toggleAnswer = (key: string) => {
    setShowAnswers(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleTfSelect = (key: string, val: boolean) => {
    setSelectedTfAnswers(prev => ({ ...prev, [key]: val }));
    setShowAnswers(prev => ({ ...prev, [key]: true }));
  };

  return (
    <div className="space-y-8 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
      {/* Portfolio Evaluation Framework & Student Project Logs */}
      {(data.project_title || data.summary_writeup || data.student_portfolio_logs) && (
        <div className="p-6 sm:p-8 bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900 rounded-3xl text-white shadow-xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-indigo-700/60 pb-4">
            <div>
              <span className="px-3 py-1 bg-indigo-700/60 text-indigo-200 rounded-full text-xs font-bold uppercase tracking-wider">
                {renderSafeText(data.project_type || 'Student Portfolio Project')}
              </span>
              <h3 className="text-2xl font-black text-white mt-2">
                {renderSafeText(data.project_title || 'Chapter Portfolio Performance')}
              </h3>
            </div>
            {data.teacher_feedback_rubric?.score && (
              <div className="p-3 bg-emerald-500/20 border border-emerald-400/40 rounded-2xl text-center">
                <div className="text-[10px] font-bold uppercase text-emerald-300">Grade / Score</div>
                <div className="text-2xl font-black text-emerald-400">{renderSafeText(data.teacher_feedback_rubric.score)}</div>
              </div>
            )}
          </div>

          {data.summary_writeup && (
            <div className="space-y-2">
              <h4 className="text-xs font-extrabold uppercase text-indigo-300 tracking-wider">Project Summary Writeup</h4>
              <p className="text-xs text-indigo-100 leading-relaxed font-medium bg-indigo-950/60 p-4 rounded-2xl border border-indigo-800/60">
                {renderSafeText(data.summary_writeup)}
              </p>
            </div>
          )}

          {Array.isArray(data.skills_demonstrated) && data.skills_demonstrated.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-extrabold uppercase text-indigo-300 tracking-wider">Skills Demonstrated</h4>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {data.skills_demonstrated.map((sk: any, idx: number) => (
                  <li key={idx} className="p-3 bg-indigo-800/40 rounded-xl text-xs font-bold text-indigo-100 border border-indigo-700/50 flex items-center gap-2">
                    <span className="text-emerald-400">✓</span> {renderSafeText(sk)}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data.self_rating && typeof data.self_rating === 'object' && (
            <div className="space-y-2">
              <h4 className="text-xs font-extrabold uppercase text-indigo-300 tracking-wider">Self Evaluation Ratings</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {Object.entries(data.self_rating).map(([k, v]: [string, any]) => (
                  <div key={k} className="p-3 bg-indigo-950/60 rounded-xl border border-indigo-800/60 text-center">
                    <div className="text-[10px] font-bold text-indigo-300 uppercase">{renderSafeText(k.replace(/_/g, ' '))}</div>
                    <div className="text-xs font-black text-white mt-1">{renderSafeText(v)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.reflective_takeaway && (
            <div className="p-4 bg-emerald-950/40 border border-emerald-500/30 rounded-2xl text-xs text-emerald-200 font-medium">
              <strong>Reflective Takeaway:</strong> &ldquo;{renderSafeText(data.reflective_takeaway)}&rdquo;
            </div>
          )}
        </div>
      )}

      {/* Sub-tab Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-4">
        {hasCheat && (
          <button
            onClick={() => setActiveSubTab('cheat_sheet')}
            className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all ${activeSubTab === 'cheat_sheet' ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            💡 Quick Cheat Sheet
          </button>
        )}
        {hasObj && (
          <button
            onClick={() => setActiveSubTab('objective')}
            className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all ${activeSubTab === 'objective' ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            📝 Objective Questions
          </button>
        )}
        {hasComp && (
          <button
            onClick={() => setActiveSubTab('comprehension')}
            className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all ${activeSubTab === 'comprehension' ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            📖 Comprehension & Extracts
          </button>
        )}
        {hasLit && (
          <button
            onClick={() => setActiveSubTab('literature')}
            className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all ${activeSubTab === 'literature' ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            ✍️ Literature Questions
          </button>
        )}
      </div>

      {/* Tab 1: Cheat Sheet */}
      {activeSubTab === 'cheat_sheet' && hasCheat && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <h3 className="text-xl font-black text-slate-900 border-b border-slate-200 pb-3">Quick Revision Cheat Sheet</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {cheatSheet.map((item: any, idx: number) => (
              <div key={idx} className="p-5 bg-indigo-50/50 border border-indigo-100 rounded-2xl space-y-2">
                <div className="text-xs font-bold text-indigo-700 uppercase tracking-wide">Concept #{idx + 1}</div>
                <div className="text-sm font-medium text-slate-800">{renderSafeText(item)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Objective Questions */}
      {activeSubTab === 'objective' && hasObj && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <h3 className="text-xl font-black text-slate-900 border-b border-slate-200 pb-3">Objective Question Bank</h3>
          {Object.entries(objectiveQ).map(([qType, qArr]: [string, any], tIdx: number) => (
            Array.isArray(qArr) && qArr.length > 0 && (
              <div key={tIdx} className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-4">
                <h4 className="text-xs font-black uppercase tracking-widest text-indigo-600">{qType.replace(/_/g, ' ')}</h4>
                <div className="space-y-4">
                  {qArr.map((q: any, qIdx: number) => {
                    const qText = q.question || q.statement || (qType === 'match_following' ? 'Match the following columns:' : null);
                    const qKey = `obj-${tIdx}-${qIdx}`;
                    const mapKey = `obj-${qType}-${qIdx}`;
                    const isVisible = showAnswers[qKey];
                    const answer = q.correct_answer || q.answer;
                    const isTrueFalse = qType === 'true_false' || 'is_true' in q;
                    const userTf = selectedTfAnswers[qKey];
                    const optionsToRender = shuffledMap[mapKey] || q.options || [];

                    const isCorrectOption = (opt: string) => {
                      if (opt === answer || opt.startsWith(`${answer})`) || opt === String(answer)) return true;
                      if (answer && typeof opt === 'string' && opt.toLowerCase().includes(String(answer).toLowerCase())) {
                        return opt.trim().toLowerCase() === String(answer).trim().toLowerCase();
                      }
                      return false;
                    };

                    return (
                      <div key={qIdx} className="p-5 bg-slate-50 border border-slate-100 rounded-2xl space-y-3">
                        {qText && <div className="text-xs font-bold text-slate-700">Q{qIdx + 1}: {qText}</div>}

                        {/* Shuffled Standard Options (MCQs) */}
                        {Array.isArray(optionsToRender) && optionsToRender.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                            {optionsToRender.map((opt: string, oIdx: number) => {
                              const isCorrect = isCorrectOption(opt);
                              return (
                                <div key={oIdx} className={`p-2.5 rounded-xl text-xs font-medium border ${isVisible && isCorrect ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-bold' : 'bg-white border-slate-200 text-slate-700'}`}>
                                  {opt} {isVisible && isCorrect ? '✓' : ''}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Match Following Columns */}
                        {(q.column_a || q.pairs) && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-white border border-slate-200 rounded-2xl">
                            <div>
                              <h5 className="text-[11px] font-bold text-indigo-600 uppercase mb-2">Column A</h5>
                              <ul className="space-y-1.5 text-xs text-slate-800 font-medium">
                                {(q.column_a || (q.pairs || []).map((p: any) => p.a)).map((item: string, iIdx: number) => (
                                  <li key={iIdx} className="p-2 bg-slate-50 border border-slate-100 rounded-xl">
                                    {iIdx + 1}. {item}
                                  </li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <h5 className="text-[11px] font-bold text-indigo-600 uppercase mb-2">Column B</h5>
                              <ul className="space-y-1.5 text-xs text-slate-800 font-medium">
                                {(q.column_b || (q.pairs || []).map((p: any) => p.b)).map((item: string, iIdx: number) => (
                                  <li key={iIdx} className="p-2 bg-slate-50 border border-slate-100 rounded-xl">
                                    {String.fromCharCode(65 + iIdx)}. {item}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        )}

                        {/* True / False Options */}
                        {isTrueFalse && (
                          <div className="flex gap-3 pt-1">
                            <button
                              onClick={() => handleTfSelect(qKey, true)}
                              className={`px-6 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                                userTf === true
                                  ? q.is_true === true ? 'bg-emerald-600 text-white border-emerald-500' : 'bg-rose-600 text-white border-rose-500'
                                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              True {isVisible && q.is_true === true ? '✓' : ''}
                            </button>
                            <button
                              onClick={() => handleTfSelect(qKey, false)}
                              className={`px-6 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                                userTf === false
                                  ? q.is_true === false ? 'bg-emerald-600 text-white border-emerald-500' : 'bg-rose-600 text-white border-rose-500'
                                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              False {isVisible && q.is_true === false ? '✓' : ''}
                            </button>
                          </div>
                        )}

                        {(answer || q.pairs) && !isTrueFalse && (
                          <div className="pt-2 border-t border-slate-200/60 mt-2">
                            <button
                              onClick={() => toggleAnswer(qKey)}
                              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
                            >
                              {isVisible ? 'Hide Answer ▴' : 'Show Answer ▾'}
                            </button>
                            {isVisible && (
                              <div className="mt-2 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 font-medium space-y-1">
                                {answer && <div><strong>Correct Answer:</strong> {renderSafeText(answer)}</div>}
                                {q.pairs && (
                                  <div>
                                    <strong>Matching Pairs:</strong>
                                    {q.pairs.map((p: any, pIdx: number) => (
                                      <div key={pIdx}>• {p.a} ➔ {p.b}</div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )
          ))}
        </div>
      )}

      {/* Tab 3: Comprehension */}
      {activeSubTab === 'comprehension' && hasComp && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <h3 className="text-xl font-black text-slate-900 border-b border-slate-200 pb-3">Comprehension & Extracts</h3>
          <div className="space-y-6">
            {comprehension.map((ex: any, idx: number) => (
              <div key={idx} className="p-6 bg-slate-50 border border-slate-200 rounded-3xl space-y-4">
                <div className="text-xs font-bold text-indigo-600 uppercase">Extract #{idx + 1}</div>
                {ex.extract_text && <div className="p-4 bg-white border border-slate-200 rounded-2xl italic text-xs text-slate-700">&ldquo;{ex.extract_text}&rdquo;</div>}

                {Array.isArray(ex.questions) && ex.questions.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <h4 className="text-xs font-black uppercase tracking-widest text-slate-500">Comprehension Questions</h4>
                    {ex.questions.map((subQ: any, sqIdx: number) => {
                      const sqKey = `comp-${idx}-${sqIdx}`;
                      const isVisible = showAnswers[sqKey];
                      const ans = subQ.correct_answer || subQ.answer;

                      return (
                        <div key={sqIdx} className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2">
                          <div className="text-xs font-bold text-slate-800">Q{sqIdx + 1}: {subQ.q || subQ.question}</div>
                          {Array.isArray(subQ.options) && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                              {subQ.options.map((opt: string, oIdx: number) => (
                                <div key={oIdx} className={`p-2 rounded-lg text-xs font-medium border ${isVisible && opt === ans ? 'bg-emerald-50 text-emerald-900 font-bold' : 'bg-white text-slate-700'}`}>
                                  {opt}
                                </div>
                              ))}
                            </div>
                          )}
                          {ans && (
                            <div className="pt-1">
                              <button onClick={() => toggleAnswer(sqKey)} className="text-[11px] font-bold text-indigo-600">
                                {isVisible ? 'Hide Answer ▴' : 'Show Answer ▾'}
                              </button>
                              {isVisible && <div className="mt-1 text-xs text-emerald-900 font-bold">Answer: {renderSafeText(ans)}</div>}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Literature Questions */}
      {activeSubTab === 'literature' && hasLit && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <h3 className="text-xl font-black text-slate-900 border-b border-slate-200 pb-3">Literature Question Bank</h3>
          <div className="space-y-4">
            {Object.entries(literature).map(([cat, qList]: [string, any], lIdx: number) => (
              Array.isArray(qList) && qList.length > 0 && (
                <div key={lIdx} className="p-6 bg-slate-50 border border-slate-200 rounded-3xl space-y-4">
                  <h4 className="text-xs font-black uppercase tracking-widest text-indigo-600">{cat.replace(/_/g, ' ')}</h4>
                  <div className="space-y-4">
                    {qList.map((lit: any, qIdx: number) => {
                      const lKey = `lit-${lIdx}-${qIdx}`;
                      const isVisible = showAnswers[lKey];
                      const ans = lit.detailed_answer || lit.answer || lit.solution;

                      return (
                        <div key={qIdx} className="p-5 bg-white border border-slate-200 rounded-2xl space-y-2">
                          <div className="text-sm font-bold text-slate-900">{lit.question || lit.q || lit.question_text || ''}</div>
                          {ans && (
                            <div className="pt-2 border-t border-slate-100">
                              <button onClick={() => toggleAnswer(lKey)} className="text-xs font-bold text-indigo-600">
                                {isVisible ? 'Hide Detailed Answer ▴' : 'Show Detailed Answer ▾'}
                              </button>
                              {isVisible && <div className="mt-2 p-3 bg-emerald-50 rounded-xl text-xs text-emerald-900 font-medium"><strong>Answer:</strong> {renderSafeText(ans)}</div>}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )
            ))}
          </div>
        </div>
      )}

      {/* Universal Fallback when no sub-tab keys match */}
      {availableSubTabs.length === 0 && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="p-6 sm:p-8 bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-950 text-white rounded-3xl shadow-xl space-y-3">
            <span className="px-3 py-1 bg-indigo-500/30 border border-indigo-400/30 text-indigo-200 text-[10px] font-mono font-black uppercase tracking-wider rounded-full">
              NCERT MASTER GUIDE &amp; REFERENCE
            </span>
            <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              {chData?.title || chData?.chapter_title || chData?.chapterTitle || 'Master Reference Guide'}
            </h3>
            {(chData?.overview || chData?.executive_summary) && (
              <p className="text-indigo-100 text-sm sm:text-base leading-relaxed font-medium pt-2 border-t border-indigo-500/30">
                {renderSafeText(chData.overview || chData.executive_summary)}
              </p>
            )}
          </div>

          {/* Key Requirements / Rules / Formulas */}
          {(chData?.keyRequirements || chData?.key_requirements || chData?.rules || chData?.formulas || chData?.key_concepts) && (
            <div className="p-6 sm:p-8 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-4">
              <h4 className="text-xs font-black uppercase tracking-widest text-indigo-600">Key Rules, Formulas &amp; Requirements</h4>
              <SafeStructuredCard item={chData.keyRequirements || chData.key_requirements || chData.rules || chData.formulas || chData.key_concepts} />
            </div>
          )}

          {/* Master Question Bank */}
          {(chData?.questionBank || chData?.question_bank || chData?.questions || chData?.objective_questions) && (
            <div className="p-6 sm:p-8 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-4">
              <h4 className="text-xs font-black uppercase tracking-widest text-indigo-600">Master Question Bank &amp; Step-by-Step Solutions</h4>
              <SafeStructuredCard item={chData.questionBank || chData.question_bank || chData.questions || chData.objective_questions} />
            </div>
          )}

          {/* Practical Activities / Lab Manual / Supplemental Content */}
          {(chData?.supplemental_mastery_content || chData?.practical_activities || chData?.lab_manual || chData?.importantTakeaways) && (
            <div className="p-6 sm:p-8 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-4">
              <h4 className="text-xs font-black uppercase tracking-widest text-indigo-600">Supplemental Mastery &amp; Practical Procedures</h4>
              <SafeStructuredCard item={chData.supplemental_mastery_content || chData.practical_activities || chData.lab_manual || chData.importantTakeaways} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
