import { useId } from 'react';

interface SignatureLogoProps {
  size?: number;
  showWordmark?: boolean;
  wordmarkText?: string;
  className?: string;
}

export function SignatureLogo({
  size = 34,
  showWordmark = false,
  wordmarkText = 'The S Buildbook',
  className = '',
}: SignatureLogoProps) {
  const gradId = useId();

  return (
    <span className={`inline-flex items-center gap-3 shrink-0 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="The S Buildbook Signature"
        className="shrink-0"
      >
        <defs>
          <linearGradient id={gradId} x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F0D98A" />
            <stop offset="48%" stopColor="#D4AF37" />
            <stop offset="100%" stopColor="#9A791B" />
          </linearGradient>
        </defs>
        {/* Subtle calligraphic flowing signature S */}
        <path
          d="M46.5 14.5C42.8 9.2 31.6 7.8 23.4 12.2C15.5 16.4 14.6 23.8 21.8 28.1C28.4 32.0 39.2 32.8 43.2 38.8C47.1 44.6 41.8 52.8 31.5 54.6C21.6 56.3 13.8 52.0 11.5 46.2"
          stroke={`url(#${gradId})`}
          strokeWidth="3.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Delicate entry flourish & tail taper */}
        <path
          d="M46.5 14.5C49.2 12.6 52.2 12.8 52.8 14.8C53.4 16.7 50.6 18.8 47.6 18.6"
          stroke={`url(#${gradId})`}
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.88"
        />
        <path
          d="M11.5 46.2C9.5 42.6 12.2 39.4 16.4 40.6C23.5 42.6 34.8 44.8 49.5 41.2"
          stroke={`url(#${gradId})`}
          strokeWidth="1.35"
          strokeLinecap="round"
          opacity="0.58"
        />
      </svg>
      {showWordmark && (
        <span
          className="font-editorial text-[20px] font-semibold tracking-[0.02em] text-[#F5F3ED] whitespace-nowrap shrink-0 leading-none"
        >
          {wordmarkText}
        </span>
      )}
    </span>
  );
}
