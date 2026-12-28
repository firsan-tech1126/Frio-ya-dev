import React, { useState } from 'react';
import { Snowflake } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#020e0c] via-[#1d1d20] to-[#0f0f10] text-center p-4 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Snowflake className="h-7 w-7 text-[#30e9d4]/80 mb-2" aria-hidden="true" />
        <span className="text-xs font-medium text-[#a0a0a7] line-clamp-2">
          {fallbackTitle ?? alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
};
