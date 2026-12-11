import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { HeartHandshake, Plus, Server } from 'lucide-react';
import { isNativeMobile } from '../lib/native.js';
import ServerSettingsModal from './ServerSettingsModal.jsx';

export default function Navbar({ onCreateClick }) {
  const [serverModalOpen, setServerModalOpen] = useState(false);
  const { pathname } = useLocation();
  const native = isNativeMobile();

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#E6DFD3] bg-[#FAF7F2]/90 pt-safe backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 group">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#4A614D] text-[#FAF7F2] shadow-sm transition-transform group-hover:scale-105">
              <HeartHandshake className="h-4.5 w-4.5" />
            </span>
            <div>
              <span className="font-serif-editorial text-2xl font-semibold tracking-tight text-[#2A2622]">
                ShagunList
              </span>
              <span className="hidden md:inline-block ml-2 text-xs tracking-widest uppercase text-[#8C8377]">
                Making Every Shagun Special
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-1 sm:gap-2.5">
            {native && (
              <button
                type="button"
                onClick={() => setServerModalOpen(true)}
                aria-label="Configure API Server"
                title="Configure API Server URL"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#DFD5C5] bg-white px-3 py-2 text-xs font-medium text-[#5B544C] hover:bg-[#EFE9DF]"
              >
                <Server className="h-3.5 w-3.5 text-[#4A614D]" />
                <span className="hidden sm:inline">Server</span>
              </button>
            )}

            <Link
              to="/"
              className={`hidden sm:inline-flex items-center rounded-full px-3.5 py-2 text-sm font-medium transition ${
                pathname === '/'
                  ? 'bg-[#EFE9DF] text-[#2A2622]'
                  : 'text-[#5B544C] hover:bg-[#EFE9DF] hover:text-[#2A2622]'
              }`}
            >
              Home
            </Link>

            <Link
              to="/how-it-works"
              className={`hidden sm:inline-flex items-center rounded-full px-3.5 py-2 text-sm font-medium transition ${
                pathname === '/how-it-works'
                  ? 'bg-[#EFE9DF] text-[#2A2622]'
                  : 'text-[#5B544C] hover:bg-[#EFE9DF] hover:text-[#2A2622]'
              }`}
            >
              How it works
            </Link>

            <Link
              to="/r/anubhav-and-swati"
              className="hidden md:inline-flex items-center rounded-full px-3.5 py-2 text-sm font-medium text-[#5B544C] transition hover:bg-[#EFE9DF] hover:text-[#2A2622]"
            >
              Sample List
            </Link>

            {onCreateClick ? (
              <button
                type="button"
                onClick={onCreateClick}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#4A614D] px-4 py-2 text-sm font-medium text-[#FAF7F2] shadow-sm transition hover:bg-[#3B4F3E]"
              >
                <Plus className="h-4 w-4" />
                Create List
              </button>
            ) : (
              <Link
                to="/?create=1"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#4A614D] px-4 py-2 text-sm font-medium text-[#FAF7F2] shadow-sm transition hover:bg-[#3B4F3E]"
              >
                <Plus className="h-4 w-4" />
                Create List
              </Link>
            )}
          </nav>
        </div>
      </header>

      <ServerSettingsModal isOpen={serverModalOpen} onClose={() => setServerModalOpen(false)} />
    </>
  );
}
