/** Exécuté dans la page avant l'impression ; les pages sont simulées par des colonnes de même taille : même moteur de coupure qu'à l'impression.
 *  1. Une figure, un tableau ou un encadré qui ne tient pas en bas de page laisse passer les paragraphes suivants de sa section,
 *     comme dans un livre composé : la page se remplit et la figure ouvre la suivante.
 *  2. Une note de marge qui glisserait à la page suivante remonte à côté de son paragraphe.
 *  Renvoie, page par page, les blocs, leur hauteur et le blanc laissé en bas (mm). */
export function flotter({ largeur, hauteur, seuil, i = 0 }) {
  const corps = document.querySelectorAll(".c-papier")[i], MM = 96 / 25.4, ecart = 60 * MM;
  const H = hauteur * MM, L = largeur * MM;
  const cadre = document.createElement("div");
  cadre.style.cssText = `width:${L}px;height:${H}px;column-width:${L}px;column-gap:${ecart}px;column-fill:auto`;
  const ouverture = corps.querySelector(".c-ouverture");
  cadre.append(...[...corps.children].filter((e) => e !== ouverture));
  corps.append(cadre);
  const place = (e) => {
    const o = cadre.getBoundingClientRect(), r = [...e.getClientRects()].filter((x) => x.height > 0);
    const page = (x) => Math.floor((x.left - o.left + 1) / (L + ecart));
    return { p0: page(r[0]), p1: page(r.at(-1)), haut: r[0].top - o.top, bas: r.at(-1).bottom - o.top, h: r.reduce((s, x) => s + x.height, 0) };
  };
  const flottant = (e) => e.matches?.(".c-b-figure, .c-b-tableau, .c-b-erreur, .c-b-loi");
  const texte = (e) => e.matches?.(".c-b-p, .c-b-liste");
  const enMarge = (e) => e.matches?.(".c-marge");
  const voisin = (e, sens) => { let n = e[sens]; while (n && enMarge(n)) n = n[sens]; return n; };
  const avis = [];
  for (const section of cadre.querySelectorAll(".c-section")) {
    for (const b of [...section.children].filter(flottant)) {
      for (let k = 0; k < 6; k++) {
        const avant = voisin(b, "previousElementSibling");
        if (!avant) break;
        const pb = place(b), pa = place(avant);
        if (pb.p0 === pa.p1 || H - pa.bas < seuil * MM) break;
        const n = voisin(b, "nextElementSibling");
        if (!n || !texte(n)) break;
        const lot = [n];
        while (/:\s*$/.test(lot.at(-1).textContent) && voisin(lot.at(-1), "nextElementSibling")) lot.push(voisin(lot.at(-1), "nextElementSibling"));
        if (!lot.every(texte)) break;
        b.before(...lot);
        avis.push(`remonté avant « ${b.querySelector("figcaption, h4")?.textContent.slice(0, 40)} » : ${lot[0].textContent.trim().slice(0, 50)}…`);
      }
    }
  }
  // notes de marge : rester sur la page du paragraphe
  const marges = [...cadre.querySelectorAll(".c-marge")];
  for (const [i, m] of marges.entries()) {
    const hote = m.parentElement.matches(".c-bloc") ? m.parentElement : voisin(m, "previousElementSibling") ?? m.parentElement;
    const ph = place(hote), pm = place(m);
    if (pm.p0 === ph.p0 && pm.p1 === pm.p0) continue;
    const dessus = marges.slice(0, i).reverse().map(place).find((q) => q.p1 === ph.p0);
    const libre = H - Math.max(ph.haut, dessus ? dessus.bas + 8 : 0), manque = pm.h + 4 - (H - ph.haut);
    if (manque > 0 && H - (dessus ? dessus.bas + 8 : 0) >= pm.h + 4) m.style.marginTop = `${-manque}px`;
    avis.push(`note de marge « ${m.textContent.slice(0, 30)} » : ${place(m).p0 === ph.p0 ? "remontée" : `reste page ${place(m).p0 + 2} (place ${Math.round(libre / MM)} mm)`}`);
  }
  const pages = [];
  for (const e of cadre.querySelectorAll(".c-section > h2, .c-bloc, .c-essentiel, .c-exercices > h2, .c-exercice, .c-corriges > h2, .c-corriges li, .c-sources li, .c-sources p")) {
    if (!e.getClientRects().length) continue;
    const q = place(e), nom = e.matches(".c-bloc") ? e.className.replace(/.*c-b-/, "") : e.tagName.toLowerCase();
    for (let i = q.p0; i <= q.p1; i++) {
      const p = (pages[i] ??= { bas: 0, blocs: [] });
      p.bas = Math.max(p.bas, i < q.p1 ? H : q.bas);
      p.blocs.push(`${nom}${q.p0 === q.p1 ? "" : "~"} ${Math.round(q.h / MM)}`);
    }
  }
  corps.append(...cadre.children);
  cadre.remove();
  return { avis, pages: pages.map((p) => ({ blanc: Math.round((H - p.bas) / MM), blocs: p.blocs.join(" · ") })) };
}
