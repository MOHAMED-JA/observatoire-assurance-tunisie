// Citation de l'observatoire : formats texte, BibTeX et RIS. La « version » est la date de la dernière collecte
// réussie (les données changent à chaque collecte) ; l'adresse est celle de la page citée.
export const LICENCE = { id: "CC-BY-4.0", name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/" } as const;
export const AUTHOR = { family: "Jaouadi", given: "Mohamed Aziz" } as const;
// DOI « concept » Zenodo : désigne toutes les versions archivées (une version par release GitHub « donnees-… »).
export const DOI = { id: "10.5281/zenodo.25507194", url: "https://doi.org/10.5281/zenodo.25507194" } as const;

export interface CiteInput { title: string; url: string; version: string /* AAAA-MM-JJ */ }

const year = (v: string) => v.slice(0, 4);

export function citeText(c: CiteInput, versionLabel: string, licenceLabel: string): string {
  return `${AUTHOR.family}, ${AUTHOR.given} (${year(c.version)}). ${c.title}. ${versionLabel} ${c.version}. ${c.url} — DOI ${DOI.id} — ${licenceLabel} ${LICENCE.name}.`;
}

export function citeBibtex(c: CiteInput): string {
  return [
    `@misc{observatoire_assurance_tunisie_${year(c.version)},`,
    `  author       = {${AUTHOR.family}, ${AUTHOR.given}},`,
    `  title        = {${c.title}},`,
    `  year         = {${year(c.version)}},`,
    `  version      = {${c.version}},`,
    `  howpublished = {\\url{${c.url}}},`,
    `  doi          = {${DOI.id}},`,
    `  note         = {Licence ${LICENCE.name}},`,
    "}",
  ].join("\n");
}

export function citeRis(c: CiteInput): string {
  return [
    "TY  - DATA", `AU  - ${AUTHOR.family}, ${AUTHOR.given}`, `TI  - ${c.title}`, `PY  - ${year(c.version)}`,
    `ET  - ${c.version}`, `UR  - ${c.url}`, `DO  - ${DOI.id}`, `N1  - Licence ${LICENCE.name} (${LICENCE.url})`, "ER  - ",
  ].join("\n");
}
