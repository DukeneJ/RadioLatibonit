// Télécharge une seule fois le logo et les photos du site actuel dans public/images.
// Un fichier déjà présent n'est jamais remplacé : pour changer une photo, remplacez le fichier.
import { access, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const BASE = "https://vibe.filesafe.space/1781483615985271275/attachments/";
const DIR = path.join(process.cwd(), "public", "images");
const FILES = [
  ["logo.webp", "66afcf88-a083-41c1-ad08-91344dbb4702.png", 582],
  ["saint-marc.webp", "ebe7084e-f1ee-478c-881f-d389bdb71185.webp", 1536],
  ["jocelyn-ulysse.webp", "5637fc0b-ee04-4966-b86e-b41c9f300ead.webp", 900],
  ["mike-tholens-saint-vil.webp", "00a536ed-3495-46bd-833b-403d3fa11b4a.webp", 900],
  ["jean-baptiste-sainmadieu.webp", "2ec947c2-4ab1-4de4-ae72-371c8171848e.webp", 900],
  ["yfeto-altidor.webp", "0d8e8dd9-c924-4cd9-a0b1-2854d11b32e9.webp", 900],
  ["clyford-charles.webp", "21923764-b83c-491f-b37c-b1f8f138bc27.webp", 900],
  ["mede-junior.webp", "0a5013a9-f72f-4baf-9b98-7bbff76e79f5.webp", 900],
];

const { default: sharp } = await import("sharp");
await mkdir(DIR, { recursive: true });
let missing = 0;

for (const [name, remote, width] of FILES) {
  const target = path.join(DIR, name);
  try {
    await access(target);
    continue;
  } catch {}
  try {
    const res = await fetch(BASE + remote, { signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const image = sharp(Buffer.from(await res.arrayBuffer()));
    await writeFile(target, await image.resize({ width, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer());
    console.log(`Image enregistrée : ${name}`);
  } catch (error) {
    missing++;
    console.warn(`Image non téléchargée : ${name} (${error.message})`);
  }
}
if (missing) console.warn(`${missing} image(s) manquante(s). Relancez « npm run images ».`);

// Bandeau d'accueil : le bas de la photo de Saint-Marc, sans le texte incrusté
// dans le haut du graphique d'origine. Recalculé seulement s'il manque.
const HERO = path.join(DIR, "hero.webp");
const SOURCE = path.join(DIR, "saint-marc.webp");
try {
  await access(HERO);
} catch {
  try {
    await access(SOURCE);
    await writeFile(
      HERO,
      await sharp(SOURCE).extract({ left: 0, top: 460, width: 1536, height: 564 }).webp({ quality: 86 }).toBuffer(),
    );
    console.log("Image enregistrée : hero.webp");
  } catch (error) {
    console.warn(`Bandeau d'accueil non créé : ${error.message}`);
  }
}

// Marque de l'en-tête : la seule bande « Radio Latibonit » du logo. Le logo
// entier porte quatre lignes de texte, illisibles à la hauteur d'un en-tête.
const WORDMARK = path.join(DIR, "wordmark.webp");
const LOGO = path.join(DIR, "logo.webp");
try {
  await access(WORDMARK);
} catch {
  try {
    await access(LOGO);
    await writeFile(
      WORDMARK,
      await sharp(LOGO)
        .extract({ left: 66, top: 46, width: 452, height: 106 })
        .resize({ width: 904 })
        .webp({ quality: 92 })
        .toBuffer(),
    );
    console.log("Image enregistrée : wordmark.webp");
  } catch (error) {
    console.warn(`Marque d'en-tête non créée : ${error.message}`);
  }
}
