type BotanicalProps = { className?: string };

export function SidebarLeaves({ className }: BotanicalProps) {
  return (
    <svg
      viewBox="0 0 220 220"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMidYMax meet"
      className={className}
    >
      <g fill="currentColor">
        <path d="M18 212C16 152 50 104 116 90c-4 62-44 106-98 122Z" opacity="0.9" />
        <path d="M58 216C64 170 98 134 158 126c-14 50-50 84-100 90Z" opacity="0.6" />
        <path d="M2 196C0 148 26 110 74 102c2 44-28 78-72 94Z" opacity="0.75" />
      </g>
      <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.55">
        <path d="M18 212C44 170 78 132 116 90" />
        <path d="M58 216C84 178 122 148 158 126" />
        <path d="M6 200C18 162 42 128 74 102" />
      </g>
    </svg>
  );
}

export function HeaderLeaves({ className }: BotanicalProps) {
  return (
    <svg
      viewBox="0 0 420 260"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMaxYMin meet"
      className={className}
    >
      <g fill="currentColor">
        <path d="M420 26C322 18 246 58 208 140c88-8 162-48 212-114Z" opacity="0.85" />
        <path d="M420 120C348 108 288 132 252 192c72-4 130-30 168-72Z" opacity="0.6" />
        <path d="M420 -6C334 -4 268 24 234 82c76 2 138-18 186-54Z" opacity="0.5" />
        <path d="M420 196C374 190 334 204 312 236c44-2 78-16 108-40Z" opacity="0.4" />
      </g>
      <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.45">
        <path d="M420 26C326 44 252 86 208 140" />
        <path d="M420 120C354 132 298 158 252 192" />
        <path d="M420 -6C342 2 278 32 234 82" />
      </g>
    </svg>
  );
}
