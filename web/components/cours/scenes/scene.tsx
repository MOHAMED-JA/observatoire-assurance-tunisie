import { couverture, HAUTEUR, LARGEUR, SCENES } from "./scenes";

/** Dessin d'ouverture d'un chapitre, ou couverture. Décor : le récit qui suit dit tout ce qu'il montre. */
export const Scene = ({ id }: { id: string }) => {
  const dessin = id === "couverture" ? couverture : SCENES[id];
  if (!dessin) throw new Error(`Pas de dessin pour « ${id} »`);
  return <svg className="c-scene" viewBox={id === "couverture" ? "0 0 794 800" : `0 0 ${LARGEUR} ${HAUTEUR}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: dessin() }} />;
};
