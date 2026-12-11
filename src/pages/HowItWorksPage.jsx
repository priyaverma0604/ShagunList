import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Gift,
  Heart,
  KeyRound,
  Lock,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import Navbar from '../components/Navbar.jsx';
import MobileBottomNav from '../components/MobileBottomNav.jsx';
import CreateRegistryModal from '../components/CreateRegistryModal.jsx';

export default function HowItWorksPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#FAF7F2] pb-24 sm:pb-16">
      <Navbar onCreateClick={() => setIsCreateOpen(true)} />

      {/* Header */}
      <section className="border-b border-[#E6DFD3] bg-gradient-to-b from-[#F5EFE5] to-[#FAF7F2] py-14 text-center">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#DFD4C3] bg-white/80 px-4 py-1.5 text-xs font-semibold tracking-widest uppercase text-[#7B6237]">
            <Sparkles className="h-3.5 w-3.5 text-[#B89352]" />
            Making Every Shagun Special
          </span>
          <h1 className="mt-4 font-serif-editorial text-4xl font-semibold text-[#2A2622] sm:text-5xl">
            How ShagunList Works
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#5F584F] sm:text-lg">
            A simple, private way for couples to share what they truly need—and for wedding guests
            to gift with love and zero duplicates.
          </p>
        </div>
      </section>

      {/* For Couples */}
      <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-widest uppercase text-[#8A682C]">
              For the Couple
            </p>
            <h2 className="mt-1 font-serif-editorial text-3xl font-semibold text-[#2A2622]">
              Create &amp; Maintain Your Wedding List
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex cursor-pointer items-center gap-2 self-start rounded-full bg-[#4A614D] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3B4F3E]"
          >
            Create List
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-4">
          <div className="rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-sm">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#4A614D]/10 text-sm font-bold text-[#4A614D]">
              01
            </span>
            <h3 className="mt-4 font-serif-editorial text-2xl font-semibold text-[#2A2622]">
              Create Your List
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#6E675E]">
              Add your couple names, wedding date, venue, a private couple passcode, and your unique
              Guest Invite Code.
            </p>
          </div>

          <div className="rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-sm">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#B89352]/15 text-sm font-bold text-[#8A682C]">
              02
            </span>
            <h3 className="mt-4 font-serif-editorial text-2xl font-semibold text-[#2A2622]">
              Add What You Need
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#6E675E]">
              List kitchenware, home essentials, experiences, quantities, approximate prices, and
              helpful product links.
            </p>
          </div>

          <div className="rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-sm">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#4A614D]/10 text-sm font-bold text-[#4A614D]">
              03
            </span>
            <h3 className="mt-4 font-serif-editorial text-2xl font-semibold text-[#2A2622]">
              Share Invite Code
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#6E675E]">
              Tap &ldquo;Share Invite &amp; Code&rdquo; to send your wedding link and invite code on
              WhatsApp or invitation cards.
            </p>
          </div>

          <div className="rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-sm">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#8F5B4A]/10 text-sm font-bold text-[#7A4838]">
              04
            </span>
            <h3 className="mt-4 font-serif-editorial text-2xl font-semibold text-[#2A2622]">
              Track Claims &amp; Wishes
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#6E675E]">
              Open your Couple Dashboard anytime to see who claimed what, who is attending, and read
              every heartfelt message.
            </p>
          </div>
        </div>
      </section>

      {/* For Guests */}
      <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <div>
          <p className="text-xs font-semibold tracking-widest uppercase text-[#4A614D]">
            For Wedding Guests
          </p>
          <h2 className="mt-1 font-serif-editorial text-3xl font-semibold text-[#2A2622]">
            Unlock &amp; Gift in Under a Minute
          </h2>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#B89352]/15 text-[#8A682C]">
              <KeyRound className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-serif-editorial text-2xl font-semibold text-[#2A2622]">
              Enter the Invite Code
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#6E675E]">
              Only guests who have the couple&rsquo;s invite code (for example,{' '}
              <code className="font-mono font-semibold text-[#2A2622]">ANUB26</code>) can unlock and
              view that wedding&rsquo;s list.
            </p>
          </div>

          <div className="rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#4A614D]/10 text-[#4A614D]">
              <Gift className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-serif-editorial text-2xl font-semibold text-[#2A2622]">
              Reserve Without Duplicates
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#6E675E]">
              Tap &ldquo;Claim This Gift&rdquo; on any item. It updates immediately for everyone else
              so two families never bring the exact same gift.
            </p>
          </div>

          <div className="rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#8F5B4A]/10 text-[#7A4838]">
              <Heart className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-serif-editorial text-2xl font-semibold text-[#2A2622]">
              Leave a Wedding Blessing
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#6E675E]">
              Confirm whether you&rsquo;re attending, add a warm wish on the Wishes Wall, and save
              your 6-character claim code in case plans change.
            </p>
          </div>
        </div>
      </section>

      {/* Highlights / FAQ */}
      <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <div className="grid grid-cols-1 gap-6 rounded-3xl border border-[#E6DFD3] bg-[#F3EDE2]/70 p-6 sm:p-8 md:grid-cols-3">
          <div className="flex gap-3.5">
            <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-[#4A614D]" />
            <div>
              <h3 className="font-semibold text-[#2A2622]">Private by Default</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#6E675E]">
                Every couple&rsquo;s gift list is locked behind their Guest Invite Code, and editing
                requires the couple&rsquo;s private passcode.
              </p>
            </div>
          </div>

          <div className="flex gap-3.5">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#B89352]" />
            <div>
              <h3 className="font-semibold text-[#2A2622]">No Guest Sign-Up Needed</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#6E675E]">
                Elders and friends can open your wedding link on any phone browser in seconds without
                creating passwords.
              </p>
            </div>
          </div>

          <div className="flex gap-3.5">
            <Smartphone className="mt-0.5 h-6 w-6 shrink-0 text-[#4A614D]" />
            <div>
              <h3 className="font-semibold text-[#2A2622]">Installable on Phone</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#6E675E]">
                Works as a fast mobile web app—and guests or couples can add ShagunList straight to
                their home screen.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4 text-center">
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#4A614D] px-7 py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#3B4F3E]"
          >
            Create List Now
            <ArrowRight className="h-4 w-4" />
          </button>
          <Link
            to="/r/anubhav-and-swati"
            className="inline-flex items-center gap-2 rounded-full border border-[#D4CBB9] bg-white px-6 py-3.5 text-sm font-semibold text-[#2A2622] transition hover:bg-[#F5F0E6]"
          >
            <Share2 className="h-4 w-4 text-[#B89352]" />
            Try Sample: Anubhav &amp; Swati (Code: ANUB26)
          </Link>
        </div>
      </section>

      <CreateRegistryModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} />
      <MobileBottomNav onCreateClick={() => setIsCreateOpen(true)} />
    </div>
  );
}
