export const LINKEDIN = "https://www.linkedin.com/in/mohamed-aziz-jaouadi-%D9%85%D8%AD%D9%85%D8%AF-%D8%B9%D8%B2%D9%8A%D8%B2-%D8%A7%D9%84%D8%AC%D9%88%D8%A7%D8%AF%D9%8A-%C2%AEpsm-i-%C2%AEpspo-l-%C2%AEistqb-851009115/";

/** Signature de l'auteur : cadre à bordure lumineuse, lien vers son profil LinkedIn. */
export function AuthorCredit({ label, linkLabel }: { label: string; linkLabel: string }) {
  return (
    <a href={LINKEDIN} target="_blank" rel="noopener author" data-testid="author-credit" title={linkLabel}
      className="author-frame group relative inline-flex items-center gap-4 rounded-2xl p-[1px]">
      <span className="relative flex items-center gap-4 rounded-[15px] bg-night-2/90 px-4 py-3 backdrop-blur">
        <span aria-hidden className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-[#3c7bff] to-[#0a1a3f] font-display text-sm font-semibold text-white ring-1 ring-white/15">
          MJ
        </span>
        <span className="flex flex-col">
          <span className="text-[11px] text-night-ink-2">{label}</span>
          <span className="font-display text-[15px] font-medium tracking-tight text-white">Mohamed Aziz Jaouadi<span className="sr-only"> (LinkedIn)</span></span>
        </span>
        <span aria-hidden className="ms-2 grid h-8 w-8 place-items-center rounded-lg bg-white/10 text-white transition-colors group-hover:bg-[#0a66c2]">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
            <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm6.5 0h3.83v1.5h.06c.53-1 1.84-2.06 3.79-2.06 4.05 0 4.8 2.66 4.8 6.13v5.43h-4v-4.82c0-1.15-.02-2.63-1.6-2.63-1.6 0-1.85 1.25-1.85 2.55v4.9h-4v-11Z" />
          </svg>
        </span>
      </span>
    </a>
  );
}
