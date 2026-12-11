import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Download, MoreVertical, Share, Smartphone, X } from 'lucide-react';

const DISMISS_KEY = 'shagunlist_install_dismissed';

function isStandaloneMode() {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function getMobileEnvironment() {
  const ua = window.navigator.userAgent.toLowerCase();
  const isIos = /iphone|ipad|ipod/.test(ua);
  const isAndroid = /android/.test(ua);
  const isInApp = /whatsapp|instagram|fban|fbav|telegram|line\/|; wv\)/.test(ua);
  const isMobile = isIos || isAndroid;
  return { isIos, isAndroid, isInApp, isMobile };
}

export default function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showGuide, setShowGuide] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  const env = getMobileEnvironment();

  useEffect(() => {
    if (Capacitor.isNativePlatform() || isStandaloneMode() || dismissed) {
      return;
    }

    function handleBeforeInstallPrompt(e) {
      e.preventDefault();
      setDeferredPrompt(e);
    }

    function handleAppInstalled() {
      setDeferredPrompt(null);
      setShowGuide(false);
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
    setShowGuide(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore storage errors
    }
  }

  async function handleInstall() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      return;
    }
    setShowGuide(true);
  }

  if (Capacitor.isNativePlatform() || isStandaloneMode() || dismissed) {
    return null;
  }

  // Show on desktop only when browser supports direct prompt; on mobile always offer install/guide
  if (!deferredPrompt && !env.isMobile) {
    return null;
  }

  return (
    <>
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
              <p className="text-xs text-[#D8CFC0]">
                {env.isInApp
                  ? 'Open in Chrome/Safari to install'
                  : deferredPrompt
                    ? 'Add to your home screen for quick access'
                    : 'Save to your home screen like an app'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleInstall}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#C5A059] px-3.5 py-1.5 text-xs font-semibold text-[#2A2622] transition hover:bg-[#D4B06A]"
            >
              <Download className="h-3.5 w-3.5" />
              {deferredPrompt ? 'Install' : 'How to'}
            </button>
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

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A2622]/55 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-sm rounded-3xl border border-[#E6DFD3] bg-[#FAF7F2] p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="Close"
              className="absolute right-4 top-4 rounded-full p-2 text-[#7A7167] hover:bg-[#EFE9DF]"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#4A614D]/10 text-[#4A614D]">
              <Smartphone className="h-5 w-5" />
            </div>
            <h3 className="mt-3 font-serif-editorial text-2xl font-semibold text-[#2A2622]">
              Add ShagunList to Home Screen
            </h3>

            {env.isInApp ? (
              <div className="mt-3 space-y-2 text-sm text-[#5F584F]">
                <p>
                  You opened this link inside an in-app browser (such as WhatsApp or Instagram),
                  which blocks app installation.
                </p>
                <p className="font-medium text-[#2A2622]">
                  Tap the <strong>⋮</strong> menu and choose{' '}
                  <strong>&ldquo;Open in Chrome&rdquo;</strong> (or <strong>Safari</strong> on
                  iPhone), then tap <strong>Add to Home Screen</strong>.
                </p>
              </div>
            ) : env.isIos ? (
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-[#5F584F]">
                <li>
                  Make sure you are on the live <strong>HTTPS</strong> website in{' '}
                  <strong>Safari</strong>.
                </li>
                <li>
                  Tap the <Share className="inline h-4 w-4 text-[#4A614D]" /> <strong>Share</strong>{' '}
                  button at the bottom of the screen.
                </li>
                <li>
                  Scroll down and tap <strong>&ldquo;Add to Home Screen&rdquo;</strong>.
                </li>
              </ol>
            ) : (
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-[#5F584F]">
                <li>
                  Open the live <strong>HTTPS</strong> site in <strong>Google Chrome</strong>.
                </li>
                <li>
                  Tap the <MoreVertical className="inline h-4 w-4 text-[#4A614D]" />{' '}
                  <strong>3-dot menu</strong> in the top-right corner.
                </li>
                <li>
                  Tap <strong>&ldquo;Add to Home screen&rdquo;</strong> →{' '}
                  <strong>Install</strong>.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full cursor-pointer rounded-full bg-[#4A614D] py-2.5 text-sm font-semibold text-white hover:bg-[#3B4F3E]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
