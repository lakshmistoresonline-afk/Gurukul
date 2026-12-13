import React, { useState } from 'react';

interface AudioToolbarProps {
  textToRead: string;
  subject?: string;
  activeTab?: string;
}

export default function AudioReaderToolbar({
  textToRead,
  subject,
  activeTab
}: AudioToolbarProps) {
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [rate, setRate] = useState<number>(1.0);

  const isHindi = subject?.toLowerCase().includes('hindi');

  const handleToggleSpeech = () => {
    if (!('speechSynthesis' in window)) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } else {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(textToRead);
      utterance.rate = rate;
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
      setIsSpeaking(true);
    }
  };

  const changeRate = (newRate: number) => {
    setRate(newRate);
    if (isSpeaking && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(textToRead);
      utterance.rate = newRate;
      utterance.onend = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
      setIsSpeaking(true);
    }
  };

  if (isHindi || !textToRead) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-gradient-to-r from-indigo-50/90 via-teal-50/50 to-indigo-50/90 border border-indigo-200/80 rounded-2xl shadow-xs backdrop-blur-md">
      <div className="flex items-center gap-3">
        <button
          onClick={handleToggleSpeech}
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold rounded-xl shadow-md shadow-indigo-600/20 transition-all hover:scale-[1.02] cursor-pointer"
        >
          <span>{isSpeaking ? '⏸ Stop Narration' : `🔊 Listen to Active ${activeTab || 'Section'}`}</span>
        </button>
        <span className="text-xs font-bold text-slate-600 hidden sm:inline">
          {isSpeaking ? `Narrating active ${activeTab || 'section'} aloud...` : 'Audio Assistant Ready'}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {/* Speed Controls */}
        <div className="flex items-center gap-1 bg-white px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 shadow-xs">
          <span>Speed:</span>
          {[0.75, 1.0, 1.25, 1.5, 2.0].map((r) => (
            <button
              key={r}
              onClick={() => changeRate(r)}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${rate === r ? 'bg-indigo-600 text-white shadow-xs' : 'hover:bg-slate-100 text-slate-600'}`}
            >
              {r}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
