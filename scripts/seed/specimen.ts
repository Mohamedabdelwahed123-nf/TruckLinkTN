import { randomUUID } from "node:crypto";
import sharp from "sharp";

const LABELS: Readonly<Record<string, string>> = {
  CIN_FRONT: "Carte d'identité (recto)",
  CIN_BACK: "Carte d'identité (verso)",
  DRIVING_LICENSE: "Permis de conduire",
  VEHICLE_REGISTRATION: "Carte grise",
  INSURANCE: "Attestation d'assurance",
};

/** Stores the picture and returns its address for the database. */
export type SaveDocument = (name: string, bytes: Uint8Array) => Promise<string>;

/** Draws an obviously fake document, so the admin review can be tried without real papers. */
export async function createSpecimen(save: SaveDocument, type: string, owner: string): Promise<string> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="860" height="540" font-family="sans-serif">
    <rect width="860" height="540" rx="28" fill="#e9e7d6"/><rect x="40" y="130" width="190" height="240" rx="10" fill="#c9c6b0"/>
    <text x="40" y="85" font-size="36" font-weight="700" fill="#22211c">${LABELS[type] ?? type}</text>
    <text x="270" y="180" font-size="28" fill="#22211c">${owner}</text>
    <text x="270" y="230" font-size="22" fill="#5b594d">N° 0000 0000</text>
    <text x="110" y="470" font-size="96" font-weight="700" fill="#b4552d" opacity=".55" transform="rotate(-8 400 440)">SPÉCIMEN</text></svg>`;
  return save(`${randomUUID()}.png`, await sharp(Buffer.from(svg)).png().toBuffer());
}
