import React, { useState } from 'react';
import { AudioLines } from 'lucide-react';

interface DeviceImageCardProps {
  src: string;
  alt: string;
  fallbackTitle: string;
  fallbackSubtitle?: string;
  className?: string;
  imgClassName?: string;
  width?: number;
  height?: number;
  priority?: boolean;
  eager?: boolean;
}

export const DeviceImageCard: React.FC<DeviceImageCardProps> = ({
  src,
  alt,
  fallbackTitle,
  fallbackSubtitle = 'Musica for iOS',
  className = '',
  imgClassName = 'w-full h-auto rounded-[20px] block object-cover',
  width,
  height,
  priority = false,
  eager = false,
}) => {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`aspect-[3/4] w-full rounded-[20px] bg-gradient-to-br from-[#2a081d] via-[#170411] to-[#0b0208] border border-white/10 flex flex-col items-center justify-center p-6 text-center ${className}`}
      >
        <div className="w-12 h-12 rounded-2xl bg-[#d2459a]/20 border border-[#d2459a]/40 flex items-center justify-center text-[#ffafd6] mb-3">
          <AudioLines className="w-6 h-6" aria-hidden="true" />
        </div>
        <p className="text-sm font-bold text-white tracking-tight">{fallbackTitle}</p>
        <p className="text-xs text-white/60 mt-1">{fallbackSubtitle}</p>
      </div>
    );
  }

  const shouldLoadEager = priority || eager;

  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={shouldLoadEager ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      fetchPriority={priority ? 'high' : undefined}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={imgClassName}
    />
  );
};
