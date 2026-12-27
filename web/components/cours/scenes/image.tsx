const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Dessin d'un chapitre sur le site : image produite par scripts/cours/construire.mjs. `tout` : visible d'emblée, donc chargée aussitôt. */
// eslint-disable-next-line @next/next/no-img-element -- export statique : pas d'optimiseur d'images
export const ImageScene = ({ id, tout = false }: { id: string; tout?: boolean }) => <img src={`${BASE}/cours/${id}.webp`} width={1600} height={660} alt="" loading={tout ? "eager" : "lazy"} decoding="async" />;
