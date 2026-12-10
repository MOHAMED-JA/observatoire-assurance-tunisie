"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

/** Enregistre le service worker (consultation hors connexion) et propose l'installation quand le navigateur le permet. */
export function InstallButton({ label }: { label: string }) {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register(`${BASE}/sw.js`, { scope: `${BASE}/` }).catch(() => undefined);
    }
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e as InstallEvent); };
    const onInstalled = () => setEvt(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);
  if (!evt) return null;
  return (
    <button type="button" title={label} aria-label={label} data-testid="pwa-install"
      onClick={async () => { await evt.prompt(); await evt.userChoice.catch(() => undefined); setEvt(null); }}
      className="grid h-11 w-11 place-items-center rounded-full hover:bg-surface-2 cursor-pointer xl:h-9 xl:w-9">
      <Download size={16} aria-hidden />
    </button>
  );
}
