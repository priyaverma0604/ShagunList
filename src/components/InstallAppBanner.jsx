import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Download, Share, X } from 'lucide-react';

const DISMISS_KEY = 'everafter_install_dismissed';

function isStandaloneMode() {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function isIosSafari() {
  const ua = window.navigator.userAgent.toLowerCase();
  const isIos = /iphone|ipad|ipod/.test(ua);
  const isSafari = /safari/.test(ua) && !/crios|fxios|edgios/.test(ua);
  return isIos && isSafari;
}

export default function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showIosTip, setShowIosTip] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (Capacitor.isNativePlatform() || isStandaloneMode() || dismissed) {
      return;
    }

    if (isIosSafari()) {
      setShowIosTip(true);
    }

    function handleBeforeInstallPrompt(e) {
      e.preventDefault();
      setDeferredPrompt(e);
    }

    function handleAppInstalled() {
      setDeferredPrompt(null);
      setShowIosTip(false);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [dismissed]);

  function handleDismiss() {
    setDismissed(true);
    setDeferredPrompt(null);
    setShowIosTip(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore storage errors
    }
  }

  async function handleInstall() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  }

  if (dismissed || (!deferredPrompt && !showIosTip)) {
    return null;
  }

  return (
    <div className="fixed bottom-20 left-4 right-4 z-40 mx-auto max-w-md sm:bottom-5 sm:left-auto sm:right-5">
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#DFD4C3] bg-[#2A2622] px-4 py-3 text-[#FAF7F2] shadow-xl">
        <div className="flex items-center gap-3">
          <img
            src="/icon-192.png"
            alt="ShagunList"
            className="h-10 w-10 shrink-0 rounded-xl border border-[#C5A059]/40"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold">Install ShagunList App</p>
            {deferredPrompt ? (
              <p className="text-xs text-[#D8CFC0]">
                Add to your home screen for quick access
              </p>
            ) : (
              <p className="flex items-center gap-1 text-xs text-[#D8CFC0]">
                Tap <Share className="inline h-3.5 w-3.5 text-[#C5A059]" /> then &ldquo;Add to Home
                Screen&rdquo;
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {deferredPrompt && (
            <button
              type="button"
              onClick={handleInstall}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#C5A059] px-3.5 py-1.5 text-xs font-semibold text-[#2A2622] transition hover:bg-[#D4B06A]"
            >
              <Download className="h-3.5 w-3.5" />
              Install
            </button>
          )}
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss install banner"
            className="cursor-pointer rounded-full p-1.5 text-[#B5ABA0] transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
