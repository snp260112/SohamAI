import React from 'react';

export const SOHAMAI_LOGO_SRC = '/assets/aistudio/image_bcd17f28.png';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
}

const SIZE_MAP: Record<NonNullable<BrandLogoProps['size']>, { img: string; text: string; radius: string }> = {
  sm: { img: 'w-7 h-7', text: 'text-base', radius: 'rounded-lg' },
  md: { img: 'w-8 h-8', text: 'text-lg', radius: 'rounded-lg' },
  lg: { img: 'w-11 h-11', text: 'text-xl', radius: 'rounded-xl' },
  xl: { img: 'w-20 h-20', text: 'text-3xl', radius: 'rounded-2xl' },
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = '',
  size = 'md',
  showWordmark = true,
}) => {
  const s = SIZE_MAP[size];

  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <img
        src={SOHAMAI_LOGO_SRC}
        alt="SohamAI logo"
        className={`${s.img} ${s.radius} object-cover shrink-0 border border-sky-400/25 shadow-[0_0_16px_rgba(34,211,238,0.18)] bg-[#040a1c]`}
      />
      {showWordmark && (
        <span className={`font-display font-bold tracking-tight text-[var(--text-primary)] ${s.text}`}>
          SohamAI
        </span>
      )}
    </span>
  );
};
