import { useState } from 'react';
import { BedDouble, Gift, Heart, Home, Plane, Sparkles, Utensils } from 'lucide-react';

const CATEGORY_STYLES = {
  'Kitchen & Dining': {
    bg: 'from-[#EFE6D8] to-[#E5D8C5]',
    icon: Utensils,
    accent: 'text-[#8C6A3B]',
  },
  'Home & Living': {
    bg: 'from-[#E9EDE6] to-[#DCE3D7]',
    icon: Home,
    accent: 'text-[#4A614D]',
  },
  'Bedroom & Bath': {
    bg: 'from-[#F1EAE5] to-[#E5DBD3]',
    icon: BedDouble,
    accent: 'text-[#7A5B4B]',
  },
  Experiences: {
    bg: 'from-[#EAEBE3] to-[#DDE2D5]',
    icon: Plane,
    accent: 'text-[#4A614D]',
  },
  Essentials: {
    bg: 'from-[#EFEAE2] to-[#E3DDD2]',
    icon: Sparkles,
    accent: 'text-[#7A6848]',
  },
  'Cash & Honeymoon Fund': {
    bg: 'from-[#F4EBDC] to-[#E9D9BE]',
    icon: Heart,
    accent: 'text-[#9B7535]',
  },
};

export default function GiftArtwork({ imageUrl, category, title, className = 'h-52' }) {
  const [imgError, setImgError] = useState(false);
  const style = CATEGORY_STYLES[category] || {
    bg: 'from-[#EFE8DC] to-[#E4DACB]',
    icon: Gift,
    accent: 'text-[#7A6848]',
  };
  const Icon = style.icon;

  if (imageUrl && !imgError) {
    return (
      <div className={`relative overflow-hidden bg-[#EFEAE1] ${className}`}>
        <img
          src={imageUrl}
          alt={title}
          loading="lazy"
          decoding="async"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center bg-gradient-to-br ${style.bg} ${className}`}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/70 bg-white/60 shadow-sm">
        <Icon className={`h-6 w-6 ${style.accent}`} />
      </div>
      <span className="mt-2.5 text-xs font-medium tracking-wider text-[#6E675E] uppercase">
        {category || 'Wedding Need'}
      </span>
    </div>
  );
}
