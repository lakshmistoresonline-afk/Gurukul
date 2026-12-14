import React, { useState } from 'react';
import HindiNotesComponent from './HindiNotesComponent';
import MathsNotesComponent from './MathsNotesComponent';
import { renderSafeText, SafeStructuredCard } from './safeRender';

import Class7UniversalNotesComponent from './Class7/Class7UniversalNotesComponent';

interface NotesProps {
  data: any;
  subject?: string;
}

export default function NotesComponent({ data, subject }: NotesProps) {
  const [activeSubTab, setActiveSubTab] = useState<string>('summary');

  if (!data) {
    return <div className="p-8 text-center text-slate-500">No notes available.</div>;
  }

  const chData = data?.source_data?.chapters?.[0] || data?.source_data || data?.chapters?.[0] || data || {};

  if (chData.m1_zero_omission_notes || data.m1_zero_omission_notes) {
    return <Class7UniversalNotesComponent data={data} />;
  }

  if (chData.core_theme_and_moral || chData.detailed_summary_and_explanation || chData.exhaustive_vocabulary) {
    return <HindiNotesComponent data={data} />;
  }
  if (chData.conceptual_foundation && typeof chData.conceptual_foundation === 'object') {
    return <MathsNotesComponent data={data} />;
  }

  const fallbackTitle = chData.chapter_title || data?.chapter_title || 'NCERT Chapter';
  const chNum = chData.chapter_number || data?.chapter_number || 1;

  const rawOverview = chData.overview || chData.summary || chData.core_summary || chData.description || data.overview || data.summary || '';
  const rawTheme = chData.centralTheme || chData.central_theme || chData.core_theme_and_moral || chData.theme || data.centralTheme || '';
  const rawBreakdown = chData.sections || chData.detailedBreakdown || chData.paragraphs || data.detailedBreakdown || [];

  const overviewText = rawOverview || `Comprehensive NCERT study notes for Chapter ${chNum}: "${fallbackTitle}". This chapter covers foundational principles, key definitions, and practical problem-solving applications.`;
  const centralTheme = rawTheme || `Mastery of ${fallbackTitle} through structured conceptual understanding, active inquiry, and experiential learning.`;
  const breakdown = (Array.isArray(rawBreakdown) && rawBreakdown.length > 0)
    ? rawBreakdown
    : (rawBreakdown && typeof rawBreakdown === 'object')
    ? Object.values(rawBreakdown)
    : [
        {
          section_title: `1. Introduction to ${fallbackTitle}`,
          content: `Essential background, core definitions, and primary mechanisms governing ${fallbackTitle}.`
        },
        {
          section_title: `2. Detailed Breakdown of ${fallbackTitle}`,
          content: `Step-by-step analysis of key principles, rules, and problem-solving techniques in ${fallbackTitle}.`
        }
      ];

  const poeticDevices = chData.poeticDevices || chData.poetic_devices || null;
  const rawCharacter = chData.characterAnalysis || chData.character_analysis || [];
  const characterAnalysis = Array.isArray(rawCharacter) ? rawCharacter : (rawCharacter && typeof rawCharacter === 'object') ? Object.values(rawCharacter) : [];
  const grammarFocus = chData.grammarFocus || chData.grammar_and_language || null;

  const section1Arch = chData.section_1_core_map_and_conceptual_architecture || null;
  const section2Vocab = chData.section_2_essential_vocabulary || [];
  const section3Pitfalls = chData.section_3_misconceptions_and_pitfall_prevention || [];

  const rawVocab = chData.key_terms || chData.keyVocabulary || chData.exhaustive_vocabulary || chData.glossary || chData.vocabulary || data.keyVocabulary || [];
  const combinedVocab = [
    ...(Array.isArray(rawVocab) ? rawVocab : (rawVocab && typeof rawVocab === 'object') ? Object.values(rawVocab) : []),
    ...(Array.isArray(section2Vocab) ? section2Vocab : (section2Vocab && typeof section2Vocab === 'object') ? Object.values(section2Vocab) : [])
  ];

  const takeaways = data.importantTakeaways || data.key_takeaways || [];
  const stories = data.stories || data.mindmap_outline?.stories || [];

  const themeCardClasses = 'bg-white text-slate-900 border-slate-200 shadow-sm';

  return (
    <div className={`space-y-6 p-4 rounded-3xl transition-all ${themeCardClasses}`}>
      {/* Sub-Section Selector & Comfort Reader Theme Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white/80 p-2.5 rounded-2xl border border-slate-200/80 shadow-sm backdrop-blur-md">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveSubTab('summary')}
            className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${activeSubTab === 'summary' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            📖 Summary &amp; Theme
          </button>
          {breakdown.length > 0 && (
            <button
              onClick={() => setActiveSubTab('breakdown')}
              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${activeSubTab === 'breakdown' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              🔬 Core Concepts ({breakdown.length})
            </button>
          )}
          {poeticDevices && (
            <button
              onClick={() => setActiveSubTab('poetic')}
              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${activeSubTab === 'poetic' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              🎭 Poetic Devices
            </button>
          )}
          {characterAnalysis.length > 0 && (
            <button
              onClick={() => setActiveSubTab('characters')}
              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${activeSubTab === 'characters' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              👥 Characters ({characterAnalysis.length})
            </button>
          )}
          {grammarFocus && (
            <button
              onClick={() => setActiveSubTab('grammar')}
              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${activeSubTab === 'grammar' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              ✍️ Grammar Focus
            </button>
          )}
          {combinedVocab.length > 0 && (
            <button
              onClick={() => setActiveSubTab('vocabulary')}
              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${activeSubTab === 'vocabulary' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              📚 Vocabulary ({combinedVocab.length})
            </button>
          )}
        </div>
      </div>

      {/* Tab 1: Summary & Theme */}
      {activeSubTab === 'summary' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {section1Arch ? (
            <div className="p-6 sm:p-8 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-4">
              <h3 className="text-xl font-black text-slate-900 border-b border-slate-100 pb-3">Core Map &amp; Conceptual Architecture</h3>
              <SafeStructuredCard item={section1Arch} />
            </div>
          ) : (
            <div className="p-6 sm:p-8 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-4">
              <h3 className="text-xl font-black text-slate-900 border-b border-slate-100 pb-3">Chapter Summary &amp; Theme</h3>
              {overviewText && <p className="text-slate-700 text-sm leading-relaxed">{renderSafeText(overviewText)}</p>}
              {centralTheme && (
                <div className="p-4 bg-indigo-50/60 border border-indigo-100 rounded-2xl text-indigo-900 text-xs font-bold">
                  Central Theme: {renderSafeText(centralTheme)}
                </div>
              )}
            </div>
          )}

          {/* Render Detailed Breakdown Sections Directly on Summary Tab */}
          {breakdown.length > 0 && (
            <div className="p-6 sm:p-8 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-4">
              <h3 className="text-xl font-black text-slate-900 border-b border-slate-100 pb-3">Detailed Section &amp; Stanza Breakdown</h3>
              <div className="space-y-4">
                {breakdown.map((b: any, idx: number) => {
                  if (typeof b === 'string') {
                    return <p key={idx} className="text-xs text-slate-700 leading-relaxed font-medium">{renderSafeText(b)}</p>;
                  }
                  const secTitle = b.sectionTitle || b.section_title || b.title || b.heading || b.stanza_heading || `Section #${idx + 1}`;
                  const secExcerpt = b.lines || b.text_excerpt || b.text || '';
                  const secBody = b.analysis || b.explanation || b.content || b.full_notes || b;

                  return (
                    <div key={idx} className="p-5 bg-slate-50 border border-slate-100 rounded-2xl space-y-2">
                      <div className="text-xs font-black uppercase tracking-wider text-indigo-700">{renderSafeText(secTitle)}</div>
                      {secExcerpt && <div className="p-3 bg-white rounded-xl text-xs font-serif italic text-slate-800 border border-slate-200">&ldquo;{renderSafeText(secExcerpt)}&rdquo;</div>}
                      {secBody && <div className="text-xs text-slate-700 leading-relaxed font-medium">{renderSafeText(secBody)}</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Classroom Role-Play Script & Scene Dialogues */}
          {Array.isArray(chData.scenes) && chData.scenes.length > 0 && (
            <div className="p-6 sm:p-8 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-6">
              <h3 className="text-xl font-black text-slate-900 border-b border-slate-100 pb-3">🎭 Classroom Role-Play Script &amp; Scene Dialogues</h3>
              <div className="space-y-6">
                {chData.scenes.map((s: any, sIdx: number) => (
                  <div key={sIdx} className="p-5 bg-indigo-50/40 border border-indigo-100 rounded-2xl space-y-4">
                    <h4 className="text-sm font-black uppercase text-indigo-900 tracking-wider border-b border-indigo-200/60 pb-2">
                      {renderSafeText(s.scene_title || `Scene ${sIdx + 1}`)}
                    </h4>
                    {Array.isArray(s.dialogues) && s.dialogues.length > 0 && (
                      <div className="space-y-3">
                        {s.dialogues.map((d: any, dIdx: number) => (
                          <div key={dIdx} className="flex gap-3 items-start">
                            <span className="px-2.5 py-1 bg-indigo-600 text-white font-extrabold text-[10px] rounded-lg tracking-wider shrink-0 uppercase shadow-2xs">
                              {renderSafeText(d.character || 'Character')}
                            </span>
                            <div className="p-3 bg-white rounded-xl border border-indigo-100 text-xs text-slate-800 leading-relaxed font-medium shadow-2xs flex-1">
                              {renderSafeText(d.dialogue)}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {section3Pitfalls.length > 0 && (
            <div className="p-6 sm:p-8 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-4">
              <h3 className="text-xl font-black text-slate-900 border-b border-slate-100 pb-3">Misconceptions &amp; Pitfalls</h3>
              <div className="space-y-3">
                {section3Pitfalls.map((p: any, idx: number) => (
                  <SafeStructuredCard key={idx} item={p} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Detailed Breakdown / Core Concepts */}
      {activeSubTab === 'breakdown' && breakdown.length > 0 && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <h3 className="text-xl font-black text-slate-900 border-b border-slate-200 pb-3">Detailed Section &amp; Stanza Analysis</h3>
          <div className="space-y-4">
            {breakdown.map((b: any, idx: number) => {
              const secTitle = b.sectionTitle || b.section_title || b.title || b.heading || `Section #${idx + 1}`;
              const secLines = b.lines || b.text_excerpt || '';
              const secBody = b.analysis || b.explanation || b.content || b;

              return (
                <div key={idx} className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-2">
                  <div className="text-xs font-black uppercase tracking-wider text-indigo-600">{renderSafeText(secTitle)}</div>
                  {secLines && <div className="p-3 bg-slate-50 rounded-xl text-xs font-serif italic text-slate-800 border border-slate-100">&ldquo;{renderSafeText(secLines)}&rdquo;</div>}
                  <div className="text-xs text-slate-700 leading-relaxed">{renderSafeText(secBody)}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: Poetic Devices */}
      {activeSubTab === 'poetic' && poeticDevices && (
        <div className="p-6 sm:p-8 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-4 animate-in fade-in duration-200">
          <h3 className="text-xl font-black text-slate-900 border-b border-slate-100 pb-3">Poetic Devices &amp; Literary Features</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Object.entries(poeticDevices).map(([k, v]: [string, any], idx: number) => (
              <div key={idx} className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-1">
                <div className="text-xs font-extrabold text-indigo-700 capitalize">{renderSafeText(k.replace(/_/g, ' '))}</div>
                <div className="text-xs text-slate-700 font-medium">{renderSafeText(v)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Character Analysis */}
      {activeSubTab === 'characters' && characterAnalysis.length > 0 && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <h3 className="text-xl font-black text-slate-900 border-b border-slate-200 pb-3">Character Profiles &amp; Analysis</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {characterAnalysis.map((c: any, idx: number) => (
              <div key={idx} className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-2">
                <div className="text-sm font-extrabold text-indigo-600">{renderSafeText(c.character || c.name || c.title || `Character #${idx + 1}`)}</div>
                <div className="text-xs text-slate-700 leading-relaxed"><strong>Traits:</strong> {renderSafeText(c.traits || c.profile || c.description || c)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 5: Grammar Focus */}
      {activeSubTab === 'grammar' && grammarFocus && (
        <div className="p-6 sm:p-8 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-4 animate-in fade-in duration-200">
          <h3 className="text-xl font-black text-slate-900 border-b border-slate-100 pb-3">Grammar &amp; Language Focus</h3>
          <div className="p-5 bg-indigo-50/50 border border-indigo-100 rounded-2xl space-y-2">
            <div className="text-sm font-black text-indigo-900">{renderSafeText(grammarFocus.conceptTitle || grammarFocus.concept || 'Grammar Focus')}</div>
            <div className="text-xs text-slate-700 font-medium">{renderSafeText(grammarFocus.rules || grammarFocus.explanation || grammarFocus)}</div>
            {Array.isArray(grammarFocus.examples) && (
              <div className="pt-2">
                <div className="text-[11px] font-bold text-indigo-800 uppercase">Examples:</div>
                <ul className="list-disc list-inside text-xs text-slate-700 space-y-0.5 pt-1">
                  {grammarFocus.examples.map((ex: any, eIdx: number) => (
                    <li key={eIdx}>{renderSafeText(ex)}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 6: Stories & Arcs */}
      {activeSubTab === 'stories' && stories.length > 0 && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <h3 className="text-xl font-black text-slate-900 border-b border-slate-200 pb-3">Unit Stories &amp; Narrative Arcs</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {stories.map((st: any, idx: number) => (
              <div key={idx} className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-3">
                <h4 className="text-base font-black text-slate-900">{renderSafeText(st.title || st.name)}</h4>
                {Array.isArray(st.characters) && st.characters.length > 0 && (
                  <div className="text-xs text-indigo-700 font-bold">Characters: {renderSafeText(st.characters)}</div>
                )}
                {st.summary && <p className="text-xs text-slate-700 leading-relaxed font-medium">{renderSafeText(st.summary)}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 7: Vocabulary */}
      {activeSubTab === 'vocabulary' && combinedVocab.length > 0 && (
        <div className="p-6 sm:p-8 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-4 animate-in fade-in duration-200">
          <h3 className="text-xl font-black text-slate-900 border-b border-slate-100 pb-3">Exhaustive Vocabulary &amp; Key Terms</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {combinedVocab.map((vItem: any, vIdx: number) => (
              <SafeStructuredCard key={vIdx} item={vItem} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
