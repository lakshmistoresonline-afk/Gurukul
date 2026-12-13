'use client';

import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export default function PwaRegister() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isOnline, setIsOnline] = useState<boolean>(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsOnline(navigator.onLine);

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

      // Handle Install Prompt (Exclusively for Pinned Header Install Action)
      const handleBeforeInstall = (e: any) => {
        e.preventDefault();
        setDeferredPrompt(e);
        (window as any).__pwa_deferred_prompt = e;
        window.dispatchEvent(new CustomEvent('pwaInstallAvailable'));
      };

      const handleHeaderInstallTrigger = () => {
        const prompt = (window as any).__pwa_deferred_prompt || deferredPrompt;
        if (prompt) {
          prompt.prompt();
          prompt.userChoice.then(() => {
            setDeferredPrompt(null);
            delete (window as any).__pwa_deferred_prompt;
          });
        }
      };

      window.addEventListener('beforeinstallprompt', handleBeforeInstall);
      window.addEventListener('triggerPwaInstall', handleHeaderInstallTrigger);

      window.addEventListener('appinstalled', () => {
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

  return (
    <>
      {/* Offline Status Badge Banner */}
      {!isOnline && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-amber-500 text-slate-950 font-black text-xs py-2 px-4 text-center shadow-lg flex items-center justify-center gap-2">
          <WifiOff className="w-4 h-4" />
          <span>You are currently offline. Gurukul AI is running in Adaptive Offline PWA Mode.</span>
        </div>
      )}
    </>
  );
}
