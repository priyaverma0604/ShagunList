import { useState } from 'react';
import { Check, CheckCircle2, Copy, Gift, Heart, X } from 'lucide-react';
import { api } from '../lib/api.js';
import { formatPrice } from '../lib/format.js';

export default function ClaimGiftModal({ gift, slug, currency, coupleNames, onClose, onClaimed }) {
  const [guestName, setGuestName] = useState('');
  const [guestContact, setGuestContact] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [attending, setAttending] = useState(true);
  const [wishMessage, setWishMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedClaim, setConfirmedClaim] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);

  if (!gift) return null;

  const priceLabel = formatPrice(gift.price, currency);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.claimGift(slug, gift.id, {
        guest_name: guestName,
        guest_contact: guestContact,
        quantity,
        wish_message: wishMessage,
        attending,
      });
      setConfirmedClaim(res.claim);
      onClaimed(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleCopyCode() {
    if (!confirmedClaim?.claim_code) return;
    navigator.clipboard?.writeText(confirmedClaim.claim_code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A2622]/45 p-4 backdrop-blur-sm">
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#E6DFD3] bg-[#FAF7F2] p-6 shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-5 top-5 rounded-full p-2 text-[#7A7167] transition hover:bg-[#EFE9DF] hover:text-[#2A2622]"
        >
          <X className="h-5 w-5" />
        </button>

        {confirmedClaim ? (
          <div className="py-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#4A614D]/15 text-[#4A614D]">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="mt-4 font-serif-editorial text-3xl font-semibold text-[#2A2622]">
              Thank You, {confirmedClaim.guest_name}!
            </h2>
            <p className="mt-2 text-sm text-[#6E675E]">
              You have reserved{' '}
              <span className="font-semibold text-[#2A2622]">
                {confirmedClaim.quantity} × {gift.title}
              </span>{' '}
              for {coupleNames}. Other guests will now see it is claimed.
            </p>

            <div className="mt-6 rounded-2xl border border-[#E6DFD3] bg-[#F3EDE2] p-4">
              <p className="text-xs font-medium tracking-wider uppercase text-[#6E675E]">
                Your Claim Reference Code
              </p>
              <div className="mt-2 flex items-center justify-center gap-3">
                <span className="font-mono text-2xl font-bold tracking-widest text-[#2A2622]">
                  {confirmedClaim.claim_code}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#D8CFC0] bg-white px-3 py-1.5 text-xs font-medium text-[#3D3731] transition hover:bg-[#FAF7F2]"
                >
                  {copiedCode ? <Check className="h-3.5 w-3.5 text-[#4A614D]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedCode ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="mt-2 text-xs text-[#7A7167]">
                Save this code in case your plans change and you ever need to release this gift.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-6 w-full cursor-pointer rounded-full bg-[#4A614D] px-6 py-3 text-sm font-semibold text-[#FAF7F2] transition hover:bg-[#3B4F3E]"
            >
              Back to Registry
            </button>
          </div>
        ) : (
          <>
            <div className="mb-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4A614D]/10 px-3 py-1 text-xs font-semibold text-[#3B4F3E]">
                <Gift className="h-3.5 w-3.5" />
                Reserve Gift
              </span>
              <h2 className="mt-3 font-serif-editorial text-2xl font-semibold text-[#2A2622] sm:text-3xl">
                {gift.title}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[#6E675E]">
                {priceLabel && <span className="font-medium text-[#2A2622]">{priceLabel} each</span>}
                <span>•</span>
                <span>{gift.remaining_quantity} of {gift.quantity} still needed</span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-[#3D3731]">
                  Your Name <span className="text-[#B89352]">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Uncle Raj & Aunt Priya"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-white px-4 py-2.5 text-sm text-[#2A2622] outline-none transition focus:border-[#4A614D] focus:ring-2 focus:ring-[#4A614D]/15"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-[#3D3731]">
                    Email or Phone <span className="text-xs font-normal text-[#8C8377]">(optional, private)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="For thank-you notes"
                    value={guestContact}
                    onChange={(e) => setGuestContact(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-white px-4 py-2.5 text-sm text-[#2A2622] outline-none transition focus:border-[#4A614D] focus:ring-2 focus:ring-[#4A614D]/15"
                  />
                </div>

                {gift.remaining_quantity > 1 && (
                  <div>
                    <label className="block text-sm font-medium text-[#3D3731]">How many?</label>
                    <select
                      value={quantity}
                      onChange={(e) => setQuantity(Number(e.target.value))}
                      className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-white px-4 py-2.5 text-sm text-[#2A2622] outline-none transition focus:border-[#4A614D] focus:ring-2 focus:ring-[#4A614D]/15"
                    >
                      {Array.from({ length: gift.remaining_quantity }, (_, idx) => idx + 1).map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? 'item' : 'items'}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-[#3D3731]">Wedding Attendance</label>
                <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAttending(true)}
                    className={`cursor-pointer rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                      attending
                        ? 'border-[#4A614D] bg-[#4A614D]/10 text-[#3B4F3E]'
                        : 'border-[#DDD5C7] bg-white text-[#6E675E] hover:bg-[#F7F3EC]'
                    }`}
                  >
                    Attending Wedding
                  </button>
                  <button
                    type="button"
                    onClick={() => setAttending(false)}
                    className={`cursor-pointer rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                      !attending
                        ? 'border-[#4A614D] bg-[#4A614D]/10 text-[#3B4F3E]'
                        : 'border-[#DDD5C7] bg-white text-[#6E675E] hover:bg-[#F7F3EC]'
                    }`}
                  >
                    Sending from Afar
                  </button>
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-[#3D3731]">
                  <Heart className="h-3.5 w-3.5 text-[#B89352]" />
                  Wedding Wish / Message for {coupleNames}
                </label>
                <textarea
                  rows={3}
                  placeholder="Write a warm blessing or note..."
                  value={wishMessage}
                  onChange={(e) => setWishMessage(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-white px-4 py-2.5 text-sm text-[#2A2622] outline-none transition focus:border-[#4A614D] focus:ring-2 focus:ring-[#4A614D]/15"
                />
              </div>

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
                  {submitting ? 'Reserving...' : 'Confirm & Claim Gift'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
