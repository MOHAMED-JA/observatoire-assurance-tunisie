import { describe, expect, it } from "vitest";
import { isTimeSeries, trendSentence } from "@/lib/trend";

const strip = (s: string | null) => (s ?? "").replace(/[⁦-⁩]/g, "").replace(/ | /g, " ");

describe("phrase de tendance (DEMO-TEST)", () => {
  const years = ["2020", "2021", "2022", "2023", "2024"];

  it("ne s'applique qu'aux séries dans le temps", () => {
    expect(isTimeSeries({ kind: "hbar", categories: years, series: [] })).toBe(false);
    expect(isTimeSeries({ kind: "bar", categories: ["Vie", "Auto"], series: [] })).toBe(false);
    expect(isTimeSeries({ kind: "line", categories: ["T1 2024", "T2 2024"], series: [] })).toBe(true);
    expect(trendSentence({ kind: "bar", categories: ["Vie", "Auto"], series: [{ name: "x", data: [1, 2] }], locale: "fr" })).toBeNull();
  });

  it("une série : variation, croissance annuelle, extrêmes, dernière variation et années manquantes", () => {
    const s = strip(trendSentence({ kind: "line", categories: years, unit: "MDT", digits: 1, locale: "fr",
      series: [{ name: "Primes", data: [100, 130, null, 110, 121] }] }));
    expect(s).toContain("De 2020 à 2024, en hausse : de 100,0 MDT à 121,0 MDT (+21,0 %, soit +4,9 % par an en moyenne)");
    expect(s).toContain("Plus haut : 130,0 MDT (2021)");
    expect(s).toContain("Dernière variation (2023 → 2024) : +10,0 %");
    expect(s).toContain("Sans donnée : 2022");
  });

  it("en anglais : ponctuation et nombres anglais", () => {
    const s = strip(trendSentence({ kind: "line", categories: years, unit: "m TND", digits: 1, locale: "en",
      series: [{ name: "Premiums", data: [100, 130, null, 110, 121] }] }));
    expect(s).toContain("Trend: From 2020 to 2024, up: from 100.0 m TND to 121.0 m TND (+21.0%, or +4.9% a year on average)");
    expect(s).toContain("Highest: 130.0 m TND (2021); lowest: 100.0 m TND (2020)");
    expect(s).toContain("No data: 2022");
  });

  it("taux : variation en points, sans croissance annuelle", () => {
    const s = strip(trendSentence({ kind: "line", categories: years, unit: "%", digits: 1, locale: "fr",
      series: [{ name: "Sinistralité", data: [70, 72, 71, 69, 68] }] }));
    expect(s).toContain("en baisse : de 70,0 % à 68,0 % (-2,0 points)");
    expect(s).not.toContain("par an");
  });

  it("valeur de départ négative : écart absolu, jamais de pourcentage trompeur", () => {
    const s = strip(trendSentence({ kind: "bar", categories: years, unit: "MDT", digits: 1, locale: "fr",
      series: [{ name: "Résultat", data: [-5, 2, 3, 4, 6] }] }));
    expect(s).toContain("(+11,0 MDT)");
  });

  it("les estimations sont ignorées", () => {
    const s = strip(trendSentence({ kind: "line", categories: years, unit: "MDT", locale: "fr",
      series: [{ name: "Publié", data: [1, 2, 3, null, null] }, { name: "Estimation", data: [null, null, 3, 9, 12], estimate: true }] }));
    expect(s).toContain("de 1,0 MDT à 3,0 MDT");
    expect(s).not.toContain("12");
  });

  it("plusieurs séries : plus forte hausse, plus forte baisse, valeur la plus élevée", () => {
    const s = strip(trendSentence({ kind: "line", categories: years, unit: "MDT", locale: "fr",
      series: [{ name: "A", data: [10, 11, 12, 13, 20] }, { name: "B", data: [50, 48, 47, 45, 40] }] }));
    expect(s).toContain("De 2020 à 2024, plus forte hausse : A (+100,0 %) ; plus forte baisse : B (-20,0 %)");
    expect(s).toContain("En 2024, valeur la plus élevée : B (40,0 MDT)");
  });

  it("séries empilées : total et part de la composante principale", () => {
    const s = strip(trendSentence({ kind: "bar", categories: ["2023", "2024"], unit: "MDT", locale: "fr",
      series: [{ name: "Vie", data: [20, 30], stack: "s" }, { name: "Non-vie", data: [80, 90], stack: "s" }] }));
    expect(s).toContain("Le total passe de 100,0 MDT (2023) à 120,0 MDT (2024), +20,0 %");
    expect(s).toContain("En 2024, Non-vie représente 75,0 % du total");
  });

  it("arabe : même contenu, nombres isolés pour la lecture de droite à gauche", () => {
    const raw = trendSentence({ kind: "line", categories: years, unit: "%", locale: "ar", series: [{ name: "x", data: [1, 2, 3, 4, 5] }] })!;
    expect(raw).toMatch(/^الاتجاه: من 2020 إلى 2024، في ارتفاع/);
    expect(raw).toContain("⁦");
  });
});
