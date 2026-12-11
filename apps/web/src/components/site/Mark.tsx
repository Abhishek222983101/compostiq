/** The CompostIQ mark: a leaf inside a square frame (the unit's lid seen from above). */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <rect x="0.75" y="0.75" width="22.5" height="22.5" rx="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6.5 16.8c0-5.2 3.6-8.8 10.2-9.3.4 6.4-2.9 10.3-8.4 10.3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M6.2 18.2c2.2-3 4.6-5 7.6-6.6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
