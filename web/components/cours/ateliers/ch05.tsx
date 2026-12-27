"use client";

import { useId } from "react";
import { CHARGEMENTS, DUREE, PARC, PRIX, PRORATA, TARIF_5CV } from "@/content/cours/ch05";
import {
  CLASSES, CONTRATS_FRANCHISE, coefficient, coutMoyen, dossiersAvecFranchise, etages, frequence, jours, parcours, purAvecFranchise, quittance, rembourse,
  TARIF_RC, TAUX_TAXE, TAUX_VICTIMES, type AnneeConduite,
} from "@/lib/cours/prime";
import { dt, montant, nb, pct, typo } from "@/lib/cours/typo";
import { corpsEcran, useLargeur } from "../figure";
import { FigCompare, FigFranchise, FigParcours, FigProrata } from "../figures/ch05";
import { riche } from "../inline";
import { Atelier, Bascule, Choix, Compte, Curseur, useReglage, type AtelierProps } from "./outils";

const VOITURES = TARIF_RC.map((x, i) => ({ v: String(i), t: `${x.cv} : ${dt(x.dt)}` }));
const CV5 = String(TARIF_RC.findIndex((x) => x.dt === TARIF_5CV));
const tarif = (i: string) => TARIF_RC[Number(i)]!.dt;

// ------------------------------------------------------------------ 5.3 Construisez votre prix

const EXEMPLE = { f: frequence(PARC) * 100, c: coutMoyen(PARC), s: CHARGEMENTS.securite * 100, frais: CHARGEMENTS.frais * 100, b: CHARGEMENTS.benefice * 100 };

export function AtelierPrix(p: AtelierProps) {
  const [v, setV] = useReglage("oat-cours-5-prix", EXEMPLE);
  const [ref, w] = useLargeur();
  const regler = (k: keyof typeof EXEMPLE) => (x: number) => setV({ ...v, [k]: x });
  const e = etages((v.f / 100) * v.c, { securite: v.s / 100, frais: v.frais / 100, benefice: v.b / 100, taxe: TAUX_TAXE });
  const part = 1 - v.frais / 100 - v.b / 100, enPct = (x: number) => pct(x / 100);
  return (
    <Atelier {...p} id="prix" revenir={v === EXEMPLE ? undefined : () => setV(EXEMPLE)}>
      <div className="c-commandes">
        <Curseur label="Fréquence des sinistres" valeur={v.f} min={1} max={25} pas={1} lire={enPct} onChange={regler("f")} />
        <Curseur label="Coût moyen d'un sinistre" valeur={v.c} min={200} max={8000} pas={100} lire={dt} onChange={regler("c")} />
        <Curseur label="Marge de sécurité, sur la prime pure" valeur={v.s} min={0} max={20} pas={1} lire={enPct} onChange={regler("s")} />
        <Curseur label="Frais, sur la prime commerciale" valeur={v.frais} min={10} max={45} pas={1} lire={enPct} onChange={regler("frais")} />
        <Curseur label="Bénéfice, sur la prime commerciale" valeur={v.b} min={0} max={15} pas={1} lire={enPct} onChange={regler("b")} />
      </div>
      <div ref={ref} className="c-dessin"><FigCompare w={w} corps={corpsEcran(w)} vous={e} exemple={PRIX} /></div>
      <Compte titre="Calcul du prix" lignes={[
        { cle: "c-f-pure", nom: "Prime pure", calcul: `${enPct(v.f)} × ${nb(v.c)}`, montant: dt(e.pure) },
        { cle: "c-f-secu", nom: "Marge de sécurité", calcul: `${montant(e.pure)} × ${enPct(v.s)}`, montant: dt(e.securite) },
        { nom: "Prime de risque", calcul: `${montant(e.pure)} + ${montant(e.securite)}`, montant: dt(e.risque), fort: true },
        { nom: "Prime commerciale", calcul: `${montant(e.risque)} ÷ ${nb(part, 2)}`, montant: dt(e.commerciale), fort: true },
        { cle: "c-f-frais", nom: "dont frais", calcul: `${montant(e.commerciale)} × ${enPct(v.frais)}`, montant: dt(e.frais) },
        { cle: "c-f-gain", nom: "dont bénéfice", calcul: `${montant(e.commerciale)} × ${enPct(v.b)}`, montant: dt(e.benefice) },
        { cle: "c-f-taxe", nom: "Taxe", calcul: `${montant(e.commerciale)} × ${pct(TAUX_TAXE)}`, montant: dt(e.taxe) },
        { nom: "Prime totale", calcul: `${montant(e.commerciale)} + ${montant(e.taxe)}`, montant: dt(e.totale), fort: true },
      ]} />
      <p className="c-lecture" aria-live="polite">{riche(`Sur 100 DT payés par le client, **${nb((e.pure / e.totale) * 100, 1)} DT** sont prévus pour les sinistres.`)}</p>
    </Atelier>
  );
}

// ------------------------------------------------------------------ 5.5 Simulez votre bonus-malus

const SUIVANT: Record<AnneeConduite, AnneeConduite> = { aucun: "materiel", materiel: "corporel", corporel: "aucun" };
const NOM: Record<AnneeConduite, string> = { aucun: "aucun accident", materiel: "accident matériel", corporel: "accident avec blessés" };
const REGLAGE_BONUS = { voiture: CV5, depart: "nouveau", annees: Array.from({ length: DUREE }, (_, i): AnneeConduite => (i === 3 ? "materiel" : "aucun")) };
const DEPARTS = [{ v: "nouveau", t: "Nouvel assuré (classe 8)" }, ...CLASSES.map((c, i) => ({ v: String(i + 1), t: `Classe ${i + 1} (${pct(c)})` }))];
const rang = (n: number) => (n === 1 ? "première" : `${n}e`);

export function AtelierBonus(p: AtelierProps) {
  const [r, setR] = useReglage("oat-cours-5-bonus", REGLAGE_BONUS), { voiture, depart, annees } = r;
  const [ref, w] = useLargeur();
  const base = tarif(voiture), classe0 = depart === "nouveau" ? 8 : Number(depart), nouveau = depart === "nouveau";
  const sans = parcours(annees.map(() => "aucun"), classe0, nouveau), avec = parcours(annees, classe0, nouveau);
  const prime = (k: number) => coefficient(k) * base, total = (xs: number[]) => xs.reduce((s, k) => s + prime(k), 0);
  const ecart = total(avec) - total(sans), derniere = avec[DUREE - 1]!, accidents = annees.filter((a) => a !== "aucun").length;
  return (
    <Atelier {...p} id="bonus" revenir={r === REGLAGE_BONUS ? undefined : () => setR(REGLAGE_BONUS)}>
      <div className="c-commandes c-deux">
        <Choix label="Voiture et tarif annuel" valeur={voiture} options={VOITURES} onChange={(x) => setR({ ...r, voiture: x })} />
        <Choix label="Situation de départ" valeur={depart} options={DEPARTS} onChange={(x) => setR({ ...r, depart: x })} />
      </div>
      <fieldset className="c-annees">
        <legend>Années de conduite</legend>
        <div>
          {annees.map((a, i) => (
            <button key={i} type="button" data-etat={a} aria-label={typo(`Année ${i + 1} : ${NOM[a]}`)} onClick={() => setR({ ...r, annees: annees.map((x, k) => (k === i ? SUIVANT[x] : x)) })}>
              <span>{i + 1}</span>
              <svg viewBox="0 0 16 16" aria-hidden="true">{a === "materiel" ? <path d="M4 4 12 12M12 4 4 12" /> : a === "corporel" ? <path d="M8 2.5V13.5M2.5 8H13.5" /> : <path d="M6 8H10" />}</svg>
            </button>
          ))}
        </div>
        <ul className="c-cles">
          {(["aucun", "materiel", "corporel"] as const).map((k) => <li key={k} data-etat={k}><svg viewBox="0 0 16 16" aria-hidden="true">{k === "materiel" ? <path d="M4 4 12 12M12 4 4 12" /> : k === "corporel" ? <path d="M8 2.5V13.5M2.5 8H13.5" /> : <path d="M6 8H10" />}</svg>{NOM[k]}</li>)}
        </ul>
      </fieldset>
      <ul className="c-legende"><li><i className="c-f-prix" aria-hidden="true" />Sans accident</li>{accidents > 0 && <li><i className="c-f-cout" aria-hidden="true" />Avec vos accidents</li>}</ul>
      <div ref={ref} className="c-dessin">
        <FigParcours w={w} corps={corpsEcran(w)} base={base} sans={sans} avec={avec} accidents={annees} titreAvec="Avec vos accidents" somme={`${dt(ecart)} de plus au total`} />
      </div>
      <p className="c-lecture" aria-live="polite">
        {accidents === 0
          ? riche(`Sans accident, vous payez **${dt(prime(sans[0]!))}** la première année et **${dt(prime(derniere))}** la ${rang(DUREE)}.`)
          : riche(`${accidents > 1 ? `Vos ${accidents} accidents ajoutent` : "Votre accident ajoute"} **${dt(ecart)}** en ${DUREE} ans. La ${rang(DUREE)} année, vous êtes en classe ${derniere} et payez **${dt(prime(derniere))}** hors taxes.`)}
      </p>
    </Atelier>
  );
}

// ------------------------------------------------------------------ 5.6 Établissez une quittance

const CLASSES_CHOIX = CLASSES.map((c, i) => ({ v: String(i + 1), t: `${i + 1}${i === 7 ? " (nouvel assuré)" : i === 3 ? " (tarif plein)" : ""} : ${pct(c)}` }));

const REGLAGE_QUITTANCE = { voiture: CV5, classe: "8", annee: "2026" };

export function AtelierQuittance(p: AtelierProps) {
  const [r, setR] = useReglage("oat-cours-5-quittance", REGLAGE_QUITTANCE), { voiture, classe, annee } = r;
  const q = quittance(tarif(voiture), coefficient(Number(classe)), Number(annee)), m = (x: number) => nb(x, 3);
  return (
    <Atelier {...p} id="quittance" revenir={r === REGLAGE_QUITTANCE ? undefined : () => setR(REGLAGE_QUITTANCE)}>
      <div className="c-commandes c-deux">
        <Choix label="Voiture et tarif annuel" valeur={voiture} options={VOITURES} onChange={(x) => setR({ ...r, voiture: x })} />
        <Choix label="Classe de bonus-malus" valeur={classe} options={CLASSES_CHOIX} onChange={(x) => setR({ ...r, classe: x })} />
        <Bascule label="Année du contrat" valeur={annee} options={[{ v: "2026", t: "2026" }, { v: "2027", t: "2027" }]} onChange={(x) => setR({ ...r, annee: x })} />
      </div>
      <div className="c-quittance">
        <p><b>Quittance</b> <span>exemple, montants en dinars</span></p>
        <Compte titre="Quittance de responsabilité civile" lignes={[
          { nom: "Tarif officiel", calcul: TARIF_RC[Number(voiture)]!.cv, montant: m(q.base) },
          { nom: "Prime hors taxes", calcul: `× ${pct(q.coef)}`, montant: m(q.prime), fort: true },
          { nom: "Taxe unique", calcul: pct(TAUX_TAXE), montant: m(q.taxe) },
          { nom: "Fonds de garantie des victimes", calcul: pct(TAUX_VICTIMES), montant: m(q.victimes) },
          { nom: "Prévention et sécurité routières", calcul: "par attestation", montant: m(q.attestation) },
          ...(q.assures ? [{ nom: "Fonds de garantie des assurés", calcul: "depuis 2027", montant: m(q.assures) }] : []),
          { nom: "Total à payer", montant: m(q.total), fort: true },
        ]} />
      </div>
      <p className="c-lecture" aria-live="polite">{riche(`La compagnie garde **${dt(q.prime)}** et reverse **${dt(q.total - q.prime)}** à l'État et aux fonds publics.`)}</p>
    </Atelier>
  );
}

// ------------------------------------------------------------------ 5.7 Choisissez une franchise

export function AtelierFranchise(p: AtelierProps) {
  const [f, setF] = useReglage("oat-cours-5-franchise", 200);
  const [ref, w] = useLargeur();
  const gain = purAvecFranchise(0) - purAvecFranchise(f), dossiers = dossiersAvecFranchise(f), tous = dossiersAvecFranchise(0);
  return (
    <Atelier {...p} id="franchise" revenir={f === 200 ? undefined : () => setF(200)}>
      <div className="c-commandes c-une"><Curseur label="Franchise par sinistre" valeur={f} min={0} max={1500} pas={50} lire={dt} onChange={setF} /></div>
      <div ref={ref} className="c-dessin"><FigFranchise w={w} corps={corpsEcran(w)} points={[]} curseur={f} /></div>
      <div className="c-balance" aria-live="polite">
        <p><b>L’assuré gagne</b><span>{dt(gain)}</span>de prime pure en moins chaque année</p>
        <p><b>L’assuré risque</b><span>{dt(f)}</span>à sa charge à chaque sinistre</p>
        <p><b>L’assureur règle</b><span>{typo(`${nb(dossiers)} sur ${nb(tous)}`)}</span>{typo(`sinistres, pour ${nb(CONTRATS_FRANCHISE)} contrats`)}</p>
      </div>
    </Atelier>
  );
}

// ------------------------------------------------------------------ 5.8 Calculez un prorata

const ajouter = (date: string, n: number, unite: "jour" | "an"): string => {
  const d = new Date(`${date}T00:00:00Z`);
  if (unite === "an") d.setUTCFullYear(d.getUTCFullYear() + n); else d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const longue = (date: string) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`)).replace(/^1 /, "1er ");
const valide = (date: string) => /^\d{4}-\d\d-\d\d$/.test(date) && Number(date.slice(0, 4)) >= 1900 && !Number.isNaN(Date.parse(date));
const REGLAGE_PRORATA = { prime: String(PRORATA.prime), debut: PRORATA.debut, dernier: ajouter(PRORATA.fin, -1, "jour") };

export function AtelierProrata(p: AtelierProps) {
  const [r, setR] = useReglage("oat-cours-5-prorata", REGLAGE_PRORATA), { prime, debut, dernier } = r;
  const [ref, w] = useLargeur();
  const ids = { prime: useId(), debut: useId(), dernier: useId(), avis: useId() };
  const montantPrime = Number(prime.replace(/[\s\u00a0\u202f]/g, "").replace(",", "."));
  const fin = valide(debut) ? ajouter(ajouter(debut, 1, "an"), -1, "jour") : "";
  const avis = !(montantPrime > 0) ? "Entrez une prime plus grande que zéro."
    : !valide(debut) || !valide(dernier) ? "Entrez les deux dates."
    : dernier < debut || dernier > fin ? `Le dernier jour couvert doit tomber entre le ${longue(debut)} et le ${longue(fin)}.` : null;
  const total = avis ? 365 : jours(debut, ajouter(fin, 1, "jour")), courus = avis ? 0 : jours(debut, dernier) + 1, rendu = avis ? 0 : rembourse(montantPrime, courus, total);
  return (
    <Atelier {...p} id="prorata" revenir={r === REGLAGE_PRORATA ? undefined : () => setR(REGLAGE_PRORATA)}>
      <div className="c-commandes c-trois">
        <div className="c-choix"><label htmlFor={ids.prime}>Prime annuelle, en dinars</label><input id={ids.prime} inputMode="decimal" value={prime} onChange={(e) => setR({ ...r, prime: e.target.value })} aria-describedby={avis ? ids.avis : undefined} /></div>
        <div className="c-choix"><label htmlFor={ids.debut}>Début du contrat</label><input id={ids.debut} type="date" value={debut} onChange={(e) => setR({ ...r, debut: e.target.value })} /></div>
        <div className="c-choix"><label htmlFor={ids.dernier}>Dernier jour couvert</label><input id={ids.dernier} type="date" value={dernier} onChange={(e) => setR({ ...r, dernier: e.target.value })} aria-describedby={avis ? ids.avis : undefined} /></div>
      </div>
      {avis ? <p className="c-avis-saisie" id={ids.avis} role="alert">{riche(avis)}</p> : (
        <>
          <div ref={ref} className="c-dessin"><FigProrata w={w} corps={corpsEcran(w)} debut={debut} courus={courus} total={total} prime={montantPrime} evenement={longue(dernier)} /></div>
          <p className="c-lecture" aria-live="polite">{riche(`Il reste ${nb(total - courus)} ${total - courus > 1 ? "jours" : "jour"} sur ${nb(total)} : ${montant(montantPrime)} × ${nb(total - courus)} ÷ ${nb(total)} = **${dt(rendu)}** à rendre.`)}</p>
        </>
      )}
    </Atelier>
  );
}
