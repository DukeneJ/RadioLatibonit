import "./globals.css";
import { fr } from "@/content/fr";

export const metadata = { title: "Radio Latibonit 91.1 FM" };

export default function GlobalNotFound() {
  return (
    <html lang="fr-HT">
      <body>
        <main className="wrap py-24">
          <h1 className="sign text-4xl">{fr.notFound.title}</h1>
          <a href="/fr" className="mt-8 inline-block py-1 text-lg font-bold text-leaf underline underline-offset-8">{fr.notFound.back}</a>
        </main>
      </body>
    </html>
  );
}
