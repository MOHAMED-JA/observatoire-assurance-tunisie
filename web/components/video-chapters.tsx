"use client";

/** Chapitres de la vidéo du mois : un clic lit la vidéo à partir du passage choisi. Titres en français, comme la vidéo. */
export function VideoChapters({ videoId, chapters }: { videoId: string; chapters: { debut_s: number; titre: string }[] }) {
  const go = (s: number) => {
    const v = document.getElementById(videoId) as HTMLVideoElement | null;
    if (!v) return;
    v.scrollIntoView({ block: "center" });
    // le fichier n'est chargé qu'à la demande : la position est fixée une fois sa durée connue
    if (v.readyState >= 1) v.currentTime = s;
    else v.addEventListener("loadedmetadata", () => { v.currentTime = s; }, { once: true });
    void v.play().catch(() => { /* lecture refusée par le navigateur : les commandes du lecteur restent disponibles */ });
  };
  return (
    <ol className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3" lang="fr" dir="ltr" data-testid="video-chapters">
      {chapters.map((c) => (
        <li key={c.debut_s}>
          <button type="button" onClick={() => go(c.debut_s)} className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-surface-2">
            <span className="tabular w-10 shrink-0 text-ink-2">{Math.floor(c.debut_s / 60)}:{String(Math.floor(c.debut_s % 60)).padStart(2, "0")}</span>
            <span className="text-accent">{c.titre}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}
