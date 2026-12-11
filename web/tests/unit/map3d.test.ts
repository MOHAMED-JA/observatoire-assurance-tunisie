import { describe, expect, it } from "vitest";
import { buildScene, parsePolys, project, sceneBox, signedArea } from "@/lib/map3d";

const view = { angle: 0, tilt: 0.5, cx: 0, cy: 0 };
const square = "M0,0L10,0L10,10L0,10Z";

describe("carte en relief", () => {
  it("lit les polygones M/L/Z, y compris plusieurs morceaux", () => {
    expect(parsePolys(square)).toEqual([[[0, 0], [10, 0], [10, 10], [0, 10]]]);
    expect(parsePolys(`${square}M20,20L30,20L30,30Z`)).toHaveLength(2);
    expect(signedArea(parsePolys(square)[0]!)).toBe(100);
  });
  it("incline la carte et monte les points avec la hauteur", () => {
    expect(project([4, 10], 0, view)).toEqual([4, 5]);
    expect(project([4, 10], 3, view)).toEqual([4, 2]);
  });
  it("ne dessine que le mur tourné vers le spectateur, puis le dessus", () => {
    const faces = buildScene([{ code: "A", d: square }], { A: 6 }, view);
    expect(faces.map((f) => f.kind)).toEqual(["wall", "top"]);
    expect(faces[0]!.points).toBe("10.0,5.0 0.0,5.0 0.0,-1.0 10.0,-1.0");
    expect(faces[1]!.points).toBe("0.0,-6.0 10.0,-6.0 10.0,-1.0 0.0,-1.0");
  });
  it("dessine le fond avant l'avant, et rien en relief pour une valeur nulle", () => {
    const back = { code: "N", d: square };
    const front = { code: "S", d: "M0,20L10,20L10,30L0,30Z" };
    const faces = buildScene([front, back], { N: 4, S: 0 }, view);
    expect(faces.map((f) => f.code)).toEqual(["N", "N", "S"]);
  });
  it("cadre la scène avec la hauteur maximale", () => {
    const [x, y, w, h] = sceneBox([{ d: square }], 10, view, 0);
    expect([x, y, w, h]).toEqual([0, -10, 10, 15]);
  });
});
