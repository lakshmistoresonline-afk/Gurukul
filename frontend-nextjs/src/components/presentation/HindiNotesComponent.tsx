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

  const coreThemeObj = chData.core_theme_and_moral || {};
  const detailedSummaryObj = chData.detailed_summary_and_explanation || {};
  const section1About = chData.section_1_about_author_and_theme || {};

  const authorIntro = section1About.author_introduction || chData.author_introduction || '';

  const centralIdea = (typeof coreThemeObj === 'object' && coreThemeObj.central_theme) ||
                      (typeof detailedSummaryObj === 'object' && detailedSummaryObj.overview) ||
                      section1About.chapter_central_idea ||
                      chData.chapter_central_idea ||
                      (typeof chData.overview === 'string' ? chData.overview : '') ||
                      (typeof chData.summary === 'string' ? chData.summary : '') ||
                      '';

  const moralLesson = (typeof coreThemeObj === 'object' && coreThemeObj.moral_lesson) ||
                      (typeof chData.core_theme_and_moral === 'string' ? chData.core_theme_and_moral : '') ||
                      '';

  const stanzasRaw = section3Stanzas_extract(chData, detailedSummaryObj);
  const vocabRaw = section2Vocab_extract(chData);
  const grammarRaw = chData.section_4_language_and_grammar_भाषा_की_बात || chData.comprehensive_grammar || chData.grammar || {};
  const exercisesRaw = chData.section_5_textbook_exercise_solutions_प्रश्न_उत्तर || chData.question_bank || chData.comprehension_and_extracts || [];
  const characterSketches = chData.character_and_element_sketches || chData.characterAnalysis || [];
  const roleplayActivities = chData.activities_and_projects || [];

  return (
    <div className="space-y-6 text-slate-100 select-none">
      {/* Eye-Comfort Sub-Section Selector Bar */}
      <div className="flex flex-wrap gap-2 bg-[#172136] p-2.5 rounded-2xl border border-slate-700/60 shadow-xl backdrop-blur-md">
        <button
          onClick={() => setActiveSubTab('summary')}
          className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
            activeSubTab === 'summary'
              ? 'bg-gradient-to-r from-teal-400 via-emerald-400 to-teal-300 text-slate-950 shadow-md shadow-teal-500/20'
              : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10'
          }`}
        >
          📖 पाठ का सार एवं मूल भाव (Summary &amp; Theme)
        </button>

        {stanzasRaw.length > 0 && (
          <button
            onClick={() => setActiveSubTab('stanzas')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeSubTab === 'stanzas'
                ? 'bg-gradient-to-r from-teal-400 via-emerald-400 to-teal-300 text-slate-950 shadow-md shadow-teal-500/20'
                : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10'
            }`}
          >
            📜 काव्यांश / गद्यांश व्याख्या ({stanzasRaw.length})
          </button>
        )}

        {characterSketches.length > 0 && (
          <button
            onClick={() => setActiveSubTab('characters')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeSubTab === 'characters'
                ? 'bg-gradient-to-r from-teal-400 via-emerald-400 to-teal-300 text-slate-950 shadow-md shadow-teal-500/20'
                : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10'
            }`}
          >
            👥 पात्र परिचय ({characterSketches.length})
          </button>
        )}

        {vocabRaw.length > 0 && (
          <button
            onClick={() => setActiveSubTab('vocabulary')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeSubTab === 'vocabulary'
                ? 'bg-gradient-to-r from-teal-400 via-emerald-400 to-teal-300 text-slate-950 shadow-md shadow-teal-500/20'
                : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10'
            }`}
          >
            📚 शब्दार्थ व पर्यायार्थ ({vocabRaw.length})
          </button>
        )}

        {roleplayActivities.length > 0 && (
          <button
            onClick={() => setActiveSubTab('roleplay')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeSubTab === 'roleplay'
                ? 'bg-gradient-to-r from-teal-400 via-emerald-400 to-teal-300 text-slate-950 shadow-md shadow-teal-500/20'
                : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10'
            }`}
          >
            🎭 नाट्य-संवाद (Role-Play)
          </button>
        )}
      </div>

      {/* Tab 1: Summary & Central Theme */}
      {activeSubTab === 'summary' && (
        <div className="p-6 sm:p-8 bg-[#131B2E] border border-slate-700/60 rounded-3xl shadow-2xl space-y-6 backdrop-blur-xl animate-in fade-in duration-200">
          <div className="flex flex-wrap items-center gap-3">
            {genre && <span className="px-3.5 py-1 bg-teal-500/20 text-teal-300 text-xs font-bold rounded-full border border-teal-400/30">विधा: {genre}</span>}
            {author && <span className="px-3.5 py-1 bg-sky-500/20 text-sky-200 text-xs font-bold rounded-full border border-sky-400/30">रचयिता: {author}</span>}
          </div>

          {authorIntro && (
            <div className="p-5 bg-white/5 border border-white/10 rounded-2xl space-y-2">
              <h4 className="text-xs font-mono font-black uppercase text-teal-300 tracking-wider">कवि / लेखक परिचय</h4>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-normal">{renderSafeText(authorIntro)}</p>
            </div>
          )}

          {centralIdea && (
            <div className="p-6 bg-slate-900/90 border border-teal-500/30 rounded-2xl space-y-2 shadow-lg">
              <h4 className="text-xs font-mono font-black uppercase text-teal-300 tracking-wider flex items-center gap-2">
                <span>💡</span> पाठ का मूल भाव एवं मुख्य सारांश
              </h4>
              <p className="text-sm sm:text-base text-slate-100 leading-relaxed font-medium">
                {renderSafeText(centralIdea)}
              </p>
            </div>
          )}

          {moralLesson && (
            <div className="p-5 bg-amber-500/15 border border-amber-400/30 rounded-2xl space-y-1.5 text-amber-200">
              <h4 className="text-xs font-mono font-black uppercase text-amber-300 tracking-wider">नैतिक शिक्षा एवं जीवन मूल्य:</h4>
              <p className="text-xs sm:text-sm leading-relaxed font-semibold">{renderSafeText(moralLesson)}</p>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Stanzas & Paragraph Explanations */}
      {activeSubTab === 'stanzas' && stanzasRaw.length > 0 && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <h3 className="text-xs font-mono font-black uppercase text-teal-300 tracking-wider">काव्यांश / गद्यांश व्याख्या एवं काव्य-सौंदर्य</h3>
          <div className="space-y-4">
            {stanzasRaw.map((st: any, idx: number) => {
              const snippet = st.original_text_snippet || st.lines || st.text_excerpt || '';
              const prasang = st.context_प्रसंग || st.stanza_heading || '';
              const bhavarth = st.detailed_explanation_भावार्थ_व्याख्या || st.meaning_and_analysis || st.explanation || '';
              const kavyaSaundarya = st.poetic_or_literary_specialties_काव्य_सौंदर्य || st.poetic_beauty_and_rhyme || [];

              return (
                <div key={idx} className="p-6 bg-[#131B2E] border border-slate-700/60 rounded-3xl shadow-2xl space-y-3 backdrop-blur-xl">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="text-[11px] font-mono font-black text-teal-300 uppercase">अनुभाग / काव्यांश #{idx + 1}</span>
                    {prasang && <span className="text-xs text-sky-300 font-bold">{renderSafeText(prasang)}</span>}
                  </div>

                  {snippet && (
                    <div className="p-4 bg-white/10 border border-white/15 rounded-2xl text-sm font-serif italic text-amber-200 leading-relaxed">
                      &ldquo;{renderSafeText(snippet)}&rdquo;
                    </div>
                  )}

                  {bhavarth && (
                    <div className="space-y-1">
                      <h5 className="text-xs font-black text-teal-300 uppercase font-mono">भावार्थ व विस्तृत व्याख्या:</h5>
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-normal">{renderSafeText(bhavarth)}</p>
                    </div>
                  )}

                  {Array.isArray(kavyaSaundarya) && kavyaSaundarya.length > 0 && (
                    <div className="pt-2 border-t border-white/10 space-y-1">
                      <h5 className="text-[11px] font-black text-amber-300 uppercase font-mono">काव्य-सौंदर्य व शिल्प पक्ष:</h5>
                      <ul className="list-disc list-inside text-xs text-slate-300 space-y-0.5">
                        {kavyaSaundarya.map((spec: any, sIdx: number) => (
                          <li key={sIdx}>{renderSafeText(spec)}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: Character Sketches */}
      {activeSubTab === 'characters' && characterSketches.length > 0 && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <h3 className="text-xs font-mono font-black uppercase text-teal-300 tracking-wider">पात्र परिचय एवं विशेषताएँ</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {characterSketches.map((c: any, idx: number) => (
              <div key={idx} className="p-6 bg-[#131B2E] border border-slate-700/60 rounded-3xl shadow-2xl space-y-2 backdrop-blur-xl">
                <div className="text-base font-black text-teal-300">{renderSafeText(c.element || c.character || c.name || `पात्र #${idx + 1}`)}</div>
                <div className="text-xs text-slate-200 leading-relaxed"><strong>विशेषताएँ:</strong> {renderSafeText(c.traits || c.profile || c.description)}</div>
                {c.significance && <div className="text-xs text-amber-200/90 font-medium pt-1"><strong>महत्व:</strong> {renderSafeText(c.significance)}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Vocabulary */}
      {activeSubTab === 'vocabulary' && vocabRaw.length > 0 && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <h3 className="text-xs font-mono font-black uppercase text-teal-300 tracking-wider">शब्दार्थ, पर्यायवाची व विलोम शब्द</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {vocabRaw.map((v: any, idx: number) => {
              if (typeof v === 'string') {
                return (
                  <div key={idx} className="p-4 bg-[#131B2E] border border-slate-700/60 rounded-2xl text-xs font-bold text-slate-200">
                    {v}
                  </div>
                );
              }
              return (
                <div key={idx} className="p-5 bg-[#131B2E] border border-slate-700/60 rounded-3xl shadow-xl space-y-2 backdrop-blur-xl">
                  <div className="text-base font-black text-teal-300">{renderSafeText(v.word || v.term)}</div>
                  <div className="text-xs text-slate-200 font-semibold">अर्थ: {renderSafeText(v.meaning_hindi || v.meaning || v.definition)}</div>
                  {v.english_equivalent && <div className="text-[11px] text-sky-300 font-mono">English: {v.english_equivalent}</div>}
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
                  {v.sentence && <div className="text-xs font-serif italic text-amber-200/90 pt-1">वाक्य प्रयोग: &ldquo;{v.sentence}&rdquo;</div>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 5: Roleplay Scenarios */}
      {activeSubTab === 'roleplay' && roleplayActivities.length > 0 && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <h3 className="text-xs font-mono font-black uppercase text-teal-300 tracking-wider">🎭 बहु-पात्रीय शिक्षण नाट्य-संवाद (Role-Play Scenario)</h3>
          <div className="space-y-4">
            {roleplayActivities.map((act: any, idx: number) => (
              <div key={idx} className="p-6 bg-[#131B2E] border border-slate-700/60 rounded-3xl shadow-2xl space-y-3 backdrop-blur-xl">
                <h4 className="text-base font-black text-teal-300">{renderSafeText(act.activity_name || act.title || `अभ्यास #${idx + 1}`)}</h4>
                {act.description && (
                  <div className="p-4 bg-white/5 border border-white/10 rounded-2xl text-xs text-slate-200 leading-relaxed whitespace-pre-line font-mono">
                    {renderSafeText(act.description)}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function section3Stanzas_extract(chData: any, detailedSummaryObj: any) {
  if (Array.isArray(chData.section_3_stanza_or_paragraph_explanations)) {
    return chData.section_3_stanza_or_paragraph_explanations;
  }
  if (Array.isArray(detailedSummaryObj?.stanza_wise_explanation)) {
    return detailedSummaryObj.stanza_wise_explanation;
  }
  if (Array.isArray(chData.detailed_summary_and_explanation)) {
    return chData.detailed_summary_and_explanation;
  }
  return [];
}

function section2Vocab_extract(chData: any) {
  if (Array.isArray(chData.section_2_exhaustive_word_meanings)) {
    return chData.section_2_exhaustive_word_meanings;
  }
  if (chData.exhaustive_vocabulary && typeof chData.exhaustive_vocabulary === 'object') {
    return chData.exhaustive_vocabulary.word_meanings || Object.values(chData.exhaustive_vocabulary);
  }
  if (Array.isArray(chData.vocabulary)) {
    return chData.vocabulary;
  }
  return [];
}
