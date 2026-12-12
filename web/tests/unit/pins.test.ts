import { describe, expect, it } from "vitest";
import { addPin, mergePins, movePin, pinKey, PINS_MAX, removePin, sanitize, viewPath, type Pin } from "@/lib/pins";

const at = "2026-12-12T10:00:00.000Z";
const c = (id: number): Pin => ({ kind: "company", id, at });
const v = (path: string): Pin => ({ kind: "view", path, title: path, at });

describe("épingles", () => {
  it("adresse d'une vue sans préfixe de publication ni langue", () => {
    expect(viewPath("/observatoire-assurance-tunisie/fr/analyse/", "?societe=4", "/observatoire-assurance-tunisie")).toBe("analyse/?societe=4");
    expect(viewPath("/ar/marche/", "")).toBe("marche/");
    expect(viewPath("/fr/", "")).toBe("");
  });

  it("ajoute en tête, sans doublon, jusqu'à la limite", () => {
    let pins = addPin([], c(1));
    pins = addPin(pins, v("marche/"));
    expect(pins.map(pinKey)).toEqual(["v:marche/", "c:1"]);
    expect(addPin(pins, c(1))).toBe(pins);
    const full = Array.from({ length: PINS_MAX }, (_, i) => c(i + 1));
    expect(addPin(full, c(999))).toHaveLength(PINS_MAX);
  });

  it("retire et déplace", () => {
    const pins = [c(1), c(2), c(3)];
    expect(removePin(pins, "c:2").map(pinKey)).toEqual(["c:1", "c:3"]);
    expect(movePin(pins, "c:3", -1).map(pinKey)).toEqual(["c:1", "c:3", "c:2"]);
    expect(movePin(pins, "c:1", -1)).toBe(pins);
    expect(movePin(pins, "c:3", 1)).toBe(pins);
    // les vues et les sociétés sont rangées chacune de leur côté
    const mixed = [c(1), v("marche/"), c(2)];
    expect(movePin(mixed, "c:2", -1).map(pinKey)).toEqual(["c:2", "v:marche/", "c:1"]);
    expect(movePin(mixed, "v:marche/", 1)).toBe(mixed);
  });

  it("ignore les données abîmées et les adresses externes", () => {
    const raw = [c(1), c(1), { kind: "company", id: -3 }, { kind: "view", path: "https://exemple.com/x" },
      { kind: "view", path: "//exemple.com" }, { kind: "view", path: "javascript:alert(1)" }, "x", null, v("/taux/")];
    expect(sanitize(raw).map(pinKey)).toEqual(["c:1", "v:taux/"]);
    expect(sanitize({ nope: true })).toEqual([]);
  });

  it("fusionne un fichier importé sans perdre l'ordre actuel", () => {
    const merged = mergePins([c(2), v("marche/")], { pins: [c(5), c(2), v("analyse/")] });
    expect(merged.map(pinKey)).toEqual(["c:2", "v:marche/", "c:5", "v:analyse/"]);
    expect(mergePins([c(1)], [c(3)]).map(pinKey)).toEqual(["c:1", "c:3"]);
  });
});
