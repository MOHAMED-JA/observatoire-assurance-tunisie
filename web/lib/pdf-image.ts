/** Un PDF d'une page A4 paysage à partir d'une image JPEG. L'image est dessinée par le navigateur : les noms arabes sont donc bien liés. */
export function pdfImage(jpeg: Uint8Array, largeur: number, hauteur: number, titre: string): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder(), parties: Uint8Array[] = [], places: number[] = [];
  let ou = 0;
  const ecrire = (x: string | Uint8Array) => { const o = typeof x === "string" ? enc.encode(x) : x; parties.push(o); ou += o.length; };
  const objet = (n: number, x: string, flux?: Uint8Array) => { places[n] = ou; ecrire(`${n} 0 obj\n${x}\n`); if (flux) { ecrire("stream\n"); ecrire(flux); ecrire("\nendstream\n"); } ecrire("endobj\n"); };
  const hexa = `<FEFF${[...titre].flatMap((c) => c.split("")).map((c) => c.charCodeAt(0).toString(16).padStart(4, "0")).join("").toUpperCase()}>`;
  const dessin = enc.encode("q 842 0 0 595 0 0 cm /I Do Q");
  ecrire("%PDF-1.4\n");
  objet(1, "<< /Type /Catalog /Pages 2 0 R /Lang (fr) /ViewerPreferences << /DisplayDocTitle true >> >>");
  objet(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  objet(3, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /I 4 0 R >> >> /Contents 5 0 R >>");
  objet(4, `<< /Type /XObject /Subtype /Image /Width ${largeur} /Height ${hauteur} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg);
  objet(5, `<< /Length ${dessin.length} >>`, dessin);
  objet(6, `<< /Title ${hexa} >>`);
  const table = ou;
  ecrire(`xref\n0 7\n0000000000 65535 f \n${places.slice(1).map((p) => `${String(p).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${table}\n%%EOF\n`);
  const sortie = new Uint8Array(ou);
  let p = 0;
  for (const x of parties) { sortie.set(x, p); p += x.length; }
  return sortie;
}
