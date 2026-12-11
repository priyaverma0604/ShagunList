import { useEffect, useState } from 'react';
import { Image, Sparkles, X } from 'lucide-react';
import { CATEGORY_PRESET_IMAGES, GIFT_CATEGORIES } from '../lib/format.js';

export default function GiftFormModal({ isOpen, initialGift, currency, onClose, onSave }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(GIFT_CATEGORIES[0]);
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [priority, setPriority] = useState('must_have');
  const [productUrl, setProductUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialGift) {
      setTitle(initialGift.title || '');
      setDescription(initialGift.description || '');
      setCategory(initialGift.category || GIFT_CATEGORIES[0]);
      setPrice(initialGift.price ?? '');
      setQuantity(initialGift.quantity || 1);
      setPriority(initialGift.priority || 'normal');
      setProductUrl(initialGift.product_url || '');
      setImageUrl(initialGift.image_url || '');
    } else {
      setTitle('');
      setDescription('');
      setCategory(GIFT_CATEGORIES[0]);
      setPrice('');
      setQuantity(1);
      setPriority('must_have');
      setProductUrl('');
      setImageUrl('');
    }
    setError('');
  }, [initialGift, isOpen]);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSave({
        title,
        description,
        category,
        price: price === '' ? null : Number(price),
        quantity: Number(quantity),
        priority,
        product_url: productUrl,
        image_url: imageUrl,
      });
      onClose();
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

        <div className="mb-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B89352]/15 px-3 py-1 text-xs font-semibold text-[#8A682C]">
            <Sparkles className="h-3.5 w-3.5" />
            {initialGift ? 'Edit Gift Need' : 'Add Gift Need'}
          </span>
          <h2 className="mt-3 font-serif-editorial text-3xl font-semibold text-[#2A2622]">
            {initialGift ? 'Update Registry Item' : 'What Do You Need?'}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-[#3D3731]">
              Gift Name <span className="text-[#B89352]">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Cast Iron Dutch Oven or Queen Linen Duvet"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-white px-4 py-2.5 text-sm text-[#2A2622] outline-none transition focus:border-[#4A614D] focus:ring-2 focus:ring-[#4A614D]/15"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#3D3731]">
              Why You Need It / Preferences
            </label>
            <textarea
              rows={3}
              placeholder="Share color, size, or why this will help you in your new home..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-white px-4 py-2.5 text-sm text-[#2A2622] outline-none transition focus:border-[#4A614D] focus:ring-2 focus:ring-[#4A614D]/15"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-[#3D3731]">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-white px-4 py-2.5 text-sm text-[#2A2622] outline-none transition focus:border-[#4A614D] focus:ring-2 focus:ring-[#4A614D]/15"
              >
                {GIFT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#3D3731]">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-white px-4 py-2.5 text-sm text-[#2A2622] outline-none transition focus:border-[#4A614D] focus:ring-2 focus:ring-[#4A614D]/15"
              >
                <option value="must_have">Most Needed</option>
                <option value="normal">Would Love</option>
                <option value="dream">Dream Gift</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-[#3D3731]">
                Approx. Price ({currency}) <span className="text-xs font-normal text-[#8C8377]">(optional)</span>
              </label>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="e.g. 120"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-white px-4 py-2.5 text-sm text-[#2A2622] outline-none transition focus:border-[#4A614D] focus:ring-2 focus:ring-[#4A614D]/15"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#3D3731]">Quantity Needed</label>
              <input
                type="number"
                min={Math.max(1, initialGift?.claimed_quantity || 1)}
                max={500}
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-white px-4 py-2.5 text-sm text-[#2A2622] outline-none transition focus:border-[#4A614D] focus:ring-2 focus:ring-[#4A614D]/15"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#3D3731]">
              Store / Product Link <span className="text-xs font-normal text-[#8C8377]">(optional)</span>
            </label>
            <input
              type="url"
              placeholder="https://..."
              value={productUrl}
              onChange={(e) => setProductUrl(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#DDD5C7] bg-white px-4 py-2.5 text-sm text-[#2A2622] outline-none transition focus:border-[#4A614D] focus:ring-2 focus:ring-[#4A614D]/15"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-[#3D3731]">
                Photo URL <span className="text-xs font-normal text-[#8C8377]">(optional)</span>
              </label>
              <button
                type="button"
                onClick={() => setImageUrl(CATEGORY_PRESET_IMAGES[category] || '')}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#4A614D] hover:underline"
              >
                <Image className="h-3.5 w-3.5" />
                Use {category} photo
              </button>
            </div>
            <input
              type="url"
              placeholder="https://... (leave blank for automatic category artwork)"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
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
              {submitting ? 'Saving...' : initialGift ? 'Save Changes' : 'Add to Registry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
