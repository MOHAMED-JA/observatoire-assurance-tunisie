"use client";

import { useEffect, useId, useRef, useState } from "react";
import { SEUIL_EXAMEN, type Reponses } from "@/lib/cours/examen";
import type { Serie } from "@/lib/cours/types";
import { typo } from "@/lib/cours/typo";
import { pdfImage } from "@/lib/pdf-image";

const L = 3508, H = 2480; // A4 paysage à 300 points par pouce
const TITRE = '"Bricolage Grotesque Variable", system-ui, sans-serif', TEXTE = '"Inter Variable", system-ui, sans-serif';
const NUIT = "#0b1a3c", BLEU = "#0033cc", ENCRE = "#0b1630", GRIS = "#4a5672", ROUGE = "#e70013";
const jourLong = () => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(new Date()).replace(/^1 /, "1er ");
const nomDe = (s: Serie) => s.titre.replace(/^.* : /, "").replace(/^./, (x) => x.toUpperCase());

/** Un trait par question, dans l'ordre de l'examen : plein si la réponse est juste. Chaque attestation a donc son propre dessin. */
function dessiner(c: CanvasRenderingContext2D, nom: string, series: Serie[], r: Reponses, date: string) {
  const toutes = series.flatMap((s) => s.questions), justes = toutes.filter((q) => r[q.n] === q.bonne).length;
  const ecrire = (s: string, x: number, y: number, police: string, couleur: string, align: CanvasTextAlign = "left") => { c.font = police; c.fillStyle = couleur; c.textAlign = align; c.fillText(typo(s), x, y); };
  c.direction = "ltr"; c.textBaseline = "alphabetic";
  c.fillStyle = "#ffffff"; c.fillRect(0, 0, L, H);
  c.fillStyle = NUIT; c.fillRect(0, 0, 1240, H);
  const cx = 620, cy = 860;
  toutes.forEach((q, i) => {
    const a = (i / toutes.length) * 2 * Math.PI - Math.PI / 2 + Math.PI / toutes.length, bon = r[q.n] === q.bonne;
    c.strokeStyle = bon ? "#ffffff" : "rgba(255,255,255,0.28)"; c.lineWidth = bon ? 22 : 8; c.lineCap = "round";
    c.beginPath(); c.moveTo(cx + Math.cos(a) * 345, cy + Math.sin(a) * 345); c.lineTo(cx + Math.cos(a) * 450, cy + Math.sin(a) * 450); c.stroke();
  });
  ecrire(String(justes), cx, cy + 60, `800 270px ${TITRE}`, "#ffffff", "center");
  ecrire(`sur ${toutes.length}`, cx, cy + 160, `500 78px ${TEXTE}`, "#ffffff", "center");
  series.forEach((s, i) => {
    const y = 1590 + i * 112;
    ecrire(nomDe(s), 170, y, `500 54px ${TEXTE}`, "#ffffff");
    ecrire(`${s.questions.filter((q) => r[q.n] === q.bonne).length} / ${s.questions.length}`, 1070, y, `700 54px ${TEXTE}`, "#ffffff", "right");
  });
  const x = 1420, large = L - x - 180;
  ecrire("Observatoire Assurance Tunisie", x, 330, `600 62px ${TEXTE}`, ENCRE);
  c.fillStyle = ROUGE; c.fillRect(x, 372, 150, 12);
  ecrire("Attestation de réussite", x, 640, `800 164px ${TITRE}`, NUIT);
  ecrire("Examen final du Grand Livre de l'Assurance", x, 760, `500 70px ${TEXTE}`, GRIS);
  let t = 190;
  do { c.font = `700 ${t}px ${TITRE}`; t -= 4; } while (c.measureText(nom).width > large && t > 60);
  c.fillStyle = BLEU; c.textAlign = "left"; c.fillText(nom, x, 1130, large);
  ecrire(`a répondu juste à ${justes} questions sur ${toutes.length}, le ${date}.`, x, 1270, `500 64px ${TEXTE}`, ENCRE);
  ecrire(`L'attestation demande au moins ${SEUIL_EXAMEN} bonnes réponses.`, x, 1370, `400 56px ${TEXTE}`, GRIS);
  c.fillStyle = "#c5cde0"; c.fillRect(x, 1890, large, 3);
  ["Examen passé en ligne, sans surveillance, livre à portée de main.", "Nom saisi par la personne elle-même. Ce document n'est pas un diplôme officiel.", "Livre écrit par Mohamed Aziz Jaouadi, en lecture libre à cette adresse :", "mohamed-ja.github.io/observatoire-assurance-tunisie"].forEach((l, i) => ecrire(l, x, 1985 + i * 76, `400 48px ${TEXTE}`, GRIS));
}

/** À la fin de l'examen, à partir du seuil : une attestation au nom du lecteur, faite sur son appareil. */
export function Attestation({ series, reponses }: { series: Serie[]; reponses: Reponses }) {
  const id = useId(), toile = useRef<HTMLCanvasElement>(null), [nom, setNom] = useState(""), [echec, setEchec] = useState(false);
  const toutes = series.flatMap((s) => s.questions), faites = toutes.filter((q) => reponses[q.n] !== undefined).length, justes = toutes.filter((q) => reponses[q.n] === q.bonne).length;
  const finie = faites === toutes.length, obtenue = finie && justes >= SEUIL_EXAMEN, propre = nom.trim().replace(/\s+/g, " ");
  useEffect(() => {
    if (!obtenue) return;
    let vivant = true;
    // les polices doivent être prêtes avant de dessiner
    Promise.all([`800 100px ${TITRE}`, `700 100px ${TITRE}`, `500 60px ${TEXTE}`].map((f) => document.fonts.load(f).catch(() => []))).then(() => {
      const c = toile.current?.getContext("2d");
      if (vivant && c) dessiner(c, propre || "Votre nom", series, reponses, jourLong());
    });
    return () => { vivant = false; };
  }, [obtenue, propre, series, reponses]);
  if (!finie) return <p>{typo(`À partir de ${SEUIL_EXAMEN} bonnes réponses sur ${toutes.length}, vous pourrez télécharger une attestation à votre nom.`)}</p>;
  if (!obtenue) return <p>{typo(`L'attestation demande ${SEUIL_EXAMEN} bonnes réponses sur ${toutes.length}. Relisez les sections ci-dessus, effacez vos réponses et recommencez.`)}</p>;
  const telecharger = () => toile.current?.toBlob(async (b) => {
    if (!b) { setEchec(true); return; }
    const url = URL.createObjectURL(new Blob([pdfImage(new Uint8Array(await b.arrayBuffer()), L, H, `Attestation de réussite, ${propre}`)], { type: "application/pdf" }));
    Object.assign(document.createElement("a"), { href: url, download: "attestation-grand-livre-assurance.pdf" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }, "image/jpeg", 0.9);
  return (
    <form className="c-attestation" data-testid="attestation" onSubmit={(e) => { e.preventDefault(); if (propre) telecharger(); }}>
      <h4>Votre attestation</h4>
      <canvas ref={toile} width={L} height={H} role="img" aria-label={typo(`Aperçu de l'attestation : ${propre || "votre nom"}, ${justes} sur ${toutes.length}`)} />
      <label htmlFor={id}>Votre nom, tel qu’il doit paraître</label>
      <div><input id={id} type="text" autoComplete="name" dir="auto" maxLength={60} value={nom} onChange={(e) => setNom(e.target.value)} /><button type="submit" disabled={!propre}>Télécharger en PDF</button></div>
      {echec && <p role="alert">Cet appareil n’a pas pu créer le fichier. Essayez sur un ordinateur.</p>}
      <p className="c-note">Votre nom n’est ni envoyé ni enregistré. Ce document n’est pas un diplôme officiel.</p>
    </form>
  );
}
