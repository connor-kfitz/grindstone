export function BrandMark() {
  return (
    <svg aria-hidden viewBox="0 0 40 40" fill="none" strokeLinecap="round" className="size-10 shrink-0">
      <circle cx="16" cy="23" r="12" stroke="currentColor" strokeOpacity={0.35} strokeWidth={2.5}/>
      <path d="M16 11a12 12 0 0 1 12 12" stroke="var(--brand)" strokeWidth={2.5}/>
      <circle cx="16" cy="23" r="3" fill="currentColor" fillOpacity={0.6}/>
      <path d="M28 12.5 33 7.5M30.5 16.5l6-1.5M24.5 9.5l1.5-6" stroke="var(--brand)" strokeWidth={2}/>
    </svg>
  );
}
