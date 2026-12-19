// Maquettes 3D statiques (GLB) pour la réalité augmentée : /modeles/marche-2025.glb
import { arBars, arYears } from "@/lib/ar-data";
import { buildGlb } from "@/lib/ar-model";

export const dynamic = "force-static";

export function generateStaticParams() {
  return arYears().map((y) => ({ fichier: `marche-${y}.glb` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ fichier: string }> }) {
  const m = /^marche-(\d{4})\.glb$/.exec((await params).fichier);
  const data = m ? arBars(Number(m[1])) : null;
  if (!data) return new Response("Not found", { status: 404 });
  const glb = buildGlb(data.bars, `Parts de marché ${m![1]} (FTUSA)`);
  return new Response(glb.buffer as ArrayBuffer, { headers: { "Content-Type": "model/gltf-binary" } });
}
