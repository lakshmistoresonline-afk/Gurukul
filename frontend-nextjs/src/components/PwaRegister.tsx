'use client';

import React, { useEffect, useState } from 'react';
import { Download, WifiOff } from 'lucide-react';

export default function PwaRegister() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [showBanner, setShowBanner] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsOnline(navigator.onLine);

      const isDismissed = localStorage.getItem('pwa_banner_dismissed') === 'true';

      const handleOnline = () => setIsOnline(true);
      const handleOffline = () => setIsOnline(false);

      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);

      // Register Service Worker
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker
          .register('/sw.js')
          .then((reg) => {
            console.log('✅ Gurukul AI PWA Service Worker Registered:', reg.scope);
          })
          .catch((err) => {
            console.warn('⚠️ PWA Service Worker Registration Failed:', err);
          });
      }

      // Handle Install Prompt
      const handleBeforeInstall = (e: any) => {
        e.preventDefault();
        setDeferredPrompt(e);
        (window as any).__pwa_deferred_prompt = e;
        window.dispatchEvent(new CustomEvent('pwaInstallAvailable'));
        if (!isDismissed) {
          setShowBanner(true);
        }
      };

      const handleHeaderInstallTrigger = () => {
        const prompt = (window as any).__pwa_deferred_prompt || deferredPrompt;
        if (prompt) {
          prompt.prompt();
          prompt.userChoice.then((choiceResult: any) => {
            if (choiceResult.outcome === 'accepted') {
              setIsInstalled(true);
              setShowBanner(false);
            }
          });
        }
      };

      window.addEventListener('beforeinstallprompt', handleBeforeInstall);
      window.addEventListener('triggerPwaInstall', handleHeaderInstallTrigger);

      window.addEventListener('appinstalled', () => {
        setIsInstalled(true);
        setShowBanner(false);
        setDeferredPrompt(null);
        delete (window as any).__pwa_deferred_prompt;
      });

      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
        window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
        window.removeEventListener('triggerPwaInstall', handleHeaderInstallTrigger);
      };
    }
  }, [deferredPrompt]);

  const handleInstallClick = async () => {
    const prompt = (window as any).__pwa_deferred_prompt || deferredPrompt;
    if (!prompt) return;
    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setShowBanner(false);
    }
    setDeferredPrompt(null);
  };

  const handleDismissBanner = () => {
    setShowBanner(false);
    if (typeof window !== 'undefined') {
      localStorage.setItem('pwa_banner_dismissed', 'true');
    }
  };

  return (
    <>
      {/* Offline Status Badge Banner */}
      {!isOnline && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-amber-500 text-slate-950 font-black text-xs py-2 px-4 text-center shadow-lg flex items-center justify-center gap-2">
          <WifiOff className="w-4 h-4" />
          <span>You are currently offline. Gurukul AI is running in Adaptive Offline PWA Mode.</span>
        </div>
      )}

      {/* PWA Install Banner with Permanent Dismissal Memory */}
      {showBanner && !isInstalled && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 z-50 max-w-md bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 text-white p-4 rounded-3xl border border-indigo-400/40 shadow-2xl flex items-center justify-between gap-4 animate-in slide-in-from-bottom duration-300">
          <div className="space-y-0.5">
            <div className="text-xs font-black tracking-wide text-teal-300 flex items-center gap-1.5">
              <span>📲 Install Gurukul AI PWA</span>
            </div>
            <p className="text-[11px] text-slate-200 font-medium">
              Install as a native desktop/mobile app for instant 1-click access and offline study!
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleInstallClick}
              className="px-3.5 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-black text-xs shadow-md transition-all flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Install</span>
            </button>
            <button
              onClick={handleDismissBanner}
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white text-xs cursor-pointer"
              title="Dismiss Popup"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </>
  );
}
