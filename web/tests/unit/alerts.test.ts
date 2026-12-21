import { describe, expect, it } from "vitest";
import { feedUrl, opml } from "@/lib/alerts";

describe("alertes (DEMO-TEST)", () => {
  it("adresse du flux général et d'une société", () => {
    expect(feedUrl("https://x.test", "fr", null)).toBe("https://x.test/flux/fr.xml");
    expect(feedUrl("https://x.test", "ar", 7)).toBe("https://x.test/flux/ar-7.xml");
  });
  it("OPML : un abonnement par société, caractères échappés", () => {
    const o = opml("Mes sociétés", [{ title: "DEMO-TEST A & B", url: "https://x.test/flux/fr-1.xml" }, { title: "C", url: "https://x.test/flux/fr-2.xml" }],
      new Date(Date.UTC(2026, 0, 1)));
    expect(o).toContain('<opml version="2.0">');
    expect(o.match(/type="rss"/g)).toHaveLength(2);
    expect(o).toContain("DEMO-TEST A &amp; B");
    expect(o).toContain('xmlUrl="https://x.test/flux/fr-2.xml"');
    expect(o).toContain("Thu, 01 Jan 2026");
  });
});
