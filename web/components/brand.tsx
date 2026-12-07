/** Drapeau tunisien dessiné (proportions 2:3) : disque blanc central, croissant et étoile rouges. */
export function TunisianFlag({ className, title }: { className?: string; title?: string }) {
  const star = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 === 0 ? 9 : 3.6;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    return `${(66 + r * Math.cos(a)).toFixed(2)},${(40 + r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
  return (
    <svg viewBox="0 0 120 80" className={className} role={title ? "img" : undefined} aria-label={title}
      aria-hidden={title ? undefined : true}>
      <rect width="120" height="80" rx="6" fill="var(--flag)" />
      <circle cx="60" cy="40" r="20" fill="#fff" />
      <circle cx="60" cy="40" r="15" fill="var(--flag)" />
      <circle cx="64" cy="40" r="12" fill="#fff" />
      <polygon points={star} fill="var(--flag)" />
    </svg>
  );
}

/** Marque de l'observatoire : monogramme OA et drapeau tunisien. */
export function BrandMark({ flagTitle }: { flagTitle?: string }) {
  return (
    <span className="relative inline-flex items-center">
      <span aria-hidden className="grid h-9 w-9 place-items-center rounded-[10px] bg-night font-display text-[13px] font-semibold tracking-tight text-white ring-1 ring-white/10">
        OA
      </span>
      <TunisianFlag className="absolute -bottom-1 -end-1.5 h-3.5 w-[21px] drop-shadow-sm" title={flagTitle} />
    </span>
  );
}
