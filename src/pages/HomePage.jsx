import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CalendarHeart,
  CheckCircle2,
  Gift,
  Heart,
  KeyRound,
  Lock,
  MapPin,
  Search,
  Share2,
  Sparkles,
} from 'lucide-react';
import Navbar from '../components/Navbar.jsx';
import MobileBottomNav from '../components/MobileBottomNav.jsx';
import CreateRegistryModal from '../components/CreateRegistryModal.jsx';
import { api, saveGuestCode } from '../lib/api.js';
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

  return (
    <div className="min-h-screen bg-[#FAF7F2] pb-20 sm:pb-0">
      <Navbar onCreateClick={openCreateModal} />

      {/* Editorial Hero */}
      <section className="relative overflow-hidden border-b border-[#E6DFD3]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#DFD4C3] bg-[#F3EDE2] px-3.5 py-1.5 text-xs font-semibold tracking-wider uppercase text-[#7B6237]">
              <Sparkles className="h-3.5 w-3.5 text-[#B89352]" />
              Private Wedding Gift Registries
            </span>

            <h1 className="mt-5 font-serif-editorial text-4xl leading-[1.08] font-semibold tracking-tight text-[#2A2622] sm:text-6xl">
              Share what you truly need.{' '}
              <span className="italic font-medium text-[#4A614D]">
                Only your invited guests can view &amp; gift.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#5F584F] sm:text-lg">
              Couples manage their wishlist in a private dashboard and share a unique invite code
              with wedding guests—so only your guests open your wedding list and claim gifts with
              zero duplicates.
            </p>

            {/* Guest Invite Code Entry Box */}
            <form
              onSubmit={handleOpenWithCode}
              className="mt-7 max-w-lg rounded-2xl border border-[#DFD5C5] bg-white p-3 shadow-sm"
            >
              <label className="block px-2 text-xs font-semibold uppercase tracking-wider text-[#6E675E]">
                Attending a Wedding? Enter Couple&rsquo;s Invite Code
              </label>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B89352]" />
                  <input
                    type="text"
                    required
                    placeholder="Enter invite code (e.g. ANUB26)"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                    className="w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] py-2.5 pl-10 pr-4 font-mono text-sm uppercase tracking-wider text-[#2A2622] outline-none transition focus:border-[#4A614D] focus:ring-2 focus:ring-[#4A614D]/15"
                  />
                </div>
                <button
                  type="submit"
                  disabled={unlocking}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#4A614D] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3B4F3E] disabled:opacity-60"
                >
                  {unlocking ? 'Opening...' : 'Open List'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
              {unlockError && (
                <p className="mt-2 px-2 text-xs font-medium text-red-700">{unlockError}</p>
              )}
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#2A2622] px-7 py-3.5 text-sm font-semibold text-[#FAF7F2] shadow-md transition hover:bg-[#3F3934]"
              >
                Create Couple Registry
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link
                to="/r/anubhav-and-swati"
                className="inline-flex items-center gap-2 rounded-full border border-[#D4CBB9] bg-white px-6 py-3.5 text-sm font-semibold text-[#2A2622] transition hover:border-[#4A614D] hover:bg-[#F5F0E6]"
              >
                Try Sample: Anubhav &amp; Swati
              </Link>
            </div>
          </div>

          {/* Editorial Sample Preview Card */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-4">
                <div>
                  <p className="text-xs font-semibold tracking-widest uppercase text-[#8C8377]">
                    Sample Wedding Registry
                  </p>
                  <h2 className="mt-0.5 font-serif-editorial text-2xl font-semibold text-[#2A2622]">
                    Anubhav &amp; Swati
                  </h2>
                </div>
                <span className="rounded-full bg-[#4A614D]/10 px-3 py-1 text-xs font-semibold text-[#4A614D]">
                  26 Feb 2027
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

      {/* How It Works */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="text-center">
          <p className="text-xs font-semibold tracking-widest uppercase text-[#8C8377]">
            Two Dedicated Dashboards
          </p>
          <h2 className="mt-2 font-serif-editorial text-3xl font-semibold text-[#2A2622] sm:text-4xl">
            How EverAfter Works
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#4A614D]/10 text-[#4A614D]">
              <Gift className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-serif-editorial text-2xl font-semibold text-[#2A2622]">
              1. Couple Dashboard
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#6E675E]">
              Couples log in with their passcode, write what they need with quantities and links,
              and get a private guest invite code.
            </p>
          </div>

          <div className="rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#B89352]/15 text-[#8A682C]">
              <Share2 className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-serif-editorial text-2xl font-semibold text-[#2A2622]">
              2. Share Invite Code
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#6E675E]">
              Share your wedding link and invite code on WhatsApp or cards—guests unlock only your
              couple&rsquo;s list using that code.
            </p>
          </div>

          <div className="rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#8F5B4A]/10 text-[#7A4838]">
              <Heart className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-serif-editorial text-2xl font-semibold text-[#2A2622]">
              3. Claim Without Duplicates
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#6E675E]">
              Guests reserve gifts, confirm if they&rsquo;re attending, and leave heartfelt wedding
              wishes while keeping the list up to date for everyone else.
            </p>
          </div>
        </div>
      </section>

      {/* Couple Directory (Locked behind each couple's code) */}
      <section className="border-t border-[#E6DFD3] bg-[#F3EDE2]/60 py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold tracking-widest uppercase text-[#8C8377]">
                Invite-Code Protected
              </p>
              <h2 className="mt-1 font-serif-editorial text-3xl font-semibold text-[#2A2622]">
                Wedding Registries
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
                Loading wedding registries...
              </div>
            ) : registries.length === 0 ? (
              <div className="col-span-full rounded-3xl border border-dashed border-[#D8CFC0] bg-white/70 p-10 text-center">
                <p className="text-sm text-[#6E675E]">No matching couples found.</p>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="mt-3 cursor-pointer text-sm font-semibold text-[#4A614D] hover:underline"
                >
                  Create a new wedding registry →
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
