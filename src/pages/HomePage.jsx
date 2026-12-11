import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CalendarHeart,
  Check,
  CheckCircle2,
  Film,
  KeyRound,
  Lock,
  MapPin,
  Play,
  Search,
  Share2,
  Sparkles,
} from 'lucide-react';
import Navbar from '../components/Navbar.jsx';
import MobileBottomNav from '../components/MobileBottomNav.jsx';
import CreateRegistryModal from '../components/CreateRegistryModal.jsx';
import { api, getShareBaseUrl, saveGuestCode } from '../lib/api.js';
import { shareRegistryLink } from '../lib/native.js';
import { formatWeddingDate } from '../lib/format.js';

export default function HomePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isCreateOpen, setIsCreateOpen] = useState(searchParams.get('create') === '1');
  const [registries, setRegistries] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const [inviteCode, setInviteCode] = useState('');
  const [unlockError, setUnlockError] = useState('');
  const [unlocking, setUnlocking] = useState(false);

  const [activeVideo, setActiveVideo] = useState('promo'); // 'promo' | 'walkthrough'
  const [hasIntroVideo, setHasIntroVideo] = useState(true);
  const [copiedPromo, setCopiedPromo] = useState(false);

  useEffect(() => {
    if (searchParams.get('create') === '1') {
      setIsCreateOpen(true);
    }
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .listRegistries(query)
      .then((data) => {
        if (active) setRegistries(data.registries || []);
      })
      .catch(() => {
        if (active) setRegistries([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    function handleTrySample() {
    saveGuestCode('anubhav-and-swati', 'ANUB26');
    navigate('/r/anubhav-and-swati');
  }

  async function handleShareApp() {
    const url = getShareBaseUrl();
    const res = await shareRegistryLink({
      title: 'ShagunList — Making Every Shagun Special',
      text: 'Your Wedding, Your Wishlist. Create your wedding gift list or try the sample with code ANUB26:',
      url,
    });
    if (res === 'copied') {
      setCopiedPromo(true);
      setTimeout(() => setCopiedPromo(false), 2000);
    }
  }

  return () => {
      active = false;
    };
  }, [query]);

  function openCreateModal() {
    setIsCreateOpen(true);
  }

  function closeCreateModal() {
    setIsCreateOpen(false);
    if (searchParams.get('create')) {
      searchParams.delete('create');
      setSearchParams(searchParams, { replace: true });
    }
  }

  async function handleOpenWithCode(e) {
    e.preventDefault();
    setUnlockError('');
    setUnlocking(true);
    try {
      const res = await api.unlockByInviteCode(inviteCode);
      saveGuestCode(res.slug, res.guest_code);
      navigate(`/r/${res.slug}`);
    } catch (err) {
      setUnlockError(err.message);
    } finally {
      setUnlocking(false);
    }
  }

  function handleTrySample() {
    saveGuestCode('anubhav-and-swati', 'ANUB26');
    navigate('/r/anubhav-and-swati');
  }

  async function handleShareApp() {
    const url = getShareBaseUrl();
    const res = await shareRegistryLink({
      title: 'ShagunList — Making Every Shagun Special',
      text: 'Your Wedding, Your Wishlist. Create your wedding gift list or try the sample with code ANUB26:',
      url,
    });
    if (res === 'copied') {
      setCopiedPromo(true);
      setTimeout(() => setCopiedPromo(false), 2000);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] pb-24 sm:pb-0">
      <Navbar onCreateClick={openCreateModal} />

      {/* Centered Editorial Hero with Intro Video Slot */}
      <section className="border-b border-[#E6DFD3] bg-gradient-to-b from-[#FAF7F2] via-[#F6EFE4]/70 to-[#FAF7F2]">
        <div className="mx-auto max-w-4xl px-4 py-12 text-center sm:px-6 sm:py-16">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#DFD4C3] bg-[#EFE8DC] px-4 py-1.5 text-[11px] font-semibold tracking-widest uppercase text-[#6B573A]">
            <Sparkles className="h-3.5 w-3.5 text-[#B89352]" />
            Making Every Shagun Special
          </span>

          <h1 className="mt-5 font-serif-editorial text-4xl leading-[1.08] font-semibold tracking-tight text-[#2A2622] sm:text-6xl">
            Your Wedding, Your Wishlist.
          </h1>

          <p className="mt-2 font-serif-editorial text-2xl italic text-[#7B5A3A] sm:text-3xl">
            Aapki Shaadi, Aapki Wishlist.
          </p>

          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#5F584F] sm:text-base">
            Create your personalised gift list and let your loved ones make your special day even
            more memorable—with zero duplicate gifts.
          </p>

          {/* Video Mode Switcher */}
          <div className="mt-7 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-[#DFD2C0] bg-white/85 p-1.5 shadow-sm">
            <button
              type="button"
              onClick={() => {
                setHasIntroVideo(true);
                setActiveVideo('promo');
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                activeVideo === 'promo'
                  ? 'bg-[#7A5736] text-[#FAF7F2] shadow-sm'
                  : 'text-[#5F584F] hover:bg-[#F3EDE2]'
              }`}
            >
              <Play className="h-3.5 w-3.5" />
              Why ShagunList? (30s)
            </button>
            <button
              type="button"
              onClick={() => {
                setHasIntroVideo(true);
                setActiveVideo('walkthrough');
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                activeVideo === 'walkthrough'
                  ? 'bg-[#4A614D] text-[#FAF7F2] shadow-sm'
                  : 'text-[#5F584F] hover:bg-[#F3EDE2]'
              }`}
            >
              <Film className="h-3.5 w-3.5" />
              App Walkthrough (24s)
            </button>
          </div>

          {/* Centered Interactive Promotional Video Card */}
          <div className="mx-auto mt-4 overflow-hidden rounded-3xl border border-[#DFD2C0] bg-white shadow-xl">
            {hasIntroVideo ? (
              <video
                key={activeVideo}
                src={activeVideo === 'promo' ? '/promo-ugc.mp4' : '/intro.mp4'}
                poster={activeVideo === 'promo' ? '/promo-ugc-poster.jpg' : '/intro-poster.jpg'}
                controls
                playsInline
                preload="metadata"
                onError={() => setHasIntroVideo(false)}
                className="aspect-video w-full bg-[#2A2622] object-cover"
              />
            ) : (
              <div className="flex aspect-video w-full flex-col items-center justify-center bg-gradient-to-br from-[#DFCBB2] to-[#CEB494] px-6 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-[#7A5736] shadow-md">
                  <Play className="ml-0.5 h-7 w-7 fill-current" />
                </div>
                <p className="mt-4 text-base font-semibold text-[#FFFFFF] drop-shadow-sm sm:text-lg">
                  Your ShagunList introduction video
                </p>
                <p className="mt-1 text-xs text-white/85">
                  See how couples &amp; guests celebrate every Shagun thoughtfully
                </p>
              </div>
            )}

            {/* Interactive Bar Directly Below Video */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEAE0] bg-[#FAF7F2] px-4 py-3 text-left sm:px-6">
              <p className="text-xs text-[#5F584F]">
                {activeVideo === 'promo'
                  ? 'Ready to skip duplicate gifts? Create your list or test the live sample:'
                  : 'See the Couple Dashboard & Guest Wishlist in action:'}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleTrySample}
                  className="cursor-pointer rounded-full border border-[#D4CBB9] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#4A614D] transition hover:bg-[#EFE9DF]"
                >
                  Try Sample (ANUB26) →
                </button>
                <button
                  type="button"
                  onClick={handleShareApp}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#D4CBB9] bg-white px-3.5 py-1.5 text-xs font-medium text-[#5F584F] transition hover:bg-[#EFE9DF]"
                >
                  {copiedPromo ? <Check className="h-3.5 w-3.5 text-[#4A614D]" /> : <Share2 className="h-3.5 w-3.5" />}
                  {copiedPromo ? 'Copied!' : 'Share'}
                </button>
              </div>
            </div>
          </div>

          {/* Primary Hero CTA */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#7A5736] px-8 py-3.5 text-sm font-semibold text-[#FAF7F2] shadow-md transition hover:bg-[#64462A]"
            >
              Create Your List
              <ArrowRight className="h-4 w-4" />
            </button>

            <Link
              to="/how-it-works"
              className="inline-flex items-center gap-2 rounded-full border border-[#D4CBB9] bg-white px-6 py-3.5 text-sm font-semibold text-[#2A2622] transition hover:bg-[#F5F0E6]"
            >
              How It Works
            </Link>
          </div>
        </div>
      </section>

      {/* Guest Invite Code Entry + Sample Registry Preview */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold tracking-widest uppercase text-[#8C8377]">
              Attending a Wedding?
            </p>
            <h2 className="mt-1 font-serif-editorial text-3xl font-semibold text-[#2A2622] sm:text-4xl">
              Open a Couple&rsquo;s Gift List
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#5F584F]">
              Every wedding list is private. Enter the invite code shared by the couple to unlock
              only their wishlist, reserve a gift, and leave your blessings.
            </p>

            <form
              onSubmit={handleOpenWithCode}
              className="mt-5 max-w-lg rounded-2xl border border-[#DFD5C5] bg-white p-3.5 shadow-sm"
            >
              <label className="block px-1 text-xs font-semibold uppercase tracking-wider text-[#6E675E]">
                Enter Couple&rsquo;s Invite Code
              </label>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B89352]" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. ANUB26"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                    className="w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] py-2.5 pl-10 pr-4 font-mono text-sm uppercase tracking-wider text-[#2A2622] outline-none transition focus:border-[#4A614D] focus:ring-2 focus:ring-[#4A614D]/15"
                  />
                </div>
                <button
                  type="submit"
                  disabled={unlocking}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#4A614D] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3B4F3E] disabled:opacity-60"
                >
                  {unlocking ? 'Opening...' : 'Open List'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
              {unlockError && (
                <p className="mt-2 px-1 text-xs font-medium text-red-700">{unlockError}</p>
              )}
            </form>
          </div>

          {/* Sample Card: Anubhav & Swati */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-md">
              <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-4">
                <div>
                  <p className="text-xs font-semibold tracking-widest uppercase text-[#8C8377]">
                    Sample Wedding List
                  </p>
                  <h3 className="mt-0.5 font-serif-editorial text-2xl font-semibold text-[#2A2622]">
                    Anubhav &amp; Swati
                  </h3>
                </div>
                <span className="rounded-full bg-[#4A614D]/10 px-3 py-1 text-xs font-semibold text-[#4A614D]">
                  25 Feb 2027
                </span>
              </div>

              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between rounded-2xl border border-[#EFEAE0] bg-[#FAF7F2] p-3.5">
                  <div>
                    <span className="inline-block rounded-full bg-[#B89352]/15 px-2 py-0.5 text-[11px] font-semibold text-[#8A682C]">
                      Most Needed
                    </span>
                    <p className="mt-1 text-sm font-semibold text-[#2A2622]">
                      Cast Iron Dutch Oven (5.5 Qt)
                    </p>
                    <p className="text-xs text-[#6E675E]">Kitchen &amp; Dining • ₹8,500</p>
                  </div>
                  <span className="rounded-full bg-[#4A614D] px-3 py-1 text-xs font-medium text-white">
                    Available
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-2xl border border-[#EFEAE0] bg-[#FAF7F2] p-3.5">
                  <div>
                    <span className="inline-block rounded-full bg-[#4A614D]/10 px-2 py-0.5 text-[11px] font-semibold text-[#3B4F3E]">
                      2 of 4 Claimed
                    </span>
                    <p className="mt-1 text-sm font-semibold text-[#2A2622]">
                      Handcrafted Ceramic Dinner Set
                    </p>
                    <p className="text-xs text-[#6E675E]">Claimed by Ritu Mausi &amp; Rajesh Uncle</p>
                  </div>
                  <CheckCircle2 className="h-5 w-5 text-[#4A614D]" />
                </div>

                <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-dashed border-[#DFD5C5] bg-[#FDFBF7] p-3.5 text-xs">
                  <div>
                    <span className="text-[#7A7167]">Guest Invite Code</span>
                    <p className="mt-0.5 font-mono text-sm font-bold text-[#4A614D]">ANUB26</p>
                  </div>
                  <div>
                    <span className="text-[#7A7167]">Couple Passcode</span>
                    <p className="mt-0.5 font-mono text-sm font-bold text-[#2A2622]">2027</p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#EFEAE0] pt-4 text-xs text-[#6E675E]">
                <Link
                  to="/r/anubhav-and-swati/manage"
                  className="font-medium text-[#6E675E] hover:text-[#2A2622]"
                >
                  Couple Dashboard →
                </Link>
                <Link
                  to="/r/anubhav-and-swati"
                  className="font-semibold text-[#4A614D] hover:underline"
                >
                  Open Guest View →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Couple Directory (Invite-Code Protected) */}
      <section className="border-t border-[#E6DFD3] bg-[#F3EDE2]/60 py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold tracking-widest uppercase text-[#8C8377]">
                Invite-Code Protected
              </p>
              <h2 className="mt-1 font-serif-editorial text-3xl font-semibold text-[#2A2622]">
                Wedding Lists
              </h2>
            </div>

            <div className="relative w-full sm:w-80">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C8377]" />
              <input
                type="text"
                placeholder="Find couple by name or city..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full rounded-full border border-[#D8CFC0] bg-white py-2.5 pl-10 pr-4 text-sm text-[#2A2622] outline-none transition focus:border-[#4A614D] focus:ring-2 focus:ring-[#4A614D]/15"
              />
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {loading ? (
              <div className="col-span-full py-10 text-center text-sm text-[#6E675E]">
                Loading wedding lists...
              </div>
            ) : registries.length === 0 ? (
              <div className="col-span-full rounded-3xl border border-dashed border-[#D8CFC0] bg-white/70 p-10 text-center">
                <p className="text-sm text-[#6E675E]">No matching couples found.</p>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="mt-3 cursor-pointer text-sm font-semibold text-[#4A614D] hover:underline"
                >
                  Create a new wedding list →
                </button>
              </div>
            ) : (
              registries.map((reg) => (
                <div
                  key={reg.id}
                  className="flex flex-col justify-between rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-serif-editorial text-2xl font-semibold text-[#2A2622]">
                        {reg.couple_names}
                      </h3>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#B89352]/15 px-2.5 py-1 text-[11px] font-medium text-[#8A682C]">
                        <Lock className="h-3 w-3" />
                        Code Protected
                      </span>
                    </div>

                    <div className="mt-3 space-y-1.5 text-xs text-[#6E675E]">
                      {reg.wedding_date && (
                        <p className="flex items-center gap-1.5">
                          <CalendarHeart className="h-3.5 w-3.5 text-[#B89352]" />
                          {formatWeddingDate(reg.wedding_date)}
                        </p>
                      )}
                      {reg.venue && (
                        <p className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#8C8377]" />
                          {reg.venue}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[#EFEAE0] pt-4">
                    <Link
                      to={`/r/${reg.slug}/manage`}
                      className="text-xs font-medium text-[#7A7167] hover:text-[#2A2622]"
                    >
                      Couple Login
                    </Link>
                    <Link
                      to={`/r/${reg.slug}`}
                      className="inline-flex items-center gap-1 rounded-full bg-[#4A614D] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#3B4F3E]"
                    >
                      Enter Invite Code
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <CreateRegistryModal isOpen={isCreateOpen} onClose={closeCreateModal} />
      <MobileBottomNav onCreateClick={openCreateModal} />
    </div>
  );
}
