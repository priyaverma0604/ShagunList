import { useState } from 'react';
import { Server, X } from 'lucide-react';
import { getApiBaseUrl, getDefaultNativeApiUrl, setApiBaseUrl } from '../lib/api.js';

export default function ServerSettingsModal({ isOpen, onClose }) {
  const [url, setUrl] = useState(() => getApiBaseUrl());

  if (!isOpen) return null;

  function handleSave(e) {
    e.preventDefault();
    setApiBaseUrl(url);
    onClose();
    window.location.reload();
  }

  function handleReset() {
    const def = getDefaultNativeApiUrl();
    setUrl(def);
    setApiBaseUrl('');
    onClose();
    window.location.reload();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A2622]/45 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-3xl border border-[#E6DFD3] bg-[#FAF7F2] p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-full p-2 text-[#7A7167] hover:bg-[#EFE9DF]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#4A614D]/10 text-[#4A614D]">
            <Server className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-serif-editorial text-2xl font-semibold text-[#2A2622]">
              API Server URL
            </h2>
            <p className="text-xs text-[#6E675E]">Configure where the mobile app syncs registries</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#6E675E]">
              Server Address
            </label>
            <input
              type="url"
              required
              placeholder="http://10.0.2.2:3001"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#4A614D]"
            />
            <p className="mt-1.5 text-xs text-[#7A7167]">
              Android emulator default: <code className="text-[#2A2622]">http://10.0.2.2:3001</code>.
              On a physical phone, enter your PC&rsquo;s Wi-Fi IP (e.g.{' '}
              <code className="text-[#2A2622]">http://192.168.1.x:3001</code>) or live HTTPS domain.
            </p>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-medium text-[#6E675E] hover:underline"
            >
              Reset to Default
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full px-4 py-2 text-sm text-[#6E675E] hover:bg-[#EFE9DF]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="cursor-pointer rounded-full bg-[#4A614D] px-5 py-2 text-sm font-semibold text-white hover:bg-[#3B4F3E]"
              >
                Save &amp; Reload
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
