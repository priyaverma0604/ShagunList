import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  Edit3,
  Eye,
  Gift,
  Heart,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  Settings,
  Trash2,
  Users,
} from 'lucide-react';
import Navbar from '../components/Navbar.jsx';
import MobileBottomNav from '../components/MobileBottomNav.jsx';
import GiftFormModal from '../components/GiftFormModal.jsx';
import { api, getSavedPasscode, getShareBaseUrl, saveGuestCode, savePasscode } from '../lib/api.js';
import { shareRegistryLink } from '../lib/native.js';
import { CURRENCY_OPTIONS, formatPrice, PRIORITY_META } from '../lib/format.js';

export default function RegistryManagePage() {
  const { slug } = useParams();
  const [passcode, setPasscode] = useState(() => getSavedPasscode(slug));
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState('');

  const [manageData, setManageData] = useState(null);
  const [loading, setLoading] = useState(Boolean(getSavedPasscode(slug)));
  const [activeTab, setActiveTab] = useState('gifts'); // gifts | claims | settings
  const [copiedGuestLink, setCopiedGuestLink] = useState(false);

  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const [editingGift, setEditingGift] = useState(null);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState(null);
  const [newPasscode, setNewPasscode] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsFeedback, setSettingsFeedback] = useState('');

  const fetchManage = useCallback(
    async (codeToUse) => {
      if (!codeToUse) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setAuthError('');
      try {
        const res = await api.getManageData(slug, codeToUse);
        setManageData(res);
        if (res.registry.guest_code) {
          saveGuestCode(slug, res.registry.guest_code);
        }
        setSettingsForm({
          couple_names: res.registry.couple_names,
          wedding_date: res.registry.wedding_date || '',
          venue: res.registry.venue || '',
          welcome_note: res.registry.welcome_note || '',
          currency: res.registry.currency || '₹',
          guest_code: res.registry.guest_code || '',
          show_claimer_names: Boolean(res.registry.show_claimer_names),
        });
      } catch (err) {
        if (err.status === 401) {
          savePasscode(slug, '');
          setPasscode('');
          setManageData(null);
          setAuthError('Please enter your couple passcode to unlock.');
        } else {
          setAuthError(err.message);
        }
      } finally {
        setLoading(false);
      }
    },
    [slug]
  );

  useEffect(() => {
    const saved = getSavedPasscode(slug);
    if (saved) {
      setPasscode(saved);
      fetchManage(saved);
    } else {
      setLoading(false);
    }
  }, [slug, fetchManage]);

  async function handleUnlock(e) {
    e.preventDefault();
    setAuthError('');
    try {
      await api.verifyPasscode(slug, passcodeInput);
      savePasscode(slug, passcodeInput);
      setPasscode(passcodeInput);
      setPasscodeInput('');
      await fetchManage(passcodeInput);
    } catch (err) {
      setAuthError(err.message);
    }
  }

  function handleLock() {
    savePasscode(slug, '');
    setPasscode('');
    setManageData(null);
  }

  async function handleCopyGuestLink() {
    const guestUrl = `${getShareBaseUrl()}/r/${slug}`;
    const inviteCode = manageData?.registry?.guest_code || '';
    const coupleNames = manageData?.registry?.couple_names || 'our wedding';
    const inviteText = `You're invited to ${coupleNames}! Open our wedding gift wishlist at ${guestUrl} using Guest Invite Code: ${inviteCode}`;

    const result = await shareRegistryLink({
      title: `${coupleNames} — Wedding Gift Registry`,
      text: inviteText,
      url: guestUrl,
    });
    if (result === 'copied') {
      await navigator.clipboard?.writeText(inviteText).catch(() => {});
      setCopiedGuestLink(true);
      setTimeout(() => setCopiedGuestLink(false), 2500);
    }
  }

  async function handleSaveGift(payload) {
    if (editingGift) {
      await api.updateGift(slug, passcode, editingGift.id, payload);
    } else {
      await api.createGift(slug, passcode, payload);
    }
    await fetchManage(passcode);
  }

  async function handleDeleteGift(gift) {
    if (!window.confirm(`Remove "${gift.title}" from your registry?`)) return;
    await api.deleteGift(slug, passcode, gift.id);
    await fetchManage(passcode);
  }

  async function handleReleaseClaim(claim) {
    if (!window.confirm(`Release "${claim.gift_title}" claimed by ${claim.guest_name}?`)) return;
    await api.releaseClaim(slug, claim.id, { passcode });
    await fetchManage(passcode);
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsFeedback('');
    try {
      await api.updateRegistry(slug, passcode, {
        ...settingsForm,
        ...(newPasscode.trim() ? { new_passcode: newPasscode.trim() } : {}),
      });
      if (newPasscode.trim()) {
        savePasscode(slug, newPasscode.trim());
        setPasscode(newPasscode.trim());
        setNewPasscode('');
      }
      setSettingsFeedback('Registry details updated.');
      await fetchManage(newPasscode.trim() || passcode);
    } catch (err) {
      setSettingsFeedback(err.message);
    } finally {
      setSavingSettings(false);
    }
  }

  const stats = useMemo(() => {
    const gifts = manageData?.gifts || [];
    const claims = manageData?.claims || [];
    const totalItemsNeeded = gifts.reduce((s, g) => s + g.quantity, 0);
    const totalClaimed = claims.reduce((s, c) => s + c.quantity, 0);
    const attendingCount = claims.filter((c) => c.attending).length;
    const wishesCount = claims.filter((c) => c.wish_message && c.wish_message.trim()).length;
    return { totalItemsNeeded, totalClaimed, attendingCount, wishesCount };
  }, [manageData]);

  // Couple Passcode Gate
  if (!passcode || !manageData) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] pb-24">
        <Navbar />
        <div className="mx-auto max-w-md px-4 py-20">
          <div className="rounded-3xl border border-[#E6DFD3] bg-white p-8 shadow-lg">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#4A614D]/10 text-[#4A614D]">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-serif-editorial text-3xl font-semibold text-[#2A2622]">
              Couple Dashboard
            </h1>
            <p className="mt-1 text-sm text-[#6E675E]">
              Enter your couple passcode to maintain your gift list, get your guest invite code,
              and read guest wishes.
            </p>

            {slug === 'anubhav-and-swati' && (
              <div className="mt-4 rounded-xl border border-[#DFD4C3] bg-[#F3EDE2] px-3.5 py-2.5 text-xs text-[#6E675E]">
                Sample couple passcode: <strong className="font-mono text-[#2A2622]">2027</strong>
              </div>
            )}

            <form onSubmit={handleUnlock} className="mt-5 space-y-4">
              {authError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {authError}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-[#3D3731]">Couple Passcode</label>
                <input
                  type="password"
                  required
                  autoFocus
                  placeholder="Enter couple passcode"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-4 py-2.5 text-sm outline-none focus:border-[#4A614D] focus:ring-2 focus:ring-[#4A614D]/15"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full cursor-pointer rounded-full bg-[#4A614D] py-3 text-sm font-semibold text-white transition hover:bg-[#3B4F3E]"
              >
                {loading ? 'Unlocking...' : 'Unlock Couple Dashboard'}
              </button>
            </form>

            <div className="mt-5 text-center">
              <Link to={`/r/${slug}`} className="text-xs font-medium text-[#6E675E] hover:underline">
                ← Go to Guest View
              </Link>
            </div>
          </div>
        </div>
        <MobileBottomNav />
      </div>
    );
  }

  const { registry, gifts, claims } = manageData;

  return (
    <div className="min-h-screen bg-[#FAF7F2] pb-24">
      <Navbar />

      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        {/* Header Bar */}
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-sm lg:flex-row lg:items-center">
          <div>
            <Link
              to={`/r/${slug}`}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#6E675E] hover:text-[#2A2622]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Open Guest View
            </Link>
            <h1 className="mt-1 font-serif-editorial text-3xl font-semibold text-[#2A2622] sm:text-4xl">
              {registry.couple_names} &mdash; Couple Dashboard
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#6E675E]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B89352]/15 px-3 py-1 font-semibold text-[#8A682C]">
                <KeyRound className="h-3.5 w-3.5" />
                Guest Invite Code:{' '}
                <strong className="font-mono tracking-wider text-[#2A2622]">
                  {registry.guest_code}
                </strong>
              </span>
              <span className="font-mono text-[#6E675E]">
                {getShareBaseUrl()}/r/{slug}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyGuestLink}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#4A614D] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#3B4F3E]"
            >
              {copiedGuestLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedGuestLink ? 'Copied Invite + Code!' : 'Share Invite & Code'}
            </button>

            <Link
              to={`/r/${slug}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D4CBB9] bg-white px-4 py-2 text-xs font-semibold text-[#2A2622] transition hover:bg-[#F5F0E6]"
            >
              <Eye className="h-3.5 w-3.5" />
              Guest View
            </Link>

            <button
              type="button"
              onClick={handleLock}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-[#7A7167] transition hover:bg-[#EFE9DF]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Lock
            </button>
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
            <p className="text-xs font-medium text-[#7A7167]">Gifts Listed</p>
            <p className="mt-1 font-serif-editorial text-3xl font-semibold text-[#2A2622]">
              {gifts.length}
            </p>
            <p className="text-xs text-[#6E675E]">{stats.totalItemsNeeded} total units needed</p>
          </div>

          <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
            <p className="text-xs font-medium text-[#7A7167]">Items Claimed</p>
            <p className="mt-1 font-serif-editorial text-3xl font-semibold text-[#4A614D]">
              {stats.totalClaimed}
            </p>
            <p className="text-xs text-[#6E675E]">
              {stats.totalItemsNeeded > 0
                ? `${Math.round((stats.totalClaimed / stats.totalItemsNeeded) * 100)}% fulfilled`
                : 'Add items to begin'}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
            <p className="text-xs font-medium text-[#7A7167]">Attending Guests</p>
            <p className="mt-1 font-serif-editorial text-3xl font-semibold text-[#2A2622]">
              {stats.attendingCount}
            </p>
            <p className="text-xs text-[#6E675E]">Confirmed via gift claims</p>
          </div>

          <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
            <p className="text-xs font-medium text-[#7A7167]">Wedding Wishes</p>
            <p className="mt-1 font-serif-editorial text-3xl font-semibold text-[#8A682C]">
              {stats.wishesCount}
            </p>
            <p className="text-xs text-[#6E675E]">Notes left by loved ones</p>
          </div>
        </div>

        {/* Navigation Tabs + Add Button */}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-b border-[#E6DFD3] pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('gifts')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition ${
                activeTab === 'gifts'
                  ? 'bg-[#4A614D] text-white'
                  : 'border border-[#E6DFD3] bg-white text-[#5F584F] hover:bg-[#F3EDE2]'
              }`}
            >
              <Gift className="h-4 w-4" />
              Gift Needs ({gifts.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('claims')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition ${
                activeTab === 'claims'
                  ? 'bg-[#4A614D] text-white'
                  : 'border border-[#E6DFD3] bg-white text-[#5F584F] hover:bg-[#F3EDE2]'
              }`}
            >
              <Users className="h-4 w-4" />
              Guest Claims &amp; Wishes ({claims.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition ${
                activeTab === 'settings'
                  ? 'bg-[#4A614D] text-white'
                  : 'border border-[#E6DFD3] bg-white text-[#5F584F] hover:bg-[#F3EDE2]'
              }`}
            >
              <Settings className="h-4 w-4" />
              Settings
            </button>
          </div>

          {activeTab === 'gifts' && (
            <button
              type="button"
              onClick={() => {
                setEditingGift(null);
                setGiftModalOpen(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#4A614D] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3B4F3E]"
            >
              <Plus className="h-4 w-4" />
              Add Gift Need
            </button>
          )}
        </div>

        {/* Tab 1: Gifts */}
        {activeTab === 'gifts' && (
          <div className="mt-6 space-y-3">
            {gifts.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#D8CFC0] bg-white p-12 text-center">
                <Gift className="mx-auto h-10 w-10 text-[#B89352]" />
                <h3 className="mt-3 font-serif-editorial text-2xl font-semibold text-[#2A2622]">
                  Your wishlist is ready for its first item
                </h3>
                <p className="mt-1 text-sm text-[#6E675E]">
                  Add household essentials, kitchen tools, or honeymoon experiences you truly need.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingGift(null);
                    setGiftModalOpen(true);
                  }}
                  className="mt-5 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#4A614D] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#3B4F3E]"
                >
                  <Plus className="h-4 w-4" />
                  Add First Gift Need
                </button>
              </div>
            ) : (
              gifts.map((gift) => {
                const priority = PRIORITY_META[gift.priority] || PRIORITY_META.normal;
                const priceLabel = formatPrice(gift.price, registry.currency);
                return (
                  <div
                    key={gift.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${priority.badgeClass}`}
                        >
                          {priority.label}
                        </span>
                        <span className="text-xs font-medium text-[#7A7167]">{gift.category}</span>
                        {priceLabel && (
                          <span className="text-xs font-semibold text-[#2A2622]">• {priceLabel}</span>
                        )}
                      </div>

                      <h3 className="mt-1.5 font-serif-editorial text-2xl font-semibold text-[#2A2622]">
                        {gift.title}
                      </h3>
                      {gift.description && (
                        <p className="mt-1 line-clamp-2 text-sm text-[#6E675E]">{gift.description}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      <div className="text-left sm:text-right">
                        <p className="text-xs font-semibold text-[#2A2622]">
                          {gift.claimed_quantity} / {gift.quantity} claimed
                        </p>
                        <p className="text-[11px] text-[#7A7167]">
                          {gift.remaining_quantity === 0
                            ? 'Complete'
                            : `${gift.remaining_quantity} remaining`}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingGift(gift);
                            setGiftModalOpen(true);
                          }}
                          aria-label={`Edit ${gift.title}`}
                          className="cursor-pointer rounded-full border border-[#E2D9CB] p-2 text-[#4F4840] transition hover:bg-[#F3EDE2]"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteGift(gift)}
                          aria-label={`Delete ${gift.title}`}
                          className="cursor-pointer rounded-full border border-[#E2D9CB] p-2 text-[#8F5B4A] transition hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Tab 2: Guest Claims & Wishes */}
        {activeTab === 'claims' && (
          <div className="mt-6 space-y-4">
            {claims.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#D8CFC0] bg-white p-12 text-center">
                <Heart className="mx-auto h-10 w-10 text-[#B89352]" />
                <h3 className="mt-3 font-serif-editorial text-2xl font-semibold text-[#2A2622]">
                  No claims yet
                </h3>
                <p className="mt-1 text-sm text-[#6E675E]">
                  Share your guest link and invite code{' '}
                  <strong className="font-mono text-[#2A2622]">{registry.guest_code}</strong> with
                  friends and family!
                </p>
              </div>
            ) : (
              claims.map((claim) => (
                <div
                  key={claim.id}
                  className="rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-semibold text-[#2A2622]">
                          {claim.guest_name}
                        </span>
                        <span className="rounded-full bg-[#4A614D]/10 px-2.5 py-0.5 text-xs font-medium text-[#4A614D]">
                          {claim.attending ? 'Attending Wedding' : 'Sending from Afar'}
                        </span>
                        <span className="font-mono text-xs text-[#8C8377]">
                          Ref: {claim.claim_code}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[#5F584F]">
                        Claimed{' '}
                        <strong className="text-[#2A2622]">
                          {claim.quantity} × {claim.gift_title}
                        </strong>
                        {claim.guest_contact && (
                          <span className="ml-2 text-xs text-[#7A7167]">
                            ({claim.guest_contact})
                          </span>
                        )}
                      </p>
                      {claim.wish_message && (
                        <p className="mt-3 rounded-xl bg-[#FAF7F2] px-4 py-3 text-sm italic text-[#3D3731]">
                          &ldquo;{claim.wish_message}&rdquo;
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleReleaseClaim(claim)}
                      className="shrink-0 cursor-pointer rounded-full border border-[#DFD5C5] px-3.5 py-1.5 text-xs font-medium text-[#6E675E] transition hover:bg-red-50 hover:text-red-700"
                    >
                      Release Claim
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 3: Settings */}
        {activeTab === 'settings' && settingsForm && (
          <form
            onSubmit={handleSaveSettings}
            className="mt-6 max-w-2xl space-y-4 rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-sm sm:p-8"
          >
            <h2 className="font-serif-editorial text-2xl font-semibold text-[#2A2622]">
              Wedding Registry Settings
            </h2>

            {settingsFeedback && (
              <div className="rounded-xl border border-[#4A614D]/30 bg-[#4A614D]/10 px-4 py-2.5 text-sm text-[#3B4F3E]">
                {settingsFeedback}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-[#3D3731]">Couple Names</label>
              <input
                type="text"
                required
                value={settingsForm.couple_names}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, couple_names: e.target.value })
                }
                className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-4 py-2.5 text-sm outline-none focus:border-[#4A614D]"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-[#3D3731]">Wedding Date</label>
                <input
                  type="date"
                  value={settingsForm.wedding_date}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, wedding_date: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-4 py-2.5 text-sm outline-none focus:border-[#4A614D]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#3D3731]">Currency</label>
                <select
                  value={settingsForm.currency}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, currency: e.target.value })
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-4 py-2.5 text-sm outline-none focus:border-[#4A614D]"
                >
                  {CURRENCY_OPTIONS.map((c) => (
                    <option key={c.symbol} value={c.symbol}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#3D3731]">Venue / City</label>
              <input
                type="text"
                value={settingsForm.venue}
                onChange={(e) => setSettingsForm({ ...settingsForm, venue: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-4 py-2.5 text-sm outline-none focus:border-[#4A614D]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#3D3731]">Welcome Message</label>
              <textarea
                rows={3}
                value={settingsForm.welcome_note}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, welcome_note: e.target.value })
                }
                className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-4 py-2.5 text-sm outline-none focus:border-[#4A614D]"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-[#3D3731]">
                  Guest Invite Code
                </label>
                <input
                  type="text"
                  required
                  minLength={4}
                  maxLength={16}
                  value={settingsForm.guest_code}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      guest_code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
                    })
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-4 py-2.5 font-mono text-sm uppercase tracking-wider outline-none focus:border-[#4A614D]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#3D3731]">
                  Change Couple Passcode{' '}
                  <span className="text-xs font-normal text-[#8C8377]">(optional)</span>
                </label>
                <input
                  type="password"
                  minLength={3}
                  placeholder="Keep current passcode"
                  value={newPasscode}
                  onChange={(e) => setNewPasscode(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] px-4 py-2.5 text-sm outline-none focus:border-[#4A614D]"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#4F4840]">
              <input
                type="checkbox"
                checked={settingsForm.show_claimer_names}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, show_claimer_names: e.target.checked })
                }
                className="h-4 w-4 rounded accent-[#4A614D]"
              />
              Show guest names &amp; wishes publicly on the registry wall
            </label>

            <div className="pt-2">
              <button
                type="submit"
                disabled={savingSettings}
                className="cursor-pointer rounded-full bg-[#4A614D] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3B4F3E]"
              >
                {savingSettings ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </form>
        )}
      </div>

      <GiftFormModal
        isOpen={giftModalOpen}
        initialGift={editingGift}
        currency={registry.currency}
        onClose={() => {
          setGiftModalOpen(false);
          setEditingGift(null);
        }}
        onSave={handleSaveGift}
      />
      <MobileBottomNav />
    </div>
  );
}
