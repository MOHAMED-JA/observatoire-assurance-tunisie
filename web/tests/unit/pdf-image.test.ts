import { PDFDocument } from "pdf-lib";
import { expect, it } from "vitest";
import { pdfImage } from "@/lib/pdf-image";

it("PDF d'une page A4 paysage, lisible, avec son titre arabe", async () => {
  const doc = await PDFDocument.load(pdfImage(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), 10, 7, "Attestation, محمد"));
  expect(doc.getPageCount()).toBe(1);
  expect(doc.getPage(0).getSize()).toEqual({ width: 842, height: 595 });
  expect(doc.getTitle()).toBe("Attestation, محمد");
});
