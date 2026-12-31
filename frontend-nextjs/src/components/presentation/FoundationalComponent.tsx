import React, { useState } from 'react';
import { renderSafeText } from './safeRender';

interface FoundationalProps {
  data: any;
}

function stripTechnicalCodesAndIPA(text: any): string {
  if (!text || typeof text !== 'string') return text || '';
  return text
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

export default function FoundationalComponent({ data }: FoundationalProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [showAnswers, setShowAnswers] = useState<Record<number, boolean>>({});
  const [searchQuery, setSearchQuery] = useState<string>('');

  if (!data) {
    return <div className="p-8 text-center text-slate-500 font-bold text-lg">No foundational modules available.</div>;
  }

  const chData = data?.source_data?.chapters?.[0] || data?.source_data || data?.chapters?.[0] || data || {};
  const rawModules = chData.foundational_modules || chData.foundational || chData.modules || chData.rules || data.foundational_modules || data.foundational || (Array.isArray(data) ? data : [data]);
  const modules = Array.isArray(rawModules) ? rawModules : [rawModules];

  const subjName = chData.subject || data.subject || 'Curriculum';
  const gradeVal = chData.grade || data.grade || '5';

  const metadata = data.textbook_metadata || chData.textbook_metadata || {
    curriculum_framework: 'NCERT Official Curriculum',
    grade: `Class ${gradeVal}`,
    textbook: `NCERT Class ${gradeVal} ${subjName}`,
    publisher: 'NCERT'
  };

  const toggleAnswer = (idx: number) => {
    setShowAnswers(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const validModules = modules.filter((m: any) => {
    if (!m) return false;
    const item = m.item || m;
    if (typeof item === 'string') return true;
    if (typeof item === 'object' && item !== null) {
      const title = item.concept || item.term || item.title || item.name || item.word || item.idiom || item.root || item.device || item.type || item.phrase_or_word || item.item;
      const exp = item.explanation || item.definition || item.description || item.meaning || item.structure_rule || item.rule || item.usage_example || item.rules || item.examples || item.meaning_hindi || item.synonyms || item.antonyms;
      return Boolean(title || exp);
    }
    return false;
  });

  const categories = ['All', ...Array.from(new Set(validModules.map((m: any) => m.category || m.type || m.module_type || 'Module')))];

  const filteredModules = validModules.filter((m: any) => {
    const cat = m.category || m.type || m.module_type || 'Module';
    if (selectedCategory !== 'All' && cat !== selectedCategory) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const itemStr = JSON.stringify(m.item || m || {}).toLowerCase();
    return cat.toLowerCase().includes(q) || itemStr.includes(q);
  });

  return (
    <div className="space-y-8 select-none">
      {/* Textbook Metadata Header (Pristine High-Legibility Light Card) */}
      <div className="p-8 sm:p-10 bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 rounded-3xl text-white shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-700/60 border border-indigo-500/40 text-indigo-200 text-xs font-black uppercase tracking-wider font-mono">
            <span>{stripTechnicalCodesAndIPA(metadata.curriculum_framework) || 'Official NCERT Curriculum'}</span>
          </div>
          <span className="text-xs font-mono text-indigo-200 font-bold">{metadata.grade || 'Foundational Core'}</span>
        </div>
        <h3 className="text-3xl sm:text-4xl font-black tracking-tight">{stripTechnicalCodesAndIPA(metadata.textbook || metadata.title || 'Foundational Curriculum Module')}</h3>
        <p className="text-indigo-200 text-sm font-semibold">Publisher: {metadata.publisher || 'NCERT'}</p>

        {/* Search Bar */}
        <div className="pt-2">
          <input
            type="text"
            placeholder="Search concepts, grammar, vocabulary, idioms, synonyms, antonyms..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-5 py-4 bg-white border border-slate-200 rounded-2xl text-sm sm:text-base text-slate-900 placeholder-slate-400 font-bold focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-sm"
          />
        </div>
      </div>

      {/* Category Sub-Tabs Bar */}
      {categories.length > 1 && (
        <div className="flex flex-wrap gap-2.5 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
          {categories.map((cat: any) => {
            const count = cat === 'All' ? modules.length : modules.filter((m: any) => (m.category || m.type || m.module_type || 'Module') === cat).length;
            const isSel = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => {
                  setSelectedCategory(cat);
                  setShowAnswers({});
                }}
                className={`px-4.5 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer capitalize ${
                  isSel
                    ? 'bg-teal-700 text-white shadow-md'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {cat.replace(/_/g, ' ')} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Foundational Modules Grid */}
      {filteredModules.length > 0 ? (
        <div className="space-y-4">
          <h4 className="text-xs font-mono font-black uppercase text-teal-800 tracking-wider px-1">
            ALL FOUNDATIONAL MODULES ({filteredModules.length})
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredModules.map((mod: any, idx: number) => {
              const item = mod.item || mod;
              if (typeof item === 'string') {
                return (
                  <div key={idx} className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-3">
                    <span className="text-xs font-black uppercase tracking-wider px-3 py-1 bg-teal-50 text-teal-800 border border-teal-200 rounded-xl font-mono">
                      Foundational Rule #{idx + 1}
                    </span>
                    <p className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed">{stripTechnicalCodesAndIPA(item)}</p>
                  </div>
                );
              }

              const cat = mod.category || mod.type || mod.module_type || 'Module';

              const rawTitle = item.concept || item.term || item.title || item.name || item.word || item.idiom || item.root || item.device || item.type || item.phrase_or_word || item.item || cat;
              const title = stripTechnicalCodesAndIPA(rawTitle);

              const rawExplanation = item.explanation || item.definition || item.description || item.meaning || item.structure_rule || item.rule || item.usage_example || '';
              const explanation = stripTechnicalCodesAndIPA(rawExplanation);

              const rules = stripTechnicalCodesAndIPA(item.rules || '');
              const examples = item.examples || item.subtopics || item.key_points || item.verb_forms || item.adjective_degrees || item.adjective_forms || [];
              const exampleStr = stripTechnicalCodesAndIPA(item.example || item.contextual_importance || '');
              const sourceCtx = stripTechnicalCodesAndIPA(item.source_context || mod.source_context || '');

              const synonyms = item.synonyms || item.synonym || [];
              const antonyms = item.antonyms || item.antonym || [];
              const wordForms = item.word_forms || item.forms || item.verb_forms || [];

              const catLower = String(cat).toLowerCase();
              let answerText = '';
              let answerLabel = 'Answer / Meaning';
              if (catLower.includes('synonym') && typeof item.synonym === 'string') {
                answerText = stripTechnicalCodesAndIPA(item.synonym);
                answerLabel = 'Synonym Definition';
              } else if (catLower.includes('antonym') && typeof item.antonym === 'string') {
                answerText = stripTechnicalCodesAndIPA(item.antonym);
                answerLabel = 'Antonym Definition';
              } else if (catLower.includes('idiom') && typeof item.meaning === 'string') {
                answerText = stripTechnicalCodesAndIPA(item.meaning);
                answerLabel = 'Idiom Meaning';
              } else if (typeof item.answer === 'string') {
                answerText = stripTechnicalCodesAndIPA(item.answer);
                answerLabel = 'Correct Answer';
              } else if (explanation && (catLower.includes('vocab') || catLower.includes('spelling') || catLower.includes('word_usage'))) {
                answerText = explanation;
                answerLabel = 'Definition / Rule';
              }

              const isAnswerVisible = showAnswers[idx];

              return (
                <div key={idx} className="p-6 sm:p-8 bg-white border border-slate-200/90 rounded-3xl shadow-sm space-y-4 hover:border-teal-400 hover:shadow-md transition-all">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <span className="text-xs font-black uppercase tracking-wider px-3 py-1 bg-teal-50 text-teal-900 border border-teal-200 rounded-xl font-mono">{cat.replace(/_/g, ' ')}</span>
                    {sourceCtx && !String(sourceCtx).includes('.pdf') && !String(sourceCtx).includes('.json') && <span className="text-xs font-mono text-slate-500 font-bold">{sourceCtx}</span>}
                  </div>

                  <h5 className="text-2xl font-black text-slate-900 tracking-tight">{renderSafeText(title)}</h5>

                  {(!answerText || catLower.includes('grammar') || catLower.includes('literary')) && explanation && (
                    <p className="text-base sm:text-lg text-slate-800 leading-relaxed font-semibold">{renderSafeText(explanation)}</p>
                  )}
                  {rules && <div className="text-sm font-semibold text-teal-900 bg-teal-50 p-4 rounded-2xl border border-teal-200"><strong>Rules:</strong> {renderSafeText(rules)}</div>}
                  {exampleStr && <div className="text-sm sm:text-base font-serif italic text-slate-800 pt-1">Example: &ldquo;{renderSafeText(exampleStr)}&rdquo;</div>}

                  {/* Synonyms & Antonyms Pills */}
                  {(Array.isArray(synonyms) && synonyms.length > 0 || Array.isArray(antonyms) && antonyms.length > 0) && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {Array.isArray(synonyms) && synonyms.length > 0 && typeof synonyms !== 'string' && (
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <strong className="text-emerald-900">Synonyms:</strong>
                          {synonyms.map((syn: string, sIdx: number) => (
                            <span key={sIdx} className="px-3 py-1 bg-emerald-50 text-emerald-950 border border-emerald-200 rounded-xl font-black">{stripTechnicalCodesAndIPA(syn)}</span>
                          ))}
                        </div>
                      )}
                      {Array.isArray(antonyms) && antonyms.length > 0 && typeof antonyms !== 'string' && (
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <strong className="text-rose-900">Antonyms:</strong>
                          {antonyms.map((ant: string, aIdx: number) => (
                            <span key={aIdx} className="px-3 py-1 bg-rose-50 text-rose-950 border border-rose-200 rounded-xl font-black">{stripTechnicalCodesAndIPA(ant)}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Word Forms */}
                  {Array.isArray(wordForms) && wordForms.length > 0 && (
                    <div className="pt-1 space-y-1.5">
                      <div className="text-xs font-black text-teal-900 uppercase font-mono">Morphological Forms:</div>
                      <div className="flex flex-wrap gap-2">
                        {wordForms.map((wf: any, wIdx: number) => (
                          <span key={wIdx} className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-900">
                            {renderSafeText(stripTechnicalCodesAndIPA(wf))}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Examples / Key Points */}
                  {Array.isArray(examples) && examples.length > 0 && !catLower.includes('word_form') && (
                    <div className="pt-1 space-y-1.5">
                      <div className="text-xs font-black text-slate-600 uppercase font-mono">Examples / Key Points:</div>
                      <div className="flex flex-wrap gap-2">
                        {examples.map((ex: any, eIdx: number) => (
                          <span key={eIdx} className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-900">
                            {renderSafeText(stripTechnicalCodesAndIPA(ex))}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Answer / Solution Drawer for Practice Items */}
                  {answerText && (
                    <div className="pt-3 border-t border-slate-100">
                      <button
                        onClick={() => toggleAnswer(idx)}
                        className="text-xs sm:text-sm font-black text-teal-800 hover:text-teal-950 transition-colors cursor-pointer"
                      >
                        {isAnswerVisible ? `Hide ${answerLabel} ▴` : `Show ${answerLabel} ▾`}
                      </button>

                      {isAnswerVisible && (
                        <div className="mt-2 p-4 bg-teal-50 border border-teal-200 rounded-2xl text-sm text-teal-950 font-semibold leading-relaxed animate-in fade-in duration-200">
                          {renderSafeText(answerText)}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="p-8 text-center text-slate-500 font-bold text-lg bg-white rounded-3xl border border-slate-200 shadow-sm">
          No foundational modules matching &ldquo;{searchQuery}&rdquo;
        </div>
      )}
    </div>
  );
}
