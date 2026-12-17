import React, { useState } from 'react';
import { renderSafeText } from './safeRender';

interface FoundationalProps {
  data: any;
}

export default function FoundationalComponent({ data }: FoundationalProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [showAnswers, setShowAnswers] = useState<Record<number, boolean>>({});
  const [searchQuery, setSearchQuery] = useState<string>('');

  if (!data) {
    return <div className="p-8 text-center text-slate-500 font-bold">No foundational modules available.</div>;
  }

  const chData = data?.source_data?.chapters?.[0] || data?.source_data || data?.chapters?.[0] || data || {};
  const rawModules = chData.foundational_modules || chData.foundational || chData.modules || chData.rules || data.foundational_modules || data.foundational || (Array.isArray(data) ? data : [data]);
  const modules = Array.isArray(rawModules) ? rawModules : [rawModules];

  const subjName = chData.subject || data.subject || 'Curriculum';
  const gradeVal = chData.grade || data.grade || '5';

  const metadata = data.textbook_metadata || chData.textbook_metadata || {
    curriculum_framework: 'NCF-SE 2023 / NEP 2020',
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
    <div className="space-y-6 select-none">
      {/* Textbook Metadata Header (Pristine High-Legibility Light Gradient Banner) */}
      <div className="p-6 sm:p-8 bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 rounded-3xl text-white shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-indigo-700/60 border border-indigo-500/40 text-indigo-200 text-xs font-bold uppercase tracking-wider">
            <span>{metadata.curriculum_framework || 'NCF-SE 2023 / NEP 2020'}</span>
          </div>
          <span className="text-xs font-mono text-indigo-200 font-bold">{metadata.grade || 'Foundational Core'}</span>
        </div>
        <h3 className="text-2xl sm:text-3xl font-black tracking-tight">{metadata.textbook || metadata.title || 'Foundational Curriculum Module'}</h3>
        <p className="text-indigo-200 text-xs sm:text-sm font-medium">Publisher: {metadata.publisher || 'NCERT'}</p>

        {/* Search Bar */}
        <div className="pt-2">
          <input
            type="text"
            placeholder="Search concepts, grammar, vocabulary, idioms, synonyms, antonyms..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-3 bg-white border border-slate-200 rounded-2xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 font-bold focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-sm"
          />
        </div>
      </div>

      {/* Category Sub-Tabs Bar (Pristine High-Legibility Light Card Bar like Screenshot 2) */}
      {categories.length > 1 && (
        <div className="flex flex-wrap gap-2 bg-white p-2.5 rounded-2xl border border-slate-200 shadow-sm">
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
                className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer capitalize ${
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

      {/* Foundational Modules Grid (Pristine High-Legibility Light Cards like Screenshot 2) */}
      {filteredModules.length > 0 ? (
        <div className="space-y-4">
          <h4 className="text-xs font-mono font-black uppercase text-teal-700 tracking-wider">
            ALL FOUNDATIONAL MODULES ({filteredModules.length})
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredModules.map((mod: any, idx: number) => {
              const item = mod.item || mod;
              if (typeof item === 'string') {
                return (
                  <div key={idx} className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-2">
                    <span className="text-[11px] font-black uppercase tracking-wider px-3 py-1 bg-teal-50 text-teal-800 border border-teal-200 rounded-xl">
                      Foundational Rule #{idx + 1}
                    </span>
                    <p className="text-sm font-bold text-slate-900 leading-relaxed">{item}</p>
                  </div>
                );
              }

              const cat = mod.category || mod.type || mod.module_type || 'Module';

              const title = item.concept || item.term || item.title || item.name || item.word || item.idiom || item.root || item.device || item.type || item.phrase_or_word || item.item || cat;
              const explanation = item.explanation || item.definition || item.description || item.meaning || item.structure_rule || item.rule || item.usage_example || '';
              const rules = item.rules || '';
              const examples = item.examples || item.subtopics || item.key_points || item.verb_forms || item.adjective_degrees || item.adjective_forms || [];
              const exampleStr = item.example || item.contextual_importance || '';
              const sourceCtx = item.source_context || mod.source_context || '';
              const synonyms = item.synonyms || item.synonym || [];
              const antonyms = item.antonyms || item.antonym || [];
              const wordForms = item.word_forms || item.forms || item.verb_forms || [];

              const catLower = String(cat).toLowerCase();
              let answerText = '';
              let answerLabel = 'Answer / Meaning';
              if (catLower.includes('synonym') && typeof item.synonym === 'string') {
                answerText = item.synonym;
                answerLabel = 'Synonym Definition';
              } else if (catLower.includes('antonym') && typeof item.antonym === 'string') {
                answerText = item.antonym;
                answerLabel = 'Antonym Definition';
              } else if (catLower.includes('idiom') && typeof item.meaning === 'string') {
                answerText = item.meaning;
                answerLabel = 'Idiom Meaning';
              } else if (typeof item.answer === 'string') {
                answerText = item.answer;
                answerLabel = 'Correct Answer';
              } else if (explanation && (catLower.includes('vocab') || catLower.includes('spelling') || catLower.includes('word_usage'))) {
                answerText = explanation;
                answerLabel = 'Definition / Rule';
              }

              const isAnswerVisible = showAnswers[idx];

              return (
                <div key={idx} className="p-6 bg-white border border-slate-200/90 rounded-3xl shadow-sm space-y-4 hover:border-teal-400 hover:shadow-md transition-all">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <span className="text-[11px] font-black uppercase tracking-wider px-3 py-1 bg-teal-50 text-teal-800 border border-teal-200 rounded-xl font-mono">{cat.replace(/_/g, ' ')}</span>
                    {sourceCtx && !String(sourceCtx).includes('.pdf') && !String(sourceCtx).includes('.json') && <span className="text-[10px] font-mono text-slate-500 font-bold">{sourceCtx}</span>}
                  </div>

                  <h5 className="text-xl font-black text-slate-900 tracking-tight">{renderSafeText(title)}</h5>

                  {(!answerText || catLower.includes('grammar') || catLower.includes('literary')) && explanation && (
                    <p className="text-sm text-slate-800 leading-relaxed font-medium">{renderSafeText(explanation)}</p>
                  )}
                  {rules && <div className="text-xs font-semibold text-teal-900 bg-teal-50 p-3 rounded-xl border border-teal-200"><strong>Rules:</strong> {renderSafeText(rules)}</div>}
                  {exampleStr && <div className="text-xs font-serif italic text-slate-700 pt-1">Example: &ldquo;{renderSafeText(exampleStr)}&rdquo;</div>}

                  {/* Synonyms & Antonyms Pills */}
                  {(Array.isArray(synonyms) && synonyms.length > 0 || Array.isArray(antonyms) && antonyms.length > 0) && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {Array.isArray(synonyms) && synonyms.length > 0 && typeof synonyms !== 'string' && (
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <strong className="text-emerald-800">Synonyms:</strong>
                          {synonyms.map((syn: string, sIdx: number) => (
                            <span key={sIdx} className="px-2.5 py-1 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-xl font-bold">{syn}</span>
                          ))}
                        </div>
                      )}
                      {Array.isArray(antonyms) && antonyms.length > 0 && typeof antonyms !== 'string' && (
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <strong className="text-rose-800">Antonyms:</strong>
                          {antonyms.map((ant: string, aIdx: number) => (
                            <span key={aIdx} className="px-2.5 py-1 bg-rose-50 text-rose-900 border border-rose-200 rounded-xl font-bold">{ant}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Word Forms */}
                  {Array.isArray(wordForms) && wordForms.length > 0 && (
                    <div className="pt-1 space-y-1.5">
                      <div className="text-xs font-bold text-teal-800 uppercase font-mono">Morphological Forms:</div>
                      <div className="flex flex-wrap gap-1.5">
                        {wordForms.map((wf: any, wIdx: number) => (
                          <span key={wIdx} className="px-3 py-1 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800">
                            {renderSafeText(wf)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Examples / Key Points */}
                  {Array.isArray(examples) && examples.length > 0 && !catLower.includes('word_form') && (
                    <div className="pt-1 space-y-1.5">
                      <div className="text-xs font-bold text-slate-600 uppercase font-mono">Examples / Key Points:</div>
                      <div className="flex flex-wrap gap-1.5">
                        {examples.map((ex: any, eIdx: number) => (
                          <span key={eIdx} className="px-3 py-1 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800">
                            {renderSafeText(ex)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Hideable Answer Toggle */}
                  {answerText && (
                    <div className="pt-3 border-t border-slate-100 mt-2">
                      <button
                        type="button"
                        onClick={() => toggleAnswer(idx)}
                        className="text-xs font-bold text-teal-700 hover:text-teal-900 transition-colors cursor-pointer"
                      >
                        {isAnswerVisible ? 'Hide Answer ▴' : 'Show Answer ▾'}
                      </button>

                      {isAnswerVisible && (
                        <div className="mt-2 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-950 flex items-center justify-between shadow-sm animate-in fade-in duration-200">
                          <span className="font-bold text-emerald-800">{answerLabel}:</span>
                          <span className="font-black text-slate-900 text-sm">{renderSafeText(answerText)}</span>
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
        <div className="p-12 text-center text-slate-500 bg-white rounded-3xl border border-slate-200 shadow-sm">
          <p className="text-sm font-bold text-slate-700">No foundational modules matching &ldquo;{searchQuery}&rdquo;</p>
        </div>
      )}
    </div>
  );
}
