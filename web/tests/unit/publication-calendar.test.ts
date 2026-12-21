import { describe, expect, it } from "vitest";
import { annualTrend, filings, ics, median, period, punctuality, upcoming } from "@/lib/publication-calendar";
import type { Company, Publications } from "@/lib/types";
import { load } from "./load";

const TODAY = "2026-12-21";
const companies = load<Company[]>("companies.json");
const pub = load<Publications>("publications.json");
// Publications connues au jour fixé : les documents parus depuis ne changent pas les valeurs attendues.
const known = <T extends { date_publication: string | null }>(docs: T[]) => docs.filter((x) => (x.date_publication ?? "") <= TODAY);
const f = filings({ ...pub, etats_financiers: known(pub.etats_financiers), indicateurs_trimestriels: known(pub.indicateurs_trimestriels) });
const listed = companies.filter((c) => c.cotee).map((c) => c.id);

describe("calendrier des publications", () => {
  it("échéances de la loi 94-117", () => {
    expect([1, 2, 3, 4].map((q) => period("trimestre", 2026, q).deadline)).toEqual(["2026-04-20", "2026-07-20", "2026-10-20", "2027-01-20"]);
    expect(period("semestre", 2026).deadline).toBe("2026-08-31");
    expect(period("annuel", 2026).deadline).toBe("2027-04-30");
  });

  it("prochaines échéances et dates constatées un an plus tôt", () => {
    const u = upcoming(f, TODAY);
    expect(u.map((x) => x.period.deadline)).toEqual(["2027-01-20", "2027-04-20", "2027-04-30", "2027-07-20", "2027-08-31", "2027-10-20"]);
    expect(u[0]).toMatchObject({ daysLeft: 30, online: 0, previous: { first: "2026-01-20", last: "2026-01-21", n: 7 } });
    expect(upcoming(f, "2027-01-20")[0]!.daysLeft).toBe(0);
    expect(upcoming(f, "2027-01-21")[0]!.period.deadline).toBe("2027-04-20");
  });

  it("ponctualité : délais relevés au CMF, société sans document non disponible", () => {
    const q = punctuality(f, "trimestre", TODAY, listed);
    expect(q.periods.map((p) => `${p.annee}T${p.trimestre}`)).toEqual(["2024T4", "2025T1", "2025T2", "2025T3", "2025T4", "2026T1", "2026T2", "2026T3"]);
    expect(q.rows).toHaveLength(7);
    // STAR : 22/01, 18/04, 21/07, 22/10/2025, 21/01, 21/04, 21/07, 21/10/2026
    expect(q.rows.find((r) => r.company_id === 5)).toMatchObject({ n: 8, median: 21, min: 18, max: 22, onTime: 1, last: { date: "2026-10-21", days: 21 } });
    const a = punctuality(f, "annuel", TODAY, companies.map((c) => c.id));
    expect([a.periods[0]!.annee, a.periods.at(-1)!.annee, a.legalDays]).toEqual([2021, 2025, 120]);
    expect(a.rows.find((r) => r.company_id === 12)!.last!.days).toBe(282);
    expect(a.rows.find((r) => r.company_id === 14)).toMatchObject({ n: 0, median: null, last: null });
    expect(a.rows.at(-1)!.median).toBeNull();
  });

  it("écarte les dates en bloc du 31 décembre et garde la première version", () => {
    const doc = (annee: number, date_publication: string) => ({ company_id: 1, annee, date_publication, nature: "annuel", periode: "31/12", url: date_publication });
    const g = filings({ indicateurs_trimestriels: [], etats_financiers: [doc(2013, "2014-12-31"), doc(2020, "2021-06-01"), doc(2020, "2021-05-01")] } as unknown as Publications);
    expect([...g.keys()]).toEqual(["annuel-2020-0"]);
    expect(g.get("annuel-2020-0")!.get(1)!.date).toBe("2021-05-01");
    expect(annualTrend(f, TODAY).map((x) => x.annee)[0]).toBe(2015);
    expect([median([]), median([3, 1]), median([5, 1, 2])]).toEqual([null, 2, 2]);
  });

  it("agenda iCalendar : journée entière, texte protégé, lignes de 75 octets au plus", () => {
    const s = ics("Échéances", "2026-12-21T13:27:56Z", [{ uid: "a", date: "2027-01-31", summary: "x, y; z", description: "القوائم المالية ".repeat(12) }]);
    expect(s).toContain("DTSTART;VALUE=DATE:20270131\r\nDTEND;VALUE=DATE:20270201\r\nSUMMARY:x\\, y\\; z");
    expect(s).toContain("DTSTAMP:20261221T132756Z");
    expect(Math.max(...s.split("\r\n").map((l) => new TextEncoder().encode(l).length))).toBeLessThanOrEqual(75);
  });
});
