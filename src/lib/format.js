export const GIFT_CATEGORIES = [
  'Kitchen & Dining',
  'Home & Living',
  'Bedroom & Bath',
  'Experiences',
  'Essentials',
  'Cash & Honeymoon Fund',
];

export const CURRENCY_OPTIONS = [
  { symbol: '$', label: 'USD ($)' },
  { symbol: '₹', label: 'INR (₹)' },
  { symbol: '€', label: 'EUR (€)' },
  { symbol: '£', label: 'GBP (£)' },
];

export const PRIORITY_META = {
  must_have: {
    label: 'Most Needed',
    badgeClass: 'bg-[#B89352]/15 text-[#8A682C] border-[#B89352]/30',
  },
  normal: {
    label: 'Would Love',
    badgeClass: 'bg-[#4A614D]/10 text-[#3B4F3E] border-[#4A614D]/20',
  },
  dream: {
    label: 'Dream Gift',
    badgeClass: 'bg-[#8F5B4A]/10 text-[#7A4838] border-[#8F5B4A]/20',
  },
};

export const CATEGORY_PRESET_IMAGES = {
  'Kitchen & Dining':
    'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=900&q=80',
  'Home & Living':
    'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80',
  'Bedroom & Bath':
    'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80',
  Experiences:
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80',
  Essentials:
    'https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&w=900&q=80',
  'Cash & Honeymoon Fund':
    'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=900&q=80',
};

export function formatPrice(price, currency = '$') {
  if (price === null || price === undefined || price === '') return null;
  const num = Number(price);
  if (!Number.isFinite(num)) return null;
  return `${currency}${num.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

export function formatWeddingDate(dateStr) {
  if (!dateStr) return '';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function getDaysUntilWedding(dateStr) {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays;
}
