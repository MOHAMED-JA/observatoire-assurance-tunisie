/**
 * Comptes 2025 d'ASTREE, société cotée : états financiers arrêtés au 31 décembre 2025, publiés par le CMF, en dinars.
 * Exemple réel des chapitres sur les comptes. Les signes suivent le document : charges négatives.
 */
export const URL_ASTREE = "https://www.cmf.tn/sites/default/files/pdfs/emetteurs/informations/consultations/astree_efd311225.pdf";
export const ASTREE = {
  actif: { incorporels: 6_256_422, corporels: 1_954_065, placements: 693_183_497, reassureurs: 52_466_208, creances: 66_393_188, autres: 60_822_044, dontBanque: 21_808_324, total: 881_075_424 },
  passif: { capital: 30_000_000, reserves: 95_745_873, autresPropres: 42_526_315, reporte: 1_089_353, propresAvant: 169_361_541, resultat: 34_769_144, propres: 204_130_685, risques: 16_817_855, techniques: 572_421_482, cessionnaires: 15_271_410, dettes: 66_061_668, regularisation: 6_372_325 },
  provisions: { ppna: 56_564_275, vie: 272_642_642, sinistresVie: 5_309_556, sinistresNonVie: 220_787_830, participationVie: 3_444_063, participationNonVie: 7_819_777, egalisation: 1_505_484, autres: 4_347_855 },
  /** Annexe 9 : valeur nette comptable et juste valeur. */
  portefeuille: { etatEtCreances: 365_129_088, obligations: 53_264_000, depots: 113_020_956, opcvm: 69_284_958, actions: 62_443_301, immobilier: 24_474_060, prets: 5_567_134, net: 693_183_497, brut: 715_302_109, juste: 720_762_126 },
  nonVie: {
    emises: 190_937_720, variationPpna: -2_125_344, acquises: 188_812_376, produitsAlloues: 24_200_935, autresProduits: 152_288,
    payes: -119_690_100, reglements: -105_487_826, gestionSinistres: -14_202_274, variationSap: -5_468_950, sinistres: -125_159_049, autresProvisions: -550_495, participation: -5_001_163,
    acquisition: -11_644_566, reportes: 179_881, administration: -18_969_673, exploitation: -30_434_358, autresCharges: -4_752_617, brut: 47_267_917,
    cedees: -55_141_892, cedeesAcquises: -53_945_881, sinistresCedes: 10_413_261, participationCedee: 1_046_656, commissions: 12_128_578, reassurance: -30_357_386, resultat: 16_910_531,
  },
  vie: { primes: 86_777_149, produits: 23_557_544, sinistres: -43_056_905, provisions: -37_425_356, participation: -1_023_888, exploitation: -8_696_823, autresCharges: -1_360_251, chargesPlacements: -1_376_318, brut: 17_395_152, reassurance: -623_753, resultat: 16_771_399 },
  resultat: { produits: 40_266_438, charges: -2_352_513, alloues: -24_200_935, autresProduits: 2_347_067, autresCharges: -2_061_595, avantImpot: 47_680_393, impot: -10_703_626, extraordinaires: -2_207_623, net: 34_769_144 },
  /** Annexe 10 : charge totale des sinistres de l'exercice de survenance, vue à chaque inventaire. */
  survenance: { annees: [2023, 2024, 2025], 2021: [87_782_983, 85_410_761, 83_614_413], 2022: [92_446_262, 94_725_938, 91_966_661], 2023: [118_327_033, 107_984_630, 112_751_090] },
  tresorerie: { exploitation: 18_609_295, investissement: -593_574, financement: -15_318_352, change: -33_765, debut: 19_144_719, fin: 21_808_324 },
  avant: { resultat: 28_985_751, placements: 632_057_823, propres: 184_361_541, emises: 253_411_101 },
  /** Annexe 13 : résultat technique non-vie par branche ; transport avec aviation, risques divers regroupés. */
  branches: { auto: 11_172_080, risquesDivers: 8_776_581, transport: 2_771_326, incendie: 1_624_808, sante: -7_434_264 },
  cedeesVie: 420_555, provisionsVieCedees: 1_987_548,
} as const;
/** Ratios 2025 de la page Benchmark de l'Observatoire, calculés sur l'annexe 13 (non-vie) et les états publiés. */
export const RATIOS25 = {
  sp: 0.6764, frais: 0.1856, combine: 0.862, spNet: 0.8608, cession: 0.2888,
  branches: [["Santé", 1.1142, 1.2083], ["Automobile", 0.8326, 1.0303], ["Incendie", 0.3402, 0.5503], ["Risques divers", 0.1825, 0.4347], ["Transport", 0.0597, 0.2439]] as const,
  roe: { annees: [2022, 2023, 2024, 2025], v: [0.1084, 0.1389, 0.1643, 0.179] },
  primesAcquises: 275_589_525, produitsPlacements: 63_823_982, chargesPlacements: 3_728_831,
} as const;
