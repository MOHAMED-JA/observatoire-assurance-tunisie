// Tests sans modèle : node --test test-resumes.mjs (données DEMO-TEST).
import assert from "node:assert/strict";
import { test } from "node:test";
import { citesLaw, isLegalRef, mmr, normalize, sentences, toneOf } from "./resumes-lib.mjs";

test("phrases : intitulés, tableaux, sommaires, lettres espacées et anglais écartés", () => {
  const txt = [
    "Les primes émises du secteur DEMO-TEST se sont élevées à 4 242,598 MD en 2025 contre 3 818,4 MD en 2024.",
    "CHIFFRES D'AFFAIRES PAR BRANCHE ET PAR ENTREPRISE AFFAIRES DIRECTES ET ACCEPTATIONS EXERCICE 2025.",
    "Les résultats techniques nets 27 II- LA RÉASSURANCE et les placements du secteur DEMO-TEST.",
    "F é d é r a t i o n T u n i s i e n n e des sociétés DEMO-TEST d'assurances et autres.",
    "The cumulated capital investment of the sector in 2012 reached a high level DEMO-TEST.",
    "12 345 678 901 234 567 890 123 456 789 012 345 678 901 234 567 890 123.",
  ].join(" ");
  assert.deepEqual(sentences(txt), [
    "Les primes émises du secteur DEMO-TEST se sont élevées à 4 242,598 MD en 2025 contre 3 818,4 MD en 2024.",
  ]);
  assert.equal(sentences("سجلت نتيجة فرع السيارات عجزا هاما بسبب ارتفاع التعويضات المدفوعة خلال السنة.").length, 1);
});

test("références juridiques reconnues", () => {
  assert.ok(isLegalRef("Arrêté du ministre des finances du 17 janvier 2006"));
  assert.ok(isLegalRef("قرار من وزير المالية"));
  assert.ok(!isLegalRef("Le chiffre d'affaires a progressé"));
  assert.ok(citesLaw("Les articles 48 et 50 ont été modifiés par la loi n° 2008-8 du 13 février 2008."));
  assert.ok(citesLaw("La représentation des sociétés : arrête du ministre du transport du 15 septembre 2009."));
  assert.ok(citesLaw("Règlement CGA n°04/18 du 17 Octobre 2018 fixant les spécifications."));
  assert.ok(citesLaw("بمقتضى القانون عدد 24 لسنة 1992"));
  assert.ok(!citesLaw("Les primes émises ont progressé de 11 % en 2025."));
});

test("MMR : le plus central d'abord, puis le moins redondant", () => {
  const centre = normalize([1, 0, 0]);
  const v = [normalize([1, 0.1, 0]), normalize([1, 0.12, 0]), normalize([0.6, 0, 0.8])];
  assert.deepEqual(mmr(v, centre, 2), [0, 2]);
});

test("tonalité : indice de −100 à +100 et comptes", () => {
  assert.equal(toneOf([]), null);
  assert.deepEqual(toneOf([[0.9, 0.05, 0.05], [0.1, 0.1, 0.8], [0.3, 0.4, 0.3]]),
    { indice: 5, phrases: 3, positives: 1, negatives: 1, neutres: 1 });
});
