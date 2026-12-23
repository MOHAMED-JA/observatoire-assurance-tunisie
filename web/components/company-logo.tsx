import { cn } from "@/lib/utils";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Initiales d'un nom de société (« ASSURANCES MAGHREBIA VIE » → « MV »), pour le monogramme. */
export function monogram(cle: string): string {
  const words = cle.split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0]!.slice(0, 3);
  return words.slice(0, 2).map((w) => w[0]).join("");
}

/** Logo officiel sur plaque blanche (lisible en thème sombre) ou, à défaut, monogramme aux initiales. */
export function CompanyLogo({ nom, cle, logo, size = "md", className }: {
  nom: string; cle: string; logo: string | null | undefined; size?: "xs" | "sm" | "md" | "lg"; className?: string;
}) {
  const box = { xs: "h-6 w-9 rounded p-0.5", sm: "h-8 w-12 rounded-md p-1", md: "h-11 w-16 rounded-lg p-1.5", lg: "h-16 w-24 rounded-xl p-2" }[size];
  if (logo) {
    return (
      <span className={cn("inline-flex shrink-0 items-center justify-center bg-white ring-1 ring-black/5", box, className)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- export statique, images non optimisées */}
        <img src={`${BASE}/${logo}`} alt={nom} loading="lazy" decoding="async" width={96} height={48}
          className="max-h-full max-w-full object-contain" />
      </span>
    );
  }
  return (
    <span role="img" aria-label={nom} title={nom}
      className={cn("inline-grid shrink-0 place-items-center bg-surface-2 font-display font-semibold tracking-tight text-ink-2 ring-1 ring-line",
        box, size === "lg" ? "text-base" : size === "xs" ? "text-[9px]" : "text-[11px]", className)}>
      <span aria-hidden>{monogram(cle)}</span>
    </span>
  );
}
