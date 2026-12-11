import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CalendarHeart,
  Check,
  CheckCircle2,
  ExternalLink,
  Gift,
  Heart,
  KeyRound,
  Lock,
  LogOut,
  MapPin,
  RotateCcw,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar.jsx';
import MobileBottomNav from '../components/MobileBottomNav.jsx';
import GiftArtwork from '../components/GiftArtwork.jsx';
import ClaimGiftModal from '../components/ClaimGiftModal.jsx';
import { api, getSavedGuestCode, getShareBaseUrl, saveGuestCode } from '../lib/api.js';
import { shareRegistryLink } from '../lib/native.js';
import {
  formatPrice,
  formatWeddingDate,
  getDaysUntilWedding,
  PRIORITY_META,
} from '../lib/format.js';

export default function RegistryGuestPage() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [slowWake, setSlowWake] = useState(false);
  const [error, setError] = useState('');

  // Guest invite code gate state
  const [guestCodeInput, setGuestCodeInput] = useState('');
  const [guestAuthError, setGuestAuthError] = useState('');
  const [unlocking, setUnlocking] = useState(false);

  const [activeTab, setActiveTab] = useState('gifts');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [statusFilter, setStatusFilter] = useState('all'); // all | available | claimed
  const [sortBy, setSortBy] = useState('priority'); // priority | price_asc | price_desc

  const [claimingGift, setClaimingGift] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Release claim modal state
  const [releaseTarget, setReleaseTarget] = useState(null); // { claimId, guestName, giftTitle }
  const [releaseCode, setReleaseCode] = useState('');
  const [releaseError, setReleaseError] = useState('');
  const [releasing, setReleasing] = useState(false);

  const loadRegistry = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getRegistry(slug);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    if (!loading) {
      setSlowWake(false);
      return;
    }
    const timer = setTimeout(() => setSlowWake(true), 3000);
    return () => clearTimeout(timer);
  }, [loading]);

  useEffect(() => {
    loadRegistry();
  }, [loadRegistry]);

  async function handleUnlockGuest(e) {
    e.preventDefault();
    setGuestAuthError('');
    setUnlocking(true);
    try {
      const res = await api.verifyGuestCode(slug, guestCodeInput);
      saveGuestCode(slug, res.guest_code);
      setGuestCodeInput('');
      await loadRegistry();
    } catch (err) {
      setGuestAuthError(err.message);
    } finally {
      setUnlocking(false);
    }
  }

  function handleLockGuest() {
    saveGuestCode(slug, '');
    loadRegistry();
  }

  const categories = useMemo(() => {
    if (!data?.gifts) return ['All'];
    const unique = Array.from(new Set(data.gifts.map((g) => g.category)));
    return ['All', ...unique];
  }, [data]);

  const stats = useMemo(() => {
    const gifts = data?.gifts || [];
    const totalNeeded = gifts.reduce((s, g) => s + g.quantity, 0);
    const totalClaimed = gifts.reduce((s, g) => s + g.claimed_quantity, 0);
    const pct = totalNeeded > 0 ? Math.round((totalClaimed / totalNeeded) * 100) : 0;
    return { totalNeeded, totalClaimed, pct };
  }, [data]);

  const filteredGifts = useMemo(() => {
    const gifts = [...(data?.gifts || [])];
    const filtered = gifts.filter((g) => {
      if (selectedCategory !== 'All' && g.category !== selectedCategory) return false;
      if (statusFilter === 'available' && g.is_fully_claimed) return false;
      if (statusFilter === 'claimed' && !g.is_fully_claimed) return false;
      return true;
    });

    if (sortBy === 'price_asc') {
      filtered.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    } else if (sortBy === 'price_desc') {
      filtered.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    } else {
      const rank = { must_have: 0, normal: 1, dream: 2 };
      filtered.sort((a, b) => {
        if (a.is_fully_claimed !== b.is_fully_claimed) {
          return a.is_fully_claimed ? 1 : -1;
        }
        return (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1);
      });
    }
    return filtered;
  }, [data, selectedCategory, statusFilter, sortBy]);

  async function handleCopyShareLink() {
    const shareUrl = `${getShareBaseUrl()}/r/${slug}`;
    const savedCode = getSavedGuestCode(slug);
    const result = await shareRegistryLink({
      title: `${data?.registry?.couple_names || 'Wedding'} Gift Registry`,
      text: savedCode
        ? `Open ${data?.registry?.couple_names || 'our'} wedding gift registry using Invite Code ${savedCode}:`
        : `Browse and claim gifts for ${data?.registry?.couple_names || 'the couple'} on ShagunList:`,
      url: shareUrl,
    });
    if (result === 'copied') {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  }

  async function handleReleaseClaim(e) {
    e.preventDefault();
    if (!releaseTarget) return;
    setReleaseError('');
    setReleasing(true);
    try {
      await api.releaseClaim(slug, releaseTarget.claimId, { claimCode: releaseCode });
      setReleaseTarget(null);
      setReleaseCode('');
      await loadRegistry();
    } catch (err) {
      setReleaseError(err.message);
    } finally {
      setReleasing(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF7F2]">
        <Navbar />
        <div className="mx-auto max-w-md px-4 py-24 text-center">
          <p className="text-sm font-medium text-[#2A2622]">Loading wedding registry...</p>
          {slowWake && (
            <p className="mt-2 text-xs text-[#6E675E]">
              Waking up the server—this can take up to 30 seconds on free hosting. Hang tight!
            </p>
          )}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#FAF7F2]">
        <Navbar />
        <div className="mx-auto max-w-xl px-4 py-24 text-center">
          <h1 className="font-serif-editorial text-3xl font-semibold text-[#2A2622]">
            Registry Not Found
          </h1>
          <p className="mt-2 text-sm text-[#6E675E]">
            {error || 'We could not find a wedding registry at this link.'}
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex rounded-full bg-[#4A614D] px-6 py-2.5 text-sm font-semibold text-white"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const { registry, wishes, locked } = data;
  const daysLeft = getDaysUntilWedding(registry.wedding_date);

  // Guest Invite Code Gate
  if (locked) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] pb-24">
        <Navbar />
        <div className="mx-auto max-w-md px-4 py-16">
          <div className="rounded-3xl border border-[#E6DFD3] bg-white p-8 text-center shadow-lg">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#B89352]/15 text-[#8A682C]">
              <KeyRound className="h-7 w-7" />
            </div>

            <p className="mt-4 text-xs font-semibold tracking-widest uppercase text-[#8C8377]">
              Private Wedding List
            </p>
            <h1 className="mt-1 font-serif-editorial text-3xl font-semibold text-[#2A2622] sm:text-4xl">
              {registry.couple_names}
            </h1>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-[#6E675E]">
              {registry.wedding_date && (
                <span className="flex items-center gap-1">
                  <CalendarHeart className="h-3.5 w-3.5 text-[#B89352]" />
                  {formatWeddingDate(registry.wedding_date)}
                </span>
              )}
              {registry.venue && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#8C8377]" />
                  {registry.venue}
                </span>
              )}
            </div>

            <p className="mt-4 text-sm text-[#6E675E]">
              Enter the wedding invite code shared by {registry.couple_names} to view their gift
              wishlist and claim a gift.
            </p>

            {slug === 'anubhav-and-swati' && (
              <div className="mt-4 rounded-xl border border-[#DFD4C3] bg-[#F3EDE2] px-3.5 py-2.5 text-xs text-[#6E675E]">
                Sample guest invite code: <strong className="font-mono text-[#2A2622]">ANUB26</strong>
              </div>
            )}

            <form onSubmit={handleUnlockGuest} className="mt-5 space-y-3 text-left">
              {guestAuthError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {guestAuthError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#5F584F]">
                  Guest Invite Code
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="Enter invite code"
                  value={guestCodeInput}
                  onChange={(e) => setGuestCodeInput(e.target.value.toUpperCase())}
                  className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-4 py-3 text-center font-mono text-base tracking-widest uppercase text-[#2A2622] outline-none focus:border-[#4A614D] focus:ring-2 focus:ring-[#4A614D]/15"
                />
              </div>

              <button
                type="submit"
                disabled={unlocking}
                className="w-full cursor-pointer rounded-full bg-[#4A614D] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3B4F3E] disabled:opacity-60"
              >
                {unlocking ? 'Verifying...' : 'Unlock Wedding List'}
              </button>
            </form>

            <div className="mt-6 flex items-center justify-between border-t border-[#EFEAE0] pt-4 text-xs">
              <Link to="/" className="font-medium text-[#6E675E] hover:text-[#2A2622]">
                ← All Registries
              </Link>
              <Link
                to={`/r/${slug}/manage`}
                className="inline-flex items-center gap-1 font-semibold text-[#4A614D] hover:underline"
              >
                <Lock className="h-3 w-3" />
                Couple Dashboard
              </Link>
            </div>
          </div>
        </div>
        <MobileBottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] pb-24">
      <Navbar />

      {/* Editorial Wedding Banner */}
      <section className="border-b border-[#E6DFD3] bg-gradient-to-b from-[#F5EFE5] to-[#FAF7F2]">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="flex flex-col items-center text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD4C3] bg-white/80 px-3.5 py-1 text-xs font-semibold tracking-widest uppercase text-[#8A682C]">
              <Sparkles className="h-3.5 w-3.5 text-[#B89352]" />
              Guest Gift Dashboard
            </span>

            <h1 className="mt-4 font-serif-editorial text-4xl font-semibold tracking-tight text-[#2A2622] sm:text-6xl">
              {registry.couple_names}
            </h1>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-[#5F584F]">
              {registry.wedding_date && (
                <span className="flex items-center gap-1.5">
                  <CalendarHeart className="h-4 w-4 text-[#B89352]" />
                  {formatWeddingDate(registry.wedding_date)}
                  {daysLeft !== null && daysLeft >= 0 && (
                    <span className="ml-1 rounded-full bg-[#4A614D]/10 px-2 py-0.5 text-xs font-medium text-[#4A614D]">
                      {daysLeft === 0 ? 'Today!' : `${daysLeft} days to go`}
                    </span>
                  )}
                </span>
              )}
              {registry.venue && (
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#8C8377]" />
                  {registry.venue}
                </span>
              )}
            </div>

            {registry.welcome_note && (
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#5B544C]">
                {registry.welcome_note}
              </p>
            )}

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#D4CBB9] bg-white px-5 py-2.5 text-sm font-medium text-[#2A2622] shadow-sm transition hover:bg-[#F5F0E6]"
              >
                {copiedLink ? <Check className="h-4 w-4 text-[#4A614D]" /> : <Share2 className="h-4 w-4 text-[#4A614D]" />}
                {copiedLink ? 'Share Link Copied!' : 'Share Registry'}
              </button>

              <Link
                to={`/r/${slug}/manage`}
                className="inline-flex items-center gap-1.5 rounded-full border border-transparent bg-[#EAE2D4] px-5 py-2.5 text-sm font-medium text-[#4F4840] transition hover:bg-[#DFD5C5]"
              >
                <Lock className="h-3.5 w-3.5" />
                Couple Dashboard
              </Link>

              {getSavedGuestCode(slug) && (
                <button
                  type="button"
                  onClick={handleLockGuest}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-medium text-[#7A7167] transition hover:bg-[#EFE9DF]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Lock
                </button>
              )}
            </div>
          </div>

          {/* Fulfillment Progress Bar */}
          <div className="mx-auto mt-10 max-w-xl rounded-2xl border border-[#E6DFD3] bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-[#5F584F]">
              <span>
                <strong className="text-[#2A2622]">{stats.totalClaimed}</strong> of{' '}
                <strong className="text-[#2A2622]">{stats.totalNeeded}</strong> needed items claimed
              </span>
              <span className="font-semibold text-[#4A614D]">{stats.pct}% fulfilled</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#EFE9DF]">
              <div
                className="h-full rounded-full bg-[#4A614D] transition-all duration-500"
                style={{ width: `${stats.pct}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6DFD3] pb-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('gifts')}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition ${
                activeTab === 'gifts'
                  ? 'bg-[#4A614D] text-white shadow-sm'
                  : 'bg-white text-[#5F584F] border border-[#E6DFD3] hover:bg-[#F3EDE2]'
              }`}
            >
              <Gift className="h-4 w-4" />
              Gift Wishlist ({data.gifts.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('wishes')}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition ${
                activeTab === 'wishes'
                  ? 'bg-[#4A614D] text-white shadow-sm'
                  : 'bg-white text-[#5F584F] border border-[#E6DFD3] hover:bg-[#F3EDE2]'
              }`}
            >
              <Heart className="h-4 w-4" />
              Wedding Wishes ({wishes.length})
            </button>
          </div>

          {activeTab === 'gifts' && (
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-full border border-[#DDD5C7] bg-white px-3.5 py-2 text-xs font-medium text-[#3D3731] outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="available">Still Needed</option>
                <option value="claimed">Already Claimed</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-full border border-[#DDD5C7] bg-white px-3.5 py-2 text-xs font-medium text-[#3D3731] outline-none"
              >
                <option value="priority">Sort: Most Needed</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          )}
        </div>

        {activeTab === 'gifts' ? (
          <>
            {/* Category Filter Pills */}
            <div className="mt-5 flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    selectedCategory === cat
                      ? 'bg-[#2A2622] text-[#FAF7F2]'
                      : 'border border-[#E2D9CB] bg-white text-[#5F584F] hover:bg-[#F3EDE2]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {filteredGifts.length === 0 ? (
              <div className="mt-10 rounded-3xl border border-dashed border-[#D8CFC0] bg-white/80 p-12 text-center">
                <Gift className="mx-auto h-10 w-10 text-[#B89352]" />
                <h3 className="mt-3 font-serif-editorial text-2xl font-semibold text-[#2A2622]">
                  {data.gifts.length === 0 ? 'No gifts added yet' : 'No gifts match this filter'}
                </h3>
                <p className="mt-1 text-sm text-[#6E675E]">
                  {data.gifts.length === 0
                    ? 'The couple is still curating their wishlist. Check back soon or open the Couple Dashboard to add items!'
                    : 'Try clearing your category or status filter to see more items.'}
                </p>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredGifts.map((gift) => {
                  const priority = PRIORITY_META[gift.priority] || PRIORITY_META.normal;
                  const priceLabel = formatPrice(gift.price, registry.currency);

                  return (
                    <article
                      key={gift.id}
                      className={`group flex flex-col overflow-hidden rounded-3xl border bg-white shadow-sm transition ${
                        gift.is_fully_claimed
                          ? 'border-[#E6DFD3] opacity-90'
                          : 'border-[#E6DFD3] hover:-translate-y-0.5 hover:shadow-lg'
                      }`}
                    >
                      <div className="relative">
                        <GiftArtwork
                          imageUrl={gift.image_url}
                          category={gift.category}
                          title={gift.title}
                          className="h-52"
                        />

                        {/* Priority Tag */}
                        <span
                          className={`absolute left-3.5 top-3.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm ${priority.badgeClass} bg-white/90`}
                        >
                          {priority.label}
                        </span>

                        {/* Claimed Badge */}
                        {gift.is_fully_claimed ? (
                          <span className="absolute right-3.5 top-3.5 inline-flex items-center gap-1 rounded-full bg-[#4A614D] px-3 py-1 text-xs font-semibold text-white shadow">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Claimed
                          </span>
                        ) : gift.quantity > 1 ? (
                          <span className="absolute right-3.5 top-3.5 rounded-full bg-[#2A2622]/80 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                            {gift.remaining_quantity} of {gift.quantity} left
                          </span>
                        ) : null}
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-[11px] font-semibold tracking-wider uppercase text-[#8C8377]">
                              {gift.category}
                            </span>
                            {priceLabel && (
                              <span className="text-sm font-bold text-[#2A2622]">{priceLabel}</span>
                            )}
                          </div>

                          <h3 className="mt-1.5 font-serif-editorial text-2xl leading-snug font-semibold text-[#2A2622]">
                            {gift.title}
                          </h3>

                          {gift.description && (
                            <p className="mt-2 text-sm leading-relaxed text-[#6E675E]">
                              {gift.description}
                            </p>
                          )}

                          {gift.claims.length > 0 && (
                            <div className="mt-3 space-y-1.5 rounded-2xl bg-[#FAF7F2] p-3 text-xs text-[#5F584F]">
                              {gift.claims.map((c) => (
                                <div key={c.id} className="flex items-center justify-between gap-2">
                                  <span>
                                    Reserved by <strong className="text-[#2A2622]">{c.guest_name}</strong>
                                    {gift.quantity > 1 ? ` (${c.quantity})` : ''}
                                  </span>
                                  <button
                                    type="button"
                                    title="Release this claim using your 6-character claim code"
                                    onClick={() => {
                                      setReleaseTarget({
                                        claimId: c.id,
                                        guestName: c.guest_name,
                                        giftTitle: gift.title,
                                      });
                                      setReleaseCode('');
                                      setReleaseError('');
                                    }}
                                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 text-[11px] text-[#8C8377] hover:text-[#2A2622]"
                                  >
                                    <RotateCcw className="h-3 w-3" />
                                    Undo
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="mt-5 flex items-center gap-2.5 pt-2">
                          {gift.product_url && (
                            <a
                              href={gift.product_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-full border border-[#D8CFC0] px-3.5 py-2.5 text-xs font-semibold text-[#3D3731] transition hover:bg-[#F3EDE2]"
                            >
                              Store
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}

                          <button
                            type="button"
                            disabled={gift.is_fully_claimed}
                            onClick={() => setClaimingGift(gift)}
                            className={`flex-1 rounded-full px-4 py-2.5 text-sm font-semibold transition ${
                              gift.is_fully_claimed
                                ? 'cursor-not-allowed bg-[#EAE3D7] text-[#8C8377]'
                                : 'cursor-pointer bg-[#4A614D] text-white shadow-sm hover:bg-[#3B4F3E]'
                            }`}
                          >
                            {gift.is_fully_claimed ? 'Fully Claimed' : 'Claim This Gift'}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          /* Wedding Wishes Wall */
          <div className="mt-6">
            {wishes.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#D8CFC0] bg-white/80 p-12 text-center">
                <Heart className="mx-auto h-10 w-10 text-[#B89352]" />
                <h3 className="mt-3 font-serif-editorial text-2xl font-semibold text-[#2A2622]">
                  No wedding wishes yet
                </h3>
                <p className="mt-1 text-sm text-[#6E675E]">
                  When guests claim a gift, their warm messages for {registry.couple_names} appear here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {wishes.map((w) => (
                  <div
                    key={w.id}
                    className="rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-sm"
                  >
                    <p className="font-serif-editorial text-xl leading-relaxed italic text-[#2A2622]">
                      &ldquo;{w.wish_message}&rdquo;
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EFEAE0] pt-3 text-xs text-[#6E675E]">
                      <div>
                        <span className="font-semibold text-[#2A2622]">{w.guest_name}</span>
                        <span className="mx-1.5">•</span>
                        <span>Gifted {w.gift_title}</span>
                      </div>
                      <span className="rounded-full bg-[#4A614D]/10 px-2.5 py-0.5 font-medium text-[#4A614D]">
                        {w.attending ? 'Attending' : 'Sending from afar'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Claim Gift Modal */}
      <ClaimGiftModal
        gift={claimingGift}
        slug={slug}
        currency={registry.currency}
        coupleNames={registry.couple_names}
        onClose={() => setClaimingGift(null)}
        onClaimed={() => {
          loadRegistry();
        }}
      />

      {/* Release Claim Modal */}
      {releaseTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A2622]/45 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-3xl border border-[#E6DFD3] bg-[#FAF7F2] p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setReleaseTarget(null)}
              aria-label="Close"
              className="absolute right-4 top-4 rounded-full p-2 text-[#7A7167] hover:bg-[#EFE9DF]"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="font-serif-editorial text-2xl font-semibold text-[#2A2622]">
              Release Gift Reservation
            </h3>
            <p className="mt-1 text-sm text-[#6E675E]">
              Enter the 6-character claim code you received when reserving{' '}
              <strong className="text-[#2A2622]">{releaseTarget.giftTitle}</strong>.
            </p>
            <form onSubmit={handleReleaseClaim} className="mt-4 space-y-3">
              {releaseError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {releaseError}
                </div>
              )}
              <input
                type="text"
                required
                placeholder="e.g. E8K4M2"
                value={releaseCode}
                onChange={(e) => setReleaseCode(e.target.value.toUpperCase())}
                className="w-full rounded-xl border border-[#DDD5C7] bg-white px-4 py-2.5 font-mono text-sm tracking-widest uppercase outline-none focus:border-[#4A614D]"
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setReleaseTarget(null)}
                  className="rounded-full px-4 py-2 text-sm text-[#6E675E] hover:bg-[#EFE9DF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={releasing}
                  className="cursor-pointer rounded-full bg-[#2A2622] px-5 py-2 text-sm font-semibold text-white hover:bg-[#3F3934]"
                >
                  {releasing ? 'Releasing...' : 'Release Gift'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <MobileBottomNav />
    </div>
  );
}
