"use client";

import { X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { memoire } from "@/lib/cours/memoire";
import type { SiteLocale } from "@/lib/format";
import { getMotsDict, type MotsDict } from "@/lib/i18n-mots";
import { chercheur, type Mot } from "@/lib/mots";
import { PATHS, localeHref } from "@/lib/nav";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** Endroits où un mot ne s'explique pas : liens, boutons, titres, dessins, et les glossaires eux-mêmes. */
const SAUF = "a,button,input,select,textarea,label,summary,svg,canvas,nav,code,pre,h1,h2,h3,h4,script,style,.sr-only,.cursor-pointer,.recharts-wrapper,[role=dialog],[role=tab],[role=button],[aria-hidden=true],[data-sans-mots]";
const BLOC = "section,article,table,details,[role=tabpanel]";
const actif = memoire<boolean>("mots", true, (x) => x !== false);

interface Vu { mot: Mot; plage: Range }
interface Carte { mot: Mot; x: number; y: number; dessus: boolean }

const dans = (r: Range, x: number, y: number) => [...r.getClientRects()].some((b) => x >= b.left - 2 && x <= b.right + 2 && y >= b.top - 5 && y <= b.bottom + 5);

function Definition({ m, t }: { m: Mot; t: MotsDict }) {
  return (
    <>
      <span className="block">{m.d}</span>
      {m.f && <span className="mt-1.5 block font-medium">{m.f}</span>}
      <a href={`${BASE}${localeHref("fr", `${PATHS.learn}cours/${m.c[2]}`)}`} className="mt-2 inline-block py-1 font-medium text-accent underline underline-offset-4">{t.lire.replace("{s}", "")}<bdi lang="fr">{m.c[0]} {m.c[1]}</bdi></a>
    </>
  );
}

/** Explique les mots techniques sur toutes les pages : au survol, au toucher, et dans une liste en bas de page pour le clavier.
 *  La page n'est pas modifiée : les mots sont soulignés par le navigateur (CSS Custom Highlight). */
export function Mots({ locale }: { locale: SiteLocale }) {
  const t = getMotsDict(locale);
  const [liste, setListe] = useState<Mot[] | null>(null);
  const [vus, setVus] = useState<Vu[]>([]);
  const [carte, setCarte] = useState<Carte | null>(null);
  const boite = useRef<HTMLDivElement>(null);
  const souligne = useSyncExternalStore(actif.suivre, actif.lire, actif.vide);

  useEffect(() => {
    let fini = false;
    const charger = () => fetch(`${BASE}/mots/${locale}.json`).then((r) => (r.ok ? r.json() : null)).then((x: Mot[] | null) => { if (x && !fini) setListe(x); }).catch(() => { /* sans connexion, la page reste lisible telle quelle */ });
    const id = window.setTimeout(charger, 600);
    return () => { fini = true; window.clearTimeout(id); };
  }, [locale]);

  // les mots de la page, relus quand elle change (onglet, filtre, autre page)
  useEffect(() => {
    const page = document.getElementById("contenu");
    if (!liste || !page) return;
    const trouver = chercheur(liste, locale), lus = new WeakMap<Text, { texte: string; r: ReturnType<typeof trouver> }>();
    const relire = () => {
      const out: Vu[] = [], deja = new Map<Element, Set<string>>();
      const w = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode() as Text | null; n; n = w.nextNode() as Text | null) {
        const p = n.parentElement;
        if (!p || n.data.length < 3 || p.closest(SAUF) || !p.checkVisibility()) continue;
        let lu = lus.get(n);
        if (lu?.texte !== n.data) lus.set(n, lu = { texte: n.data, r: trouver(n.data) });
        if (!lu.r.length) continue;
        const bloc = p.closest(BLOC) ?? page, ids = deja.get(bloc) ?? new Set<string>();
        deja.set(bloc, ids);
        // une seule fois par bloc : la page reste calme
        for (const { mot, de, a } of lu.r) if (!ids.has(mot.id)) { ids.add(mot.id); const plage = new Range(); plage.setStart(n, de); plage.setEnd(n, a); out.push({ mot, plage }); }
      }
      setVus(out);
    };
    let id = window.setTimeout(relire, 0);
    const o = new MutationObserver(() => { window.clearTimeout(id); id = window.setTimeout(relire, 500); });
    o.observe(page, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["hidden", "open"] });
    return () => { window.clearTimeout(id); o.disconnect(); };
  }, [liste, locale]);

  useEffect(() => {
    if (typeof Highlight === "undefined" || !CSS.highlights || !souligne || !vus.length) return;
    CSS.highlights.set("oat-mots", new Highlight(...vus.map((v) => v.plage)));
    return () => { CSS.highlights.delete("oat-mots"); };
  }, [vus, souligne]);

  const ouvrir = useCallback((v: Vu) => {
    const b = v.plage.getClientRects()[0];
    if (!b) return;
    const l = Math.min(352, document.documentElement.clientWidth - 24), dessus = b.bottom > window.innerHeight * 0.6;
    setCarte({ mot: v.mot, x: Math.max(12, Math.min(b.left + b.width / 2 - l / 2, document.documentElement.clientWidth - l - 12)) + window.scrollX, y: (dessus ? b.top - 8 : b.bottom + 8) + window.scrollY, dessus });
  }, []);

  useEffect(() => {
    if (!souligne || !vus.length || typeof Highlight === "undefined") return;
    const sous = (e: MouseEvent) => {
      const c = e.target as Element | null;
      return c?.closest?.("#contenu") && !c.closest(SAUF) ? vus.find((v) => c.contains(v.plage.startContainer) && dans(v.plage, e.clientX, e.clientY)) : undefined;
    };
    let attente = 0, sort = 0, dernier: Vu | undefined;
    const bouge = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.buttons) return;
      if (boite.current?.contains(e.target as Node)) { window.clearTimeout(sort); sort = 0; return; }
      const v = sous(e);
      if (v === dernier) return;
      dernier = v;
      window.clearTimeout(attente);
      if (v) { window.clearTimeout(sort); sort = 0; attente = window.setTimeout(() => ouvrir(v), 250); }
      else sort ||= window.setTimeout(() => { sort = 0; setCarte(null); }, 400);
    };
    const clic = (e: MouseEvent) => {
      if (boite.current?.contains(e.target as Node)) return;
      // un texte sélectionné n'est pas un toucher
      const v = window.getSelection()?.isCollapsed === false ? undefined : sous(e);
      if (v) ouvrir(v); else setCarte(null);
    };
    const touche = (e: KeyboardEvent) => { if (e.key === "Escape") setCarte(null); };
    document.addEventListener("pointermove", bouge, { passive: true });
    document.addEventListener("click", clic);
    document.addEventListener("keydown", touche);
    return () => { window.clearTimeout(attente); window.clearTimeout(sort); document.removeEventListener("pointermove", bouge); document.removeEventListener("click", clic); document.removeEventListener("keydown", touche); };
  }, [vus, souligne, ouvrir]);

  const uniques = useMemo(() => [...new Map(vus.map((v) => [v.mot.id, v.mot])).values()].sort((a, b) => a.t.localeCompare(b.t, locale)), [vus, locale]);
  if (!uniques.length) return null;
  return (
    <>
      <details className="no-print mx-auto mb-10 max-w-7xl px-4" data-testid="mots-page">
        <summary className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-line bg-surface px-4 text-sm font-medium">{t.titre.replace("{n}", String(uniques.length))}</summary>
        <div className="mt-3 rounded-2xl border border-line bg-surface p-4">
          <p className="text-sm text-ink-2">{t.aide}</p>
          <label className="mt-1 inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm"><input type="checkbox" checked={souligne} onChange={(e) => { actif.poser(e.target.checked); setCarte(null); }} className="h-5 w-5 accent-(--accent)" />{t.souligner}</label>
          <dl className="mt-2 columns-1 gap-8 md:columns-2">
            {uniques.map((m) => (
              <div key={m.id} className="break-inside-avoid border-t border-line py-3 text-sm leading-relaxed">
                <dt className="font-semibold">{m.t}{m.s && <> <bdi className="text-ink-2">({m.s})</bdi></>}</dt>
                <dd className="mt-1"><Definition m={m} t={t} /></dd>
              </div>
            ))}
          </dl>
        </div>
      </details>
      {carte && (
        <div ref={boite} role="dialog" aria-label={carte.mot.t} data-testid="mot-carte" style={{ left: carte.x, top: carte.y, width: "min(22rem, calc(100vw - 1.5rem))", transform: carte.dessus ? "translateY(-100%)" : undefined }}
          className="no-print absolute z-30 rounded-2xl border border-line bg-surface p-4 text-start text-sm leading-relaxed text-ink shadow-panel">
          <button type="button" aria-label={t.fermer} onClick={() => setCarte(null)} className="absolute end-1 top-1 grid h-11 w-11 cursor-pointer place-items-center rounded-full text-ink-2 hover:bg-surface-2"><X size={18} aria-hidden /></button>
          <p className="mb-1 pe-10 text-base font-semibold">{carte.mot.t}{carte.mot.s && <> <bdi className="text-ink-2">({carte.mot.s})</bdi></>}</p>
          <Definition m={carte.mot} t={t} />
        </div>
      )}
    </>
  );
}
