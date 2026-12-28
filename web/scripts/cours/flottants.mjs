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
  // blanc de bas de page : réparti entre les blocs de la page, 7 mm au plus à chaque endroit ; la page suivante ne bouge pas
  const blocs = [...cadre.querySelectorAll(".c-section, .c-section > .c-bloc")].filter((e) => e.getClientRects().length);
  const fin = Math.max(...blocs.map((e) => place(e).p1)), encadre = (e) => !!e && e.matches(".c-section, .c-b-calcul, .c-b-loi, .c-b-erreur, .c-b-definition, .c-b-formule, .c-b-figure, .c-b-tableau, .c-b-h3");
  for (let k = 0; k < fin; k++) {
    const ici = blocs.filter((e) => e.matches(".c-bloc") && place(e).p1 === k), blanc = H - Math.max(0, ...ici.map((e) => place(e).bas), ...marges.map(place).filter((q) => q.p1 === k).map((q) => q.bas));
    if (blanc < 12 * MM || !ici.length) continue;
    const endroits = blocs.filter((e) => { const q = place(e); return q.p0 === k && q.haut > 12 * MM && (encadre(e) || encadre(voisin(e, "previousElementSibling"))) && !voisin(e, "previousElementSibling")?.matches(".c-b-h3, h2"); });
    const plus = Math.min(7 * MM, (blanc - 5 * MM) / endroits.length);
    for (const e of endroits) e.style.marginTop = `${parseFloat(getComputedStyle(e).marginTop) + plus}px`;
  }
  // une note remontée dont le paragraphe ouvre finalement une page dépasserait sur la page précédente : elle redescend
  for (const m of marges) if (place(m).haut < 0) m.style.marginTop = "";
  // notes de marge encore coupées, ou séparées de leur paragraphe
  const mal = marges.filter((m) => { const q = place(m), hote = m.parentElement.matches(".c-bloc") ? m.parentElement : voisin(m, "previousElementSibling") ?? m.parentElement, h = place(hote); return q.p0 !== q.p1 || q.p0 < h.p0 || q.p0 > h.p1 || q.bas > H + 1; }).map((m) => m.textContent.slice(0, 40));
  const pages = [];
  for (const e of cadre.querySelectorAll(".c-section > h2, .c-bloc, .c-essentiel, .c-episode, .c-exercices > h2, .c-exercice, .c-corriges > h2, .c-corriges li, .c-sources li, .c-sources p")) {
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
  return { avis, mal, pages: pages.map((p) => ({ blanc: Math.round((H - p.bas) / MM), blocs: p.blocs.join(" · ") })) };
}
