import { useState } from 'react';
import { SignatureLogo } from './SignatureLogo';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function SafeImage({ src, alt, className = '', fallbackTitle }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#151515] border hairline-gold p-8 text-center ${className}`}
      >
        <SignatureLogo size={42} />
        {fallbackTitle && (
          <p className="mt-4 text-sm text-[#A5A5A5] font-editorial tracking-wide">{fallbackTitle}</p>
        )}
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
    />
  );
}
