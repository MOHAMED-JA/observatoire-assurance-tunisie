// Version anglaise : pages principales seulement (accueil, marché, compagnies, analyse), rendues par les mêmes composants
// que le français et l'arabe. Les autres rubriques et les textes de loi restent dans leurs langues d'origine.
import type { ReactNode } from "react";
import { SiteShell, siteMetadata, siteViewport } from "@/components/site-shell";

export const viewport = siteViewport;
export const metadata = siteMetadata("en");

export default function EnglishLayout({ children }: { children: ReactNode }) {
  return <SiteShell locale="en">{children}</SiteShell>;
}
