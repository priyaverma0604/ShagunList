import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Lock, Sparkles, X } from 'lucide-react';
import { api, saveGuestCode, savePasscode } from '../lib/api.js';
import { CURRENCY_OPTIONS } from '../lib/format.js';

export default function CreateRegistryModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const [coupleNames, setCoupleNames] = useState('');
  const [weddingDate, setWeddingDate] = useState('');
  const [venue, setVenue] = useState('');
  const [currency, setCurrency] = useState('₹');
  const [welcomeNote, setWelcomeNote] = useState(
    'We are so grateful to celebrate our wedding with you. Here is a list of things we truly need as we build our home together.'
  );
  const [guestCode, setGuestCode] = useState('');
  const [passcode, setPasscode] = useState('');
  const [showClaimerNames, setShowClaimerNames] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { registry } = await api.createRegistry({
        couple_names: coupleNames,
        wedding_date: weddingDate,
        venue,
        currency,
        welcome_note: welcomeNote,
        guest_code: guestCode.trim() || undefined,
        passcode,
        show_claimer_names: showClaimerNames,
      });
      savePasscode(registry.slug, passcode.trim());
      if (registry.guest_code) {
        saveGuestCode(registry.slug, registry.guest_code);
      }
      onClose();
      navigate(`/r/${registry.slug}/manage`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A2622]/45 p-4 backdrop-blur-sm">
      <div className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#E6DFD3] bg-[#FAF7F2] p-6 shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-5 top-5 rounded-full p-2 text-[#7A7167] transition hover:bg-[#EFE9DF] hover:text-[#2A2622]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B89352]/15 px-3 py-1 text-xs font-semibold tracking-wide text-[#8A682C]">
            <Sparkles className="h-3.5 w-3.5" />
            New Wedding List
          </span>
          <h2 className="mt-3 font-serif-editorial text-3xl font-semibold text-[#2A2622]">
            Start Your Gift Wishlist
          </h2>
          <p className="mt-1 text-sm text-[#6E675E]">
            Set up your private couple dashboard and get a unique invite code to share with your
            wedding guests.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-[#3D3731]">
              Couple Names <span className="text-[#B89352]">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Anubhav & Swati"
              value={coupleNames}
              onChange={(e) => setCoupleNames(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-white px-4 py-2.5 text-sm text-[#2A2622] outline-none transition focus:border-[#4A614D] focus:ring-2 focus:ring-[#4A614D]/15"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-[#3D3731]">Wedding Date</label>
              <input
                type="date"
                value={weddingDate}
                onChange={(e) => setWeddingDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-white px-4 py-2.5 text-sm text-[#2A2622] outline-none transition focus:border-[#4A614D] focus:ring-2 focus:ring-[#4A614D]/15"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#3D3731]">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-white px-4 py-2.5 text-sm text-[#2A2622] outline-none transition focus:border-[#4A614D] focus:ring-2 focus:ring-[#4A614D]/15"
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
            <label className="block text-sm font-medium text-[#3D3731]">Venue or City</label>
            <input
              type="text"
              placeholder="e.g. The Courtyard Pavilion, Jaipur"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-white px-4 py-2.5 text-sm text-[#2A2622] outline-none transition focus:border-[#4A614D] focus:ring-2 focus:ring-[#4A614D]/15"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#3D3731]">Welcome Message for Guests</label>
            <textarea
              rows={2}
              value={welcomeNote}
              onChange={(e) => setWelcomeNote(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-white px-4 py-2.5 text-sm text-[#2A2622] outline-none transition focus:border-[#4A614D] focus:ring-2 focus:ring-[#4A614D]/15"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[#E6DFD3] bg-[#F3EDE2] p-4 sm:grid-cols-2">
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-[#2A2622]">
                <KeyRound className="h-4 w-4 text-[#B89352]" />
                Guest Invite Code
              </label>
              <p className="mt-0.5 text-[11px] text-[#6E675E]">
                Share with guests to unlock your list (auto-created if blank).
              </p>
              <input
                type="text"
                placeholder="e.g. ANUB26"
                value={guestCode}
                onChange={(e) => setGuestCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                maxLength={16}
                className="mt-2 w-full rounded-xl border border-[#DDD5C7] bg-white px-3.5 py-2 font-mono text-sm uppercase tracking-wider text-[#2A2622] outline-none focus:border-[#4A614D]"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-[#2A2622]">
                <Lock className="h-4 w-4 text-[#4A614D]" />
                Couple Passcode <span className="text-[#B89352]">*</span>
              </label>
              <p className="mt-0.5 text-[11px] text-[#6E675E]">
                Private PIN so only you can edit items &amp; see contacts.
              </p>
              <input
                type="password"
                required
                minLength={3}
                placeholder="Min 3 characters"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="mt-2 w-full rounded-xl border border-[#DDD5C7] bg-white px-3.5 py-2 text-sm text-[#2A2622] outline-none focus:border-[#4A614D]"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#4F4840]">
            <input
              type="checkbox"
              checked={showClaimerNames}
              onChange={(e) => setShowClaimerNames(e.target.checked)}
              className="h-4 w-4 rounded border-[#CFC6B8] accent-[#4A614D]"
            />
            Show guest names &amp; wedding wishes publicly on your registry wall
          </label>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-5 py-2.5 text-sm font-medium text-[#6E675E] transition hover:bg-[#EFE9DF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="cursor-pointer rounded-full bg-[#4A614D] px-6 py-2.5 text-sm font-semibold text-[#FAF7F2] shadow-sm transition hover:bg-[#3B4F3E] disabled:opacity-60"
            >
              {submitting ? 'Creating...' : 'Create List & Add Gifts'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
