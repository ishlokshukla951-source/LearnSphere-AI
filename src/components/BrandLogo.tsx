export function BrandLogo({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="ls-grad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6257E8" />
          <stop offset="55%" stopColor="#9278FF" />
          <stop offset="100%" stopColor="#22BED1" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="10" fill="url(#ls-grad)" />
      <circle cx="18" cy="18" r="10.5" stroke="white" strokeOpacity="0.92" strokeWidth="1.75" />
      <path
        d="M11.5 21.5C13.8 19.6 15.8 19.6 18 21.5C20.2 19.6 22.2 19.6 24.5 21.5"
        stroke="white"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line x1="18" y1="12.5" x2="18" y2="21.2" stroke="white" strokeOpacity="0.7" strokeWidth="1.35" />
      <line x1="18" y1="12.5" x2="12.8" y2="15.5" stroke="white" strokeOpacity="0.65" strokeWidth="1.2" />
      <line x1="18" y1="12.5" x2="23.2" y2="15.5" stroke="white" strokeOpacity="0.65" strokeWidth="1.2" />
      <circle cx="18" cy="12" r="2" fill="white" />
      <circle cx="12.8" cy="15.5" r="1.4" fill="white" fillOpacity="0.9" />
      <circle cx="23.2" cy="15.5" r="1.4" fill="white" fillOpacity="0.9" />
    </svg>
  );
}
