// Scénario de la vidéo du mois, lu par scripts/monthly-video.mjs : /video/scenario.json
import { videoScenario } from "@/lib/monthly-video-data";

export const dynamic = "force-static";

export function GET() {
  return Response.json(videoScenario());
}
