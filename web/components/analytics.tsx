"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { GOATCOUNTER_ORIGIN, GOATCOUNTER_SCRIPT } from "@/lib/analytics";

type GC = { count: (o: { path: string }) => void };

/** Charge le script GoatCounter et compte chaque page affichée, y compris les changements de page sans
 *  rechargement. GoatCounter ignore de lui-même les visites locales (localhost) et les robots. */
export function Analytics() {
  const pathname = usePathname();
  useEffect(() => {
    let tries = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const send = () => {
      const gc = (window as unknown as { goatcounter?: GC }).goatcounter;
      if (gc?.count) gc.count({ path: window.location.pathname });
      else if (tries++ < 20) timer = setTimeout(send, 500); // le script se charge en différé
    };
    send();
    return () => clearTimeout(timer);
  }, [pathname]);
  return (
    <script data-goatcounter={`${GOATCOUNTER_ORIGIN}/count`} data-goatcounter-settings='{"no_onload": true}'
      async src={GOATCOUNTER_SCRIPT} />
  );
}
