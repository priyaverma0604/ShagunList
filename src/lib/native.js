import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { StatusBar, Style } from '@capacitor/status-bar';

export function isNativeMobile() {
  return Capacitor.isNativePlatform();
}

export async function initNativeChrome() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setStyle({ style: Style.Light });
    await StatusBar.setBackgroundColor({ color: '#FAF7F2' });
  } catch {
    // Ignore on platforms where status bar styling is unavailable
  }
}

/**
 * Use native OS share sheet on Capacitor mobile, falling back to Web Share / clipboard.
 * @param {{ title: string, text: string, url: string }} payload
 * @returns {Promise<'shared' | 'copied'>}
 */
export async function shareRegistryLink({ title, text, url }) {
  if (Capacitor.isNativePlatform()) {
    await Share.share({
      title,
      text,
      url,
      dialogTitle: 'Share Wedding Registry',
    });
    return 'shared';
  }

  if (navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return 'shared';
    } catch {
      // Fall back to clipboard if user dismissed or Web Share failed
    }
  }

  await navigator.clipboard?.writeText(url);
  return 'copied';
}
