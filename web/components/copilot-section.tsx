import { CopilotLauncher } from "@/components/copilot";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import type { SiteLocale } from "@/lib/format";
import { getCopilotDict } from "@/lib/i18n-copilote";

/** Copilote vocal : le bouton pour parler et des exemples de phrases, sur la page de l'assistant. */
export function CopilotSection({ locale, title }: { locale: SiteLocale; title: string }) {
  const t = getCopilotDict(locale);
  return (
    <section className="mt-6" data-testid="copilot-section">
      <div className="flex flex-wrap items-center gap-4">
        <CopilotLauncher label={t.start} />
        <p className="text-sm text-ink-2">{t.where}</p>
      </div>
      <details className="mt-4">
        <summary className="cursor-pointer font-medium text-accent">{title}</summary>
        <div className="mt-3 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {t.groups.map((g) => (
            <Card key={g.t}>
              <CardHeader><CardTitle>{g.t}</CardTitle></CardHeader>
              <ul className="space-y-2">{g.e.map((e) => <li key={e}><CopilotLauncher label={e} text={e} /></li>)}</ul>
            </Card>
          ))}
        </div>
        <p className="mt-4 max-w-3xl text-sm text-ink-2">{t.limits}</p>
        <p className="mt-2 max-w-3xl text-sm text-ink-2">{t.privacy}</p>
      </details>
    </section>
  );
}
