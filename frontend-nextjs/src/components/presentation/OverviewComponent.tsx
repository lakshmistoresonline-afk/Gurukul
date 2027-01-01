import React, { useState } from 'react';
import { renderSafeText } from './safeRender';
import { maskVideoUrl, unmaskVideoUrl, isNotebookLmVideo, isYoutubeVideo, isSpecificNotebookLmShareLink } from '../../lib/videoSecurity';
import masterVideoLinks from '../../lib/masterVideoLinks.json';

interface OverviewProps {
  data: any;
  chapterTitle?: string;
  unitTitle?: string;
  subject?: string;
}

function cleanOverviewText(text: any): string {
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
    .replace(/\s+/g, ' ')
    .trim();
}

export default React.memo(function OverviewComponent({ data, chapterTitle, unitTitle, subject }: OverviewProps) {
  const [activeSubTab, setActiveSubTab] = useState<string>('summary');
  const [showStudioModal, setShowStudioModal] = useState<boolean>(false);
  const [videoLoadError, setVideoLoadError] = useState<boolean>(false);
  const [showLightboxModal, setShowLightboxModal] = useState<boolean>(false);
  const [activeHotspotHover, setActiveHotspotHover] = useState<number | null>(null);
  const [imageFailed, setImageFailed] = useState<boolean>(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);

  if (!data) {
    return (
      <div className="p-12 text-center text-slate-600 bg-white rounded-3xl border border-slate-200 space-y-3 shadow-sm">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold uppercase tracking-wider">
          <span>Overview Ready</span>
        </div>
        <h3 className="text-xl font-black text-slate-900 tracking-tight">Chapter Overview</h3>
        <p className="text-slate-600 text-sm leading-relaxed max-w-md mx-auto">
          No overview content is available for this chapter yet.
        </p>
      </div>
    );
  }

  const chData = data?.source_data?.chapters?.[0] || data?.source_data || data?.chapters?.[0] || data || {};
  const summary = chData.executive_summary || chData.core_summary || chData.summary || chData.overview || chData.description || chData.storyboard_narrative || data.summary || data.overview || '';
  const theme = chData.centralTheme || chData.central_theme || chData.theme_and_moral || data.centralTheme || (summary ? (summary.length > 200 ? summary.slice(0, 200) + '...' : summary) : chapterTitle) || 'Chapter Core Concept';

  const toggleAudioPlayback = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    if (isPlayingAudio) {
      window.speechSynthesis.cancel();
      setIsPlayingAudio(false);
    } else {
      window.speechSynthesis.cancel();
      const textToSpeak = `${chapterTitle || 'Chapter Overview'}. ${cleanOverviewText(summary)}`;
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.rate = 0.95;

      utterance.onend = () => setIsPlayingAudio(false);
      utterance.onerror = () => setIsPlayingAudio(false);

      window.speechSynthesis.speak(utterance);
      setIsPlayingAudio(true);
    }
  };

  const safeArray = (val: any) => Array.isArray(val) ? val : (val && typeof val === 'object') ? Object.values(val) : [];
  const objectives = safeArray(chData.learningObjectives || chData.pedagogical_objectives || chData.key_concepts || data.learningObjectives || []);
  const takeaways = safeArray(chData.importantTakeaways || chData.key_takeaways || data.importantTakeaways || []);
  const terms = safeArray(chData.key_terms || chData.keyTerminology || chData.vocabulary || data.keyTerminology || []);

  const chNum = chData.chapter_number || data.chapter_number || 1;
  const chNumStr = String(chNum).padStart(2, '0');
  const gNum = String(chData.grade || data.grade || '5').trim();
  const subjStr = String(subject || chData.subject || '').toUpperCase();
  const subjCode = subjStr.includes('ENG') ? 'ENG' : subjStr.includes('HIN') ? 'HIN' : subjStr.includes('MAT') ? 'MAT' : subjStr.includes('SCI') ? 'SCI' : 'SOC';
  const lookupKey = `G${gNum}-${subjCode}-U01-C${chNumStr}`;

  const masterLink = (masterVideoLinks as Record<string, string>)[lookupKey] || (masterVideoLinks as Record<string, string>)[`G${gNum}-${subjCode}-${chData.unit || 'U01'}-C${chNumStr}`] || '';

  let rawVideo = chData.video_url || chData.video_link || masterLink || '';

  const maskedToken = maskVideoUrl(rawVideo);
  const unmaskedUrl = unmaskVideoUrl(maskedToken) || rawVideo;
  const isNotebookLm = isNotebookLmVideo(maskedToken) || rawVideo.includes('notebooklm') || rawVideo.includes('google');
  const isYoutube = isYoutubeVideo(maskedToken) || unmaskedUrl.includes('youtube.com') || unmaskedUrl.includes('youtu.be');
  const isDirectMp4 = unmaskedUrl.includes('.mp4') || unmaskedUrl.includes('.webm');

  const rawImageAsset = chData.image_asset || chData.visual_asset || data.image_asset || null;

  // Universal Fallback Diagram Image Guarantee
  const imageAsset = rawImageAsset || {
    title: `${data.chapter_title || chapterTitle || 'Chapter'} Interactive Concept Diagram`,
    asset_url: `/assets/images/ch${chNumStr}_concept_map.png`,
    filename: `ch${chNumStr}_concept_map.png`,
    type: "16:9 Diagram",
    hotspots: [
      {
        id: "hs_1",
        label: "Core Conceptual Mechanism",
        tooltip_explanation: `Interactive concept hotspot detailing key mechanisms and learning goals for ${data.chapter_title || chapterTitle || 'this chapter'}.`
      },
      {
        id: "hs_2",
        label: "Learning Takeaway & Application",
        tooltip_explanation: `Essential learning takeaways and practical applications for ${data.chapter_title || chapterTitle || 'this chapter'}.`
      }
    ]
  };

  const subjLower = (subject || '').toLowerCase();
  const subjectIllustration = subjLower.includes('sci')
    ? '/illustrations/science_plant_growth.svg'
    : subjLower.includes('mat')
    ? '/illustrations/maths_fraction_learning.svg'
    : '/illustrations/chapter_overview.svg';

  return (
    <div className="space-y-6">
      {/* Sub-Section Selector Tabs Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveSubTab('summary')}
            className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all ${activeSubTab === 'summary' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            📖 Summary & Theme
          </button>
          {objectives.length > 0 && (
            <button
              onClick={() => setActiveSubTab('objectives')}
              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all ${activeSubTab === 'objectives' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              🎯 Learning Objectives ({objectives.length})
            </button>
          )}
          {takeaways.length > 0 && (
            <button
              onClick={() => setActiveSubTab('takeaways')}
              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all ${activeSubTab === 'takeaways' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              💡 Key Takeaways ({takeaways.length})
            </button>
          )}
          {terms.length > 0 && (
            <button
              onClick={() => setActiveSubTab('vocabulary')}
              className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all ${activeSubTab === 'vocabulary' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              📚 Vocabulary ({terms.length})
            </button>
          )}
        </div>
      </div>

      {/* Tab 1: Summary & Theme (Contains the Chapter Hero Gradient Card with Learning-First Illustration) */}
      {activeSubTab === 'summary' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="p-8 sm:p-10 bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 rounded-3xl text-white shadow-xl space-y-4 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="absolute top-0 right-0 -mt-8 -mr-8 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="space-y-3 max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-700/60 border border-indigo-500/40 text-indigo-200 text-xs font-bold uppercase tracking-wider">
                <span>{unitTitle || 'Curriculum Unit'}</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight">{chapterTitle || 'Chapter Overview'}</h2>
              {summary && (
                <blockquote className="border-l-4 border-teal-400 pl-4 py-2 text-white text-xl sm:text-2xl leading-relaxed font-semibold">
                  {renderSafeText(cleanOverviewText(summary))}
                </blockquote>
              )}
            </div>
            <div className="hidden lg:block w-44 h-36 shrink-0 opacity-90">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={subjectIllustration}
                alt="Subject Learning Illustration"
                className="w-full h-full object-contain"
              />
            </div>
          </div>

          {/* Chapter Video Lesson Player Card (Compact Entry with Full Player Preservation & Security) */}
          <div className="p-4 sm:p-6 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4 select-none" onContextMenu={(e) => e.preventDefault()}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center text-lg shrink-0 border border-teal-200">
                  🎥
                </div>
                <div>
                  <h3 className="text-xs font-black tracking-widest text-indigo-600 uppercase flex items-center gap-2">
                    <span>🔒 NCERT Protected Interactive Video &amp; Studio Lesson</span>
                  </h3>
                  <h4 className="text-sm font-black text-slate-900 leading-snug">
                    {data.video_title || `${chapterTitle || 'Chapter'} Interactive Video Studio`}
                  </h4>
                </div>
              </div>

              <span className="text-[10px] font-mono text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full font-bold border border-teal-200 shrink-0">
                ✨ Encrypted Studio Stream
              </span>
            </div>

            {isYoutube ? (
              <div className="relative aspect-video rounded-2xl overflow-hidden bg-slate-900 shadow-inner max-h-[460px]">
                <iframe
                  src={unmaskedUrl.replace('watch?v=', 'embed/')}
                  title="NCERT Video Lesson"
                  className="w-full h-full border-0 rounded-2xl"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : isDirectMp4 ? (
              <div className="relative aspect-video rounded-2xl overflow-hidden bg-slate-900 shadow-inner max-h-[460px]">
                <video
                  controls
                  controlsList="nodownload"
                  className="w-full h-full object-contain rounded-2xl"
                  src={unmaskedUrl}
                />
              </div>
            ) : (
              <div className="p-8 sm:p-10 bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 rounded-3xl text-white shadow-xl space-y-6 flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 rounded-2xl bg-teal-500/20 text-teal-300 flex items-center justify-center text-3xl shadow-lg border border-teal-400/30 animate-pulse">
                  🚀
                </div>
                <div className="space-y-2 max-w-2xl">
                  <h4 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                    {data.video_title || `${chapterTitle || 'Chapter'} Interactive Video Studio`}
                  </h4>
                  <p className="text-sm sm:text-base text-indigo-200 font-semibold leading-relaxed">
                    Official NCERT Socratic NotebookLM Studio &amp; Audio Lesson Stream
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                  {unmaskedUrl ? (
                    <a
                      href={unmaskedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-8 py-4 rounded-2xl bg-gradient-to-r from-teal-400 via-emerald-400 to-teal-300 hover:from-teal-300 hover:to-emerald-200 text-slate-950 font-black text-sm sm:text-base shadow-2xl hover:scale-105 transition-all flex items-center gap-2 cursor-pointer border border-white/30"
                    >
                      <span>▶ Launch NotebookLM Interactive Studio 🚀 ↗</span>
                    </a>
                  ) : null}

                  <button
                    onClick={toggleAudioPlayback}
                    className={`px-8 py-4 rounded-2xl font-black text-sm sm:text-base shadow-2xl hover:scale-105 transition-all flex items-center gap-2 cursor-pointer border border-white/30 ${
                      isPlayingAudio
                        ? 'bg-rose-500 text-white animate-pulse'
                        : 'bg-indigo-600/90 hover:bg-indigo-600 text-white'
                    }`}
                  >
                    <span>{isPlayingAudio ? '⏹ Stop Audio Stream' : '🔊 Play Interactive Lesson Audio Stream'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {theme && (
            <div className="p-6 sm:p-8 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-3">
              <h3 className="text-xs font-black tracking-widest text-indigo-600 uppercase">The Big Idea &amp; Theme</h3>
              <p className="text-slate-800 text-base font-semibold leading-relaxed">
                {renderSafeText(theme)}
              </p>
            </div>
          )}

          {/* Interactive Storyboard & Narrative Arc */}
          {chData.interactive_storyboard && (
            <div className="p-6 sm:p-8 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                <span className="text-xl">📖</span>
                <div>
                  <h3 className="text-xs font-black tracking-widest text-indigo-600 uppercase">Interactive Storyboard &amp; Narrative Arc</h3>
                  <h4 className="text-base font-black text-slate-900">{renderSafeText(chapterTitle || 'Chapter Narrative')}</h4>
                </div>
              </div>
              {Array.isArray(chData.interactive_storyboard.story_arc) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {chData.interactive_storyboard.story_arc.map((arc: any, idx: number) => (
                    <div key={idx} className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-2xl space-y-1">
                      <div className="text-[10px] font-black uppercase text-indigo-600">Phase #{idx + 1}</div>
                      <div className="text-xs font-black text-indigo-950">{renderSafeText(arc)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {imageAsset && (
            <div className="p-6 sm:p-10 bg-white rounded-3xl border border-slate-200 shadow-md space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center text-xl font-black border border-indigo-200">
                    🗺️
                  </div>
                  <div>
                    <h3 className="text-xs font-black tracking-widest text-indigo-600 uppercase">
                      Interactive Concept Architecture &amp; Diagram Map
                    </h3>
                    <h4 className="text-base font-black text-slate-900 leading-snug">
                      {imageAsset.title || `${chapterTitle || 'Chapter'} Concept Map`}
                    </h4>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-extrabold text-teal-800 bg-teal-50 border border-teal-200 px-3 py-1 rounded-full">
                    {imageAsset.type || '16:9 HD Diagram'}
                  </span>
                  <button
                    onClick={() => setShowLightboxModal(true)}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>🔍 Fullscreen HD</span>
                  </button>
                </div>
              </div>

              {/* Render Chapter Diagram Image Directly with Superimposed Text Overlays */}
              {(imageAsset.asset_url || imageAsset.url || imageAsset.filename) && !imageFailed && (
                <div
                  onClick={() => setShowLightboxModal(true)}
                  className="relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 flex items-center justify-center p-2 sm:p-4 shadow-md group cursor-zoom-in transition-all hover:border-indigo-400 select-none min-h-[380px]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageAsset.asset_url || imageAsset.url || `/assets/images/${imageAsset.filename}`}
                    alt={imageAsset.alt_text || imageAsset.title || 'Chapter Diagram'}
                    className="w-full max-h-[520px] object-contain rounded-xl shadow-xs opacity-90"
                    onError={() => setImageFailed(true)}
                  />

                  {/* Superimposed High-Contrast Text Overlay Cards Mapped Over Image Canvas */}
                  <div className="absolute inset-0 p-4 pointer-events-none flex flex-col justify-between items-center z-10">
                    {/* Center Node Box Text */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-4 py-2.5 bg-gradient-to-r from-teal-600 via-indigo-600 to-purple-600 text-white rounded-2xl shadow-2xl text-center border border-white/50 max-w-[220px] sm:max-w-[320px]">
                      <div className="text-[9px] font-mono uppercase font-black tracking-widest text-teal-200">CENTRAL CONCEPT</div>
                      <div className="text-xs sm:text-sm font-black tracking-tight leading-snug line-clamp-2">{renderSafeText(chapterTitle || 'Core Chapter Concept')}</div>
                    </div>

                    {/* Top Node Box Text */}
                    <div className="absolute top-[8%] left-1/2 -translate-x-1/2 px-3 py-1.5 bg-slate-900/90 text-white rounded-xl shadow-lg text-center border border-indigo-400/50 max-w-[180px] sm:max-w-[260px]">
                      <div className="text-[10px] sm:text-xs font-black leading-snug">{renderSafeText(imageAsset.hotspots?.[0]?.label || 'Core Mechanism')}</div>
                    </div>

                    {/* Bottom Node Box Text */}
                    <div className="absolute bottom-[8%] left-1/2 -translate-x-1/2 px-3 py-1.5 bg-slate-900/90 text-white rounded-xl shadow-lg text-center border border-purple-400/50 max-w-[180px] sm:max-w-[260px]">
                      <div className="text-[10px] sm:text-xs font-black leading-snug">{renderSafeText(imageAsset.hotspots?.[1]?.label || 'Practical Application')}</div>
                    </div>

                    {/* Left Node Box Text */}
                    <div className="absolute top-1/2 left-[4%] -translate-y-1/2 px-3 py-1.5 bg-slate-900/90 text-white rounded-xl shadow-lg text-center border border-amber-400/50 max-w-[140px] sm:max-w-[200px]">
                      <div className="text-[10px] sm:text-xs font-black leading-snug">{renderSafeText(imageAsset.hotspots?.[2]?.label || 'Key Definition')}</div>
                    </div>

                    {/* Right Node Box Text */}
                    <div className="absolute top-1/2 right-[4%] -translate-y-1/2 px-3 py-1.5 bg-slate-900/90 text-white rounded-xl shadow-lg text-center border border-emerald-400/50 max-w-[140px] sm:max-w-[200px]">
                      <div className="text-[10px] sm:text-xs font-black leading-snug">{renderSafeText(imageAsset.hotspots?.[3]?.label || 'Exam Synthesis')}</div>
                    </div>
                  </div>

                  <div className="absolute bottom-4 right-4 z-20 px-3 py-1.5 rounded-xl bg-slate-900/80 text-white text-xs font-bold backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all flex items-center gap-1.5 shadow-lg">
                    🔍 Click to Enlarge HD Diagram
                  </div>
                </div>
              )}

              {/* Hotspot Concept Detail Cards Grid Below Image */}
              {Array.isArray(imageAsset.hotspots) && imageAsset.hotspots.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                  {imageAsset.hotspots.map((hs: any, idx: number) => {
                    const hsTitle = hs.label || hs.title || hs.name || `Hotspot #${idx + 1}`;
                    const hsDesc = hs.tooltip_explanation || hs.tooltip || hs.description || hs.info || '';
                    return (
                      <div key={idx} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-1.5 shadow-2xs">
                        <div className="text-xs font-black text-indigo-700 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-teal-500" />
                          <span>{renderSafeText(hsTitle)}</span>
                        </div>
                        {hsDesc && <p className="text-xs text-slate-600 leading-relaxed font-medium">{renderSafeText(hsDesc)}</p>}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Full-Width High-Resolution Interactive Diagram Canvas Fallback */}
              {imageFailed && (
                <div className="relative w-full rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-6 sm:p-10 text-white shadow-xl overflow-hidden min-h-[380px] flex flex-col justify-between select-none">
                  {/* Background Grid Pattern & Atmospheric Glow */}
                  <div className="absolute inset-0 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:24px_24px] opacity-20 pointer-events-none" />
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

                  {/* Central Root Node Card */}
                  <div className="relative z-10 w-full max-w-xl mx-auto p-6 bg-gradient-to-r from-teal-500 via-indigo-600 to-purple-600 rounded-3xl text-center text-white shadow-2xl border border-white/30 transform hover:scale-[1.02] transition-all duration-300">
                    <span className="text-[10px] font-mono font-black uppercase tracking-widest text-teal-100 bg-black/20 px-3 py-1 rounded-full border border-white/20">
                      CENTRAL CONCEPT ARCHITECTURE
                    </span>
                    <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-2">
                      {chapterTitle || 'Chapter Core Concept'}
                    </h3>
                    <p className="text-xs text-indigo-100/90 font-medium mt-1 leading-relaxed">
                      NCERT Class {data.grade || '5'} {subject || 'Curriculum'} Systematic Concept Map
                    </p>
                  </div>

                  {/* Interactive Branch Hotspot Nodes */}
                  <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
                    {Array.isArray(imageAsset.hotspots) && imageAsset.hotspots.length > 0 ? (
                      imageAsset.hotspots.map((hs: any, idx: number) => {
                        const hsTitle = hs.label || hs.title || hs.name || `Concept Pin #${idx + 1}`;
                        const hsDesc = hs.tooltip_explanation || hs.tooltip || hs.description || hs.info || '';
                        return (
                          <div
                            key={idx}
                            className="p-5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 backdrop-blur-md transition-all duration-200 shadow-lg space-y-2 group cursor-pointer"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-mono font-black text-teal-300 uppercase tracking-widest bg-teal-900/50 px-2.5 py-0.5 rounded-md border border-teal-500/30">
                                Hotspot Pin #{idx + 1}
                              </span>
                              <span className="w-2 h-2 rounded-full bg-teal-400 animate-ping" />
                            </div>
                            <h4 className="text-sm font-black text-white group-hover:text-teal-200 transition-colors">
                              {hsTitle}
                            </h4>
                            {hsDesc && (
                              <p className="text-xs text-slate-200 font-medium leading-relaxed">
                                {hsDesc}
                              </p>
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <>
                        <div className="p-5 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md space-y-1.5">
                          <span className="text-[10px] font-mono font-black text-teal-300 uppercase tracking-widest">
                            Core Principle
                          </span>
                          <h4 className="text-sm font-black text-white">Systematic Foundational Framework</h4>
                          <p className="text-xs text-slate-200 font-medium leading-relaxed">
                            Detailed analytical framework and core terminology mapping for {chapterTitle}.
                          </p>
                        </div>

                        <div className="p-5 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md space-y-1.5">
                          <span className="text-[10px] font-mono font-black text-teal-300 uppercase tracking-widest">
                            Practical Application
                          </span>
                          <h4 className="text-sm font-black text-white">Exam Synthesis &amp; Application</h4>
                          <p className="text-xs text-slate-200 font-medium leading-relaxed">
                            Step-by-step reasoning and real-world problem-solving applications.
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Full-Screen Diagram Lightbox Modal */}
          {showLightboxModal && data.image_asset && (
            <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
              <div className="relative max-w-5xl w-full max-h-[90vh] bg-slate-900 rounded-3xl border border-slate-700 p-4 sm:p-6 space-y-4 flex flex-col justify-between shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3 text-white">
                  <h3 className="text-sm font-black tracking-tight flex items-center gap-2">
                    <span>🖼️ {data.image_asset?.title || 'Chapter Concept Diagram'}</span>
                  </h3>
                  <button
                    onClick={() => setShowLightboxModal(false)}
                    className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-black text-xs flex items-center justify-center transition-all cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
                <div className="overflow-auto flex-1 flex items-center justify-center p-2 relative min-h-[420px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={data.image_asset.asset_url || data.image_asset.url || `/assets/images/${data.image_asset.filename}`}
                    alt={data.image_asset.alt_text || 'Expanded Chapter Diagram'}
                    className="max-h-[70vh] w-auto object-contain rounded-2xl shadow-xl opacity-90"
                  />

                  {/* Superimposed High-Contrast Text Overlay Cards in Lightbox */}
                  <div className="absolute inset-0 p-4 pointer-events-none flex flex-col justify-between items-center z-10">
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-5 py-3 bg-gradient-to-r from-teal-600 via-indigo-600 to-purple-600 text-white rounded-2xl shadow-2xl text-center border border-white/50 max-w-[280px] sm:max-w-[400px]">
                      <div className="text-[10px] font-mono uppercase font-black tracking-widest text-teal-200">CENTRAL CONCEPT</div>
                      <div className="text-sm sm:text-base font-black tracking-tight leading-snug line-clamp-2">{renderSafeText(chapterTitle || 'Core Chapter Concept')}</div>
                    </div>

                    <div className="absolute top-[6%] left-1/2 -translate-x-1/2 px-4 py-2 bg-slate-900/95 text-white rounded-xl shadow-lg text-center border border-indigo-400/60 max-w-[220px] sm:max-w-[320px]">
                      <div className="text-xs sm:text-sm font-black leading-snug">{renderSafeText(imageAsset.hotspots?.[0]?.label || 'Core Mechanism')}</div>
                    </div>

                    <div className="absolute bottom-[6%] left-1/2 -translate-x-1/2 px-4 py-2 bg-slate-900/95 text-white rounded-xl shadow-lg text-center border border-purple-400/60 max-w-[220px] sm:max-w-[320px]">
                      <div className="text-xs sm:text-sm font-black leading-snug">{renderSafeText(imageAsset.hotspots?.[1]?.label || 'Practical Application')}</div>
                    </div>

                    <div className="absolute top-1/2 left-[3%] -translate-y-1/2 px-4 py-2 bg-slate-900/95 text-white rounded-xl shadow-lg text-center border border-amber-400/60 max-w-[160px] sm:max-w-[240px]">
                      <div className="text-xs sm:text-sm font-black leading-snug">{renderSafeText(imageAsset.hotspots?.[2]?.label || 'Key Definition')}</div>
                    </div>

                    <div className="absolute top-1/2 right-[3%] -translate-y-1/2 px-4 py-2 bg-slate-900/95 text-white rounded-xl shadow-lg text-center border border-emerald-400/60 max-w-[160px] sm:max-w-[240px]">
                      <div className="text-xs sm:text-sm font-black leading-snug">{renderSafeText(imageAsset.hotspots?.[3]?.label || 'Exam Synthesis')}</div>
                    </div>
                  </div>
                </div>
                <div className="text-center pt-2 text-xs text-slate-400 font-medium">
                  Tap <strong>✕</strong> or anywhere outside to exit full-screen diagram view
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Learning Objectives */}
      {activeSubTab === 'objectives' && Array.isArray(objectives) && objectives.length > 0 && (
        <div className="p-6 sm:p-8 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4 animate-in fade-in duration-200">
          <h3 className="text-xs font-black tracking-widest text-indigo-600 uppercase">What You Will Learn</h3>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {objectives.map((obj: any, idx: number) => (
              <li key={idx} className="flex items-start gap-3 p-4 bg-slate-50 border border-slate-100 rounded-2xl text-slate-700 text-sm font-medium">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-xs">✓</span>
                <span>{renderSafeText(obj)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Tab 3: Key Takeaways */}
      {activeSubTab === 'takeaways' && Array.isArray(takeaways) && takeaways.length > 0 && (
        <div className="p-6 sm:p-8 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4 animate-in fade-in duration-200">
          <h3 className="text-xs font-black tracking-widest text-indigo-600 uppercase">Key Takeaways</h3>
          <div className="space-y-3">
            {takeaways.map((t: any, idx: number) => (
              <div key={idx} className="p-4 bg-amber-50/50 border border-amber-100 rounded-2xl text-slate-800 text-sm leading-relaxed font-medium">
                {renderSafeText(t)}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Vocabulary (Showcases vocabulary_cards.svg) */}
      {activeSubTab === 'vocabulary' && Array.isArray(terms) && terms.length > 0 && (
        <div className="p-6 sm:p-8 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-xs font-black tracking-widest text-indigo-600 uppercase">Key Vocabulary &amp; Terms</h3>
            <div className="w-10 h-10 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/illustrations/vocabulary_cards.svg" alt="Vocabulary Illustration" className="w-full h-full object-contain" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {terms.map((term: any, idx: number) => {
              const termName = typeof term === 'string' ? term : term.term || term.word || '';
              const def = typeof term === 'object' ? term.definition || term.meaning : '';
              return (
                <div key={idx} className="group relative px-4 py-2.5 bg-indigo-50 hover:bg-indigo-600 border border-indigo-200 hover:border-indigo-600 rounded-2xl text-indigo-900 hover:text-white text-xs font-bold transition-all cursor-default shadow-sm">
                  <span>{termName}</span>
                  {def && (
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block w-64 p-3 bg-slate-900 text-white text-xs rounded-xl shadow-xl z-10 font-normal normal-case leading-normal">
                      {def}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
});
