import { Link, useLocation } from 'react-router-dom';
import { Gift, Home, PlusCircle } from 'lucide-react';

export default function MobileBottomNav({ onCreateClick }) {
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  const isSample = pathname.startsWith('/r/anubhav-and-swati');

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E6DFD3] bg-[#FAF7F2]/95 pb-safe backdrop-blur-md sm:hidden">
      <div className="grid grid-cols-3">
        <Link
          to="/"
          className={`flex flex-col items-center justify-center py-2.5 text-[11px] font-medium transition ${
            isHome ? 'text-[#4A614D]' : 'text-[#7A7167]'
          }`}
        >
          <Home className="h-5 w-5" />
          <span className="mt-1">Explore</span>
        </Link>

        <Link
          to="/r/anubhav-and-swati"
          className={`flex flex-col items-center justify-center py-2.5 text-[11px] font-medium transition ${
            isSample ? 'text-[#4A614D]' : 'text-[#7A7167]'
          }`}
        >
          <Gift className="h-5 w-5" />
          <span className="mt-1">Sample List</span>
        </Link>

        {onCreateClick ? (
          <button
            type="button"
            onClick={onCreateClick}
            className="flex cursor-pointer flex-col items-center justify-center py-2.5 text-[11px] font-medium text-[#4A614D]"
          >
            <PlusCircle className="h-5 w-5" />
            <span className="mt-1">Create</span>
          </button>
        ) : (
          <Link
            to="/?create=1"
            className="flex flex-col items-center justify-center py-2.5 text-[11px] font-medium text-[#4A614D]"
          >
            <PlusCircle className="h-5 w-5" />
            <span className="mt-1">Create</span>
          </Link>
        )}
      </div>
    </nav>
  );
}
