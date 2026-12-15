'use client';

import React, { useState, useEffect } from 'react';
import {
  Download,
  Smartphone,
  Share,
  PlusSquare,
  MoreVertical,
  X,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import { isNativePlatform } from '@/lib/capacitorBridge';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PWAInstallButtonProps {
  variant?: 'login' | 'profile';
}

export default function PWAInstallButton({ variant = 'login' }: PWAInstallButtonProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isNative, setIsNative] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const native = isNativePlatform();
    setIsNative(native);

    const isStandaloneMode =
      native ||
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsStandalone(Boolean(isStandaloneMode));

    const userAgent = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(userAgent));

    const earlyPrompt = (
      window as unknown as { __pwaDeferredPrompt?: BeforeInstallPromptEvent | null }
    ).__pwaDeferredPrompt;
    if (earlyPrompt) {
      setDeferredPrompt(earlyPrompt);
    }

    const handleEarlyPrompt = () => {
      const promptRef = (
        window as unknown as { __pwaDeferredPrompt?: BeforeInstallPromptEvent | null }
      ).__pwaDeferredPrompt;
      if (promptRef) {
        setDeferredPrompt(promptRef);
      }
    };

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      (window as unknown as { __pwaDeferredPrompt?: Event }).__pwaDeferredPrompt = e;
    };

    const handleAppInstalled = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
      toast.success('Empire Plaza Delivery App installed on your phone!');
    };

    window.addEventListener('pwa-prompt-available', handleEarlyPrompt);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('pwa-prompt-available', handleEarlyPrompt);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  // Automatically hide install button inside native Android APK or installed PWA standalone mode
  if (isStandalone) {
    if (variant === 'profile') {
      return (
        <div className="flex items-center justify-center gap-2 py-2 text-emerald-700 text-xs font-semibold">
          <CheckCircle2 size={15} className="shrink-0" />
          <span>{isNative ? 'Android App Active' : 'Installed on Phone (App Mode)'}</span>
        </div>
      );
    }
    return null;
  }

  const handleInstallClick = async () => {
    const prompt =
      deferredPrompt ||
      (typeof window !== 'undefined'
        ? (window as unknown as { __pwaDeferredPrompt?: BeforeInstallPromptEvent | null })
            .__pwaDeferredPrompt
        : null);

    if (prompt) {
      try {
        await prompt.prompt();
        const choice = await prompt.userChoice;
        if (choice.outcome === 'accepted') {
          toast.success('Installing Empire Plaza Delivery App...');
        }
        setDeferredPrompt(null);
        if (typeof window !== 'undefined') {
          (window as unknown as { __pwaDeferredPrompt?: null }).__pwaDeferredPrompt = null;
        }
        return;
      } catch (err) {
        console.warn('Install prompt error:', err);
      }
    }

    setShowInstructions(true);
  };

  return (
    <>
      {variant === 'login' ? (
        <button
          type="button"
          onClick={handleInstallClick}
          className="w-full min-h-[52px] py-3 px-4 rounded-xl bg-brand-gold/15 hover:bg-brand-gold/25 border border-brand-gold/50 text-brand-gold font-semibold text-sm flex items-center justify-between transition-colors active:scale-[0.98] cursor-pointer"
        >
          <div className="flex items-center gap-3 text-left">
            <div className="w-9 h-9 rounded-lg bg-brand-gold/20 flex items-center justify-center text-brand-gold shrink-0">
              <Smartphone size={18} />
            </div>
            <div>
              <span className="font-bold text-sm text-brand-gold block leading-tight">
                Install Rider App
              </span>
              <span className="text-xs text-brand-cream/80 font-normal block mt-0.5">
                Add to your phone Home Screen
              </span>
            </div>
          </div>

          <span className="w-9 h-9 rounded-lg bg-brand-gold text-brand-green-dark flex items-center justify-center shrink-0">
            <Download size={17} />
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleInstallClick}
          className="w-full min-h-[52px] py-3 px-4 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm flex items-center justify-between transition-colors active:scale-[0.98] cursor-pointer"
        >
          <div className="flex items-center gap-3 text-left">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Smartphone size={18} />
            </div>
            <div>
              <div className="font-bold text-sm leading-tight">Install Rider App</div>
              <div className="text-xs text-emerald-100 mt-0.5">
                Launch directly from phone Home Screen
              </div>
            </div>
          </div>
          <Download size={18} className="text-white shrink-0" />
        </button>
      )}

      {showInstructions && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Install app on phone"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-4 pb-safe"
        >
          <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-3xl p-5 text-white shadow-2xl space-y-4 relative">
            <button
              type="button"
              onClick={() => setShowInstructions(false)}
              aria-label="Close install instructions"
              className="absolute top-3 right-3 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-white rounded-full"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3 pr-10">
              <div className="w-10 h-10 rounded-xl bg-brand-gold/20 border border-brand-gold/40 flex items-center justify-center text-brand-gold font-serif font-black text-base shrink-0">
                ep
              </div>
              <div>
                <h3 className="font-bold text-base text-white">Install on Your Phone</h3>
                <p className="text-xs text-slate-300">Add to Home Screen in 3 quick steps</p>
              </div>
            </div>

            {isIOS ? (
              <ol className="space-y-3 bg-slate-800/80 p-4 rounded-2xl text-sm text-slate-100">
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-brand-gold/20 text-brand-gold flex items-center justify-center text-xs font-bold shrink-0">
                    1
                  </span>
                  <span>
                    Tap the <strong>Share</strong> button{' '}
                    <Share size={14} className="inline mx-1 text-sky-400" /> in Safari.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-brand-gold/20 text-brand-gold flex items-center justify-center text-xs font-bold shrink-0">
                    2
                  </span>
                  <span>
                    Scroll down and tap <strong>Add to Home Screen</strong>{' '}
                    <PlusSquare size={14} className="inline mx-1 text-emerald-400" />.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-brand-gold/20 text-brand-gold flex items-center justify-center text-xs font-bold shrink-0">
                    3
                  </span>
                  <span>
                    Tap <strong>Add</strong> at the top right to finish.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-3 bg-slate-800/80 p-4 rounded-2xl text-sm text-slate-100">
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-brand-gold/20 text-brand-gold flex items-center justify-center text-xs font-bold shrink-0">
                    1
                  </span>
                  <span>
                    Tap the browser <strong>Menu (3 dots)</strong>{' '}
                    <MoreVertical size={14} className="inline mx-1 text-brand-gold" /> at the top
                    right.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-brand-gold/20 text-brand-gold flex items-center justify-center text-xs font-bold shrink-0">
                    2
                  </span>
                  <span>
                    Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-brand-gold/20 text-brand-gold flex items-center justify-center text-xs font-bold shrink-0">
                    3
                  </span>
                  <span>
                    Tap <strong>Install</strong> to open EP Delivery full-screen like a mobile app.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowInstructions(false)}
              className="w-full min-h-[48px] rounded-xl bg-brand-gold text-brand-green-dark font-bold text-sm active:scale-[0.98] transition cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}
