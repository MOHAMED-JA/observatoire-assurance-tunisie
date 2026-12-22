import type { SiteLocale } from "@/lib/format";
import { hasEnglish } from "@/lib/nav";
import { cn } from "@/lib/utils";

/** Étiquette « FR » : prévient, sur les pages en anglais, qu'un lien mène à une page en français. */
export function FrTag({ locale, path, className }: { locale: SiteLocale; path: string; className?: string }) {
  if (locale !== "en" || hasEnglish(path)) return null;
  return (
    <span title="Page in French" className={cn("ms-1.5 inline-block shrink-0 rounded border border-current px-1 align-middle text-[10px] font-semibold leading-[14px]", className)}>
      FR<span className="sr-only"> (in French)</span>
    </span>
  );
}
