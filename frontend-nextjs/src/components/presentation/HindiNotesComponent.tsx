import React, { useState } from 'react';
import { renderSafeText, SafeStructuredCard } from './safeRender';

interface HindiNotesProps {
  data: any;
}

export default function HindiNotesComponent({ data }: HindiNotesProps) {
  const [activeSubTab, setActiveSubTab] = useState<string>('summary');

  if (!data) {
    return <div className="p-8 text-center text-slate-400 font-bold">कोई नोट्स उपलब्ध नहीं हैं।</div>;
  }

  const chData = data?.source_data?.chapters?.[0] || data?.source_data || data?.chapters?.[0] || data || {};

  const genre = chData.genre || data.genre || '';
  const author = chData.author_or_poet || chData.author || data.author || '';

  const section1About = chData.section_1_about_author_and_theme || {};
  const authorIntro = section1About.author_introduction || chData.author_introduction || '';
  const centralIdea = section1About.chapter_central_idea || chData.chapter_central_idea || chData.overview || chData.summary || chData.core_summary || '';

  const section2Vocab = chData.section_2_exhaustive_word_meanings || chData.exhaustive_vocabulary || chData.vocabulary || chData.key_terms || [];
  const section3Stanzas = chData.section_3_stanza_or_paragraph_explanations || chData.detailed_summary_and_explanation || chData.paragraphs || [];
  const section4Grammar = chData.section_4_language_and_grammar_भाषा_की_बात || chData.comprehensive_grammar || chData.grammar || {};
  const section5Exercises = chData.section_5_textbook_exercise_solutions_प्रश्न_उत्तर || chData.question_bank || [];

  return (
    <div className="space-y-6 text-white">
      {/* Sub-Section Selector Tabs Bar */}
      <div className="flex flex-wrap gap-2 bg-slate-900/90 p-3 rounded-2xl border border-white/15 shadow-2xl backdrop-blur-2xl">
        <button
          onClick={() => setActiveSubTab('summary')}
          className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
            activeSubTab === 'summary'
              ? 'bg-gradient-to-r from-teal-400 via-emerald-400 to-teal-300 text-slate-950 shadow-lg shadow-teal-500/30'
              : 'bg-white/5 text-slate-200 hover:bg-white/10 border border-white/10'
          }`}
        >
          📖 सारांश एवं भावार्थ (Summary &amp; Theme)
        </button>

        {Array.isArray(section3Stanzas) && section3Stanzas.length > 0 && (
          <button
            onClick={() => setActiveSubTab('stanzas')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeSubTab === 'stanzas'
                ? 'bg-gradient-to-r from-teal-400 via-emerald-400 to-teal-300 text-slate-950 shadow-lg shadow-teal-500/30'
                : 'bg-white/5 text-slate-200 hover:bg-white/10 border border-white/10'
            }`}
          >
            📜 काव्यांश / गद्यांश व्याख्या ({section3Stanzas.length})
          </button>
        )}

        {Array.isArray(section2Vocab) && section2Vocab.length > 0 && (
          <button
            onClick={() => setActiveSubTab('vocabulary')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeSubTab === 'vocabulary'
                ? 'bg-gradient-to-r from-teal-400 via-emerald-400 to-teal-300 text-slate-950 shadow-lg shadow-teal-500/30'
                : 'bg-white/5 text-slate-200 hover:bg-white/10 border border-white/10'
            }`}
          >
            📚 शब्दार्थ एवं व्याकरण ({section2Vocab.length})
          </button>
        )}

        {((Array.isArray(section4Grammar) && section4Grammar.length > 0) || (typeof section4Grammar === 'object' && Object.keys(section4Grammar).length > 0)) && (
          <button
            onClick={() => setActiveSubTab('grammar')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeSubTab === 'grammar'
                ? 'bg-gradient-to-r from-teal-400 via-emerald-400 to-teal-300 text-slate-950 shadow-lg shadow-teal-500/30'
                : 'bg-white/5 text-slate-200 hover:bg-white/10 border border-white/10'
            }`}
          >
            ✍️ भाषा की बात &amp; व्याकरण
          </button>
        )}

        {Array.isArray(section5Exercises) && section5Exercises.length > 0 && (
          <button
            onClick={() => setActiveSubTab('exercises')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeSubTab === 'exercises'
                ? 'bg-gradient-to-r from-teal-400 via-emerald-400 to-teal-300 text-slate-950 shadow-lg shadow-teal-500/30'
                : 'bg-white/5 text-slate-200 hover:bg-white/10 border border-white/10'
            }`}
          >
            📋 अभ्यास प्रश्नोत्तर ({section5Exercises.length})
          </button>
        )}
      </div>

      {/* Tab 1: Summary & Author Intro */}
      {activeSubTab === 'summary' && (
        <div className="p-6 sm:p-8 bg-slate-900/90 border border-white/15 rounded-3xl shadow-2xl space-y-6 backdrop-blur-2xl animate-in fade-in duration-200">
          <div className="flex flex-wrap items-center gap-3">
            {genre && <span className="px-3 py-1 bg-teal-500/20 text-teal-300 text-xs font-bold rounded-full border border-teal-400/30">विधा: {genre}</span>}
            {author && <span className="px-3 py-1 bg-indigo-500/20 text-indigo-200 text-xs font-bold rounded-full border border-indigo-400/30">रचयिता: {author}</span>}
          </div>

          {authorIntro && (
            <div className="p-5 bg-white/5 border border-white/10 rounded-2xl space-y-2">
              <h4 className="text-xs font-mono font-black uppercase text-teal-300 tracking-wider">कवि / लेखक परिचय</h4>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">{renderSafeText(authorIntro)}</p>
            </div>
          )}

          <div className="p-5 bg-teal-500/15 border border-teal-400/30 rounded-2xl space-y-2">
            <h4 className="text-xs font-mono font-black uppercase text-teal-300 tracking-wider">पाठ का मूल भाव एवं केंद्रीय विचार</h4>
            <p className="text-sm sm:text-base text-white leading-relaxed font-bold">
              {renderSafeText(centralIdea || 'पाठ का मूल भाव एवं सारांश उपलब्ध है।')}
            </p>
          </div>
        </div>
      )}

      {/* Tab 2: Stanzas & Paragraph Explanations */}
      {activeSubTab === 'stanzas' && Array.isArray(section3Stanzas) && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <h3 className="text-xs font-mono font-black uppercase text-teal-300 tracking-wider">काव्यांश / गद्यांश व्याख्या एवं काव्य-सौंदर्य</h3>
          <div className="space-y-4">
            {section3Stanzas.map((st: any, idx: number) => (
              <div key={idx} className="p-6 bg-slate-900/90 border border-white/15 rounded-3xl shadow-2xl space-y-3 backdrop-blur-2xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="text-[11px] font-mono font-black text-teal-300 uppercase">काव्यांश #{st.sequence_no || idx + 1}</span>
                  {st.context_प्रसंग && <span className="text-xs text-indigo-300 font-bold">{renderSafeText(st.context_प्रसंग)}</span>}
                </div>

                {st.original_text_snippet && (
                  <div className="p-4 bg-white/10 border border-white/15 rounded-2xl text-sm font-serif italic text-amber-200">
                    &ldquo;{renderSafeText(st.original_text_snippet)}&rdquo;
                  </div>
                )}

                {st.detailed_explanation_भावार्थ_व्याख्या && (
                  <div className="space-y-1">
                    <h5 className="text-xs font-black text-teal-300 uppercase font-mono">भावार्थ व विस्तृत व्याख्या:</h5>
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-semibold">{renderSafeText(st.detailed_explanation_भावार्थ_व्याख्या)}</p>
                  </div>
                )}

                {Array.isArray(st.poetic_or_literary_specialties_काव्य_सौंदर्य) && st.poetic_or_literary_specialties_काव्य_सौंदर्य.length > 0 && (
                  <div className="pt-2 border-t border-white/10 space-y-1">
                    <h5 className="text-[11px] font-black text-amber-300 uppercase font-mono">काव्य-सौंदर्य व शिल्प पक्ष:</h5>
                    <ul className="list-disc list-inside text-xs text-slate-300 space-y-0.5">
                      {st.poetic_or_literary_specialties_काव्य_सौंदर्य.map((spec: any, sIdx: number) => (
                        <li key={sIdx}>{renderSafeText(spec)}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Vocabulary */}
      {activeSubTab === 'vocabulary' && Array.isArray(section2Vocab) && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <h3 className="text-xs font-mono font-black uppercase text-teal-300 tracking-wider">शब्दार्थ, पर्यायवाची व विलोम शब्द</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {section2Vocab.map((v: any, idx: number) => {
              if (typeof v === 'string') {
                return (
                  <div key={idx} className="p-4 bg-slate-900/90 border border-white/15 rounded-2xl text-xs font-bold text-slate-200">
                    {v}
                  </div>
                );
              }
              return (
                <div key={idx} className="p-5 bg-slate-900/90 border border-white/15 rounded-3xl shadow-xl space-y-2 backdrop-blur-2xl">
                  <div className="text-base font-black text-teal-300">{renderSafeText(v.word || v.term)}</div>
                  <div className="text-xs text-slate-200 font-semibold">अर्थ: {renderSafeText(v.meaning_hindi || v.meaning || v.definition)}</div>
                  {v['synonyms_पर्यायवाची'] && (
                    <div className="text-[11px] text-emerald-300 font-medium">
                      पर्यायवाची: {Array.isArray(v['synonyms_पर्यायवाची']) ? v['synonyms_पर्यायवाची'].join(', ') : renderSafeText(v['synonyms_पर्यायवाची'])}
                    </div>
                  )}
                  {v['antonym_विलोम'] && (
                    <div className="text-[11px] text-rose-300 font-medium">
                      विलोम: {renderSafeText(v['antonym_विलोम'])}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 4: Grammar */}
      {activeSubTab === 'grammar' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <h3 className="text-xs font-mono font-black uppercase text-teal-300 tracking-wider">भाषा की बात एवं व्याकरण</h3>
          {Array.isArray(section4Grammar) ? (
            <div className="space-y-4">
              {section4Grammar.map((g: any, idx: number) => (
                <div key={idx} className="p-6 bg-slate-900/90 border border-white/15 rounded-3xl shadow-2xl space-y-3 backdrop-blur-2xl">
                  <h4 className="text-sm font-black text-teal-300 font-mono">{renderSafeText(g.grammar_topic)}</h4>
                  {g.rule_explanation && <p className="text-xs text-slate-200 leading-relaxed font-semibold">{renderSafeText(g.rule_explanation)}</p>}
                  {Array.isArray(g.textbook_examples_and_solutions) && (
                    <div className="space-y-2 pt-2 border-t border-white/10">
                      {g.textbook_examples_and_solutions.map((ex: any, eIdx: number) => (
                        <div key={eIdx} className="p-3 bg-white/5 border border-white/10 rounded-xl text-xs space-y-1">
                          <div className="font-bold text-amber-200">{renderSafeText(ex.question_or_word)}</div>
                          <div className="text-slate-300">{renderSafeText(ex.solution)}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <SafeStructuredCard item={section4Grammar} />
          )}
        </div>
      )}

      {/* Tab 5: Exercises */}
      {activeSubTab === 'exercises' && Array.isArray(section5Exercises) && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <h3 className="text-xs font-mono font-black uppercase text-teal-300 tracking-wider">पाठ्यपुस्तक प्रश्नोत्तर एवं विस्तृत उत्तर</h3>
          <div className="space-y-4">
            {section5Exercises.map((q: any, idx: number) => (
              <div key={idx} className="p-6 bg-slate-900/90 border border-white/15 rounded-3xl shadow-2xl space-y-3 backdrop-blur-2xl">
                <div className="flex items-center justify-between text-xs text-teal-300 font-mono font-bold border-b border-white/10 pb-2">
                  <span>{renderSafeText(q.category || 'अभ्यास प्रश्न')}</span>
                  <span>{renderSafeText(q.question_number || `प्रश्न #${idx + 1}`)}</span>
                </div>
                <h5 className="text-sm font-black text-white">{renderSafeText(q.question_text || q.question)}</h5>
                <div className="p-4 bg-emerald-500/15 border border-emerald-400/30 rounded-2xl text-xs text-emerald-100 leading-relaxed font-semibold">
                  <strong>उत्तर:</strong> {renderSafeText(q.detailed_answer || q.answer)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
