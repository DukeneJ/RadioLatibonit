import type { Member } from "@/content/station";
import type { Locale } from "@/lib/i18n";
import { Photo } from "./Photo";

/** Carte portrait : le nom se pose sur la photo, sur un fond sombre qui
 *  rattrape les arrière-plans très différents d'une photo à l'autre. */
export function TeamMember({ member, lang, heading: H = "h3" }: { member: Member; lang: Locale; heading?: "h2" | "h3" }) {
  const initials = member.name.split(/[\s-]+/).map((w) => w[0]).slice(0, 2).join("");
  return (
    <article className="group relative aspect-4/5 overflow-hidden rounded-2xl bg-navy ring-1 ring-navy/10">
      {/* L'agrandissement au survol est sur l'enveloppe : la photo garde son propre cadrage. */}
      <div className="size-full motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.04]">
        <Photo
          src={member.photo} alt={member.name}
          className="size-full object-cover"
          style={{ objectPosition: member.position ?? "50% 0%", transform: member.zoom ? `scale(${member.zoom})` : undefined, transformOrigin: member.position ?? "50% 0%" }}
          fallback={<div aria-hidden className="sign grid size-full place-items-center bg-navy text-6xl text-white/25">{initials}</div>}
        />
      </div>

      <div aria-hidden className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-navy via-navy/75 to-transparent" />

      {/* Dans un coin : la carte garde la même hauteur que les autres. */}
      {member.facebook && (
        <a
          href={member.facebook} target="_blank" rel="noreferrer" aria-label={`Facebook — ${member.name}`}
          className="absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-navy/55 text-white backdrop-blur-sm transition-colors hover:bg-maize hover:text-navy"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="size-5">
            <path d="M13.5 22v-8h2.7l.4-3.1h-3.1V8.9c0-.9.25-1.5 1.55-1.5h1.63V4.6c-.28-.04-1.26-.12-2.4-.12-2.37 0-4 1.45-4 4.1v2.32H7.5V14h2.78v8h3.22Z" />
          </svg>
        </a>
      )}

      <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
        <H className="text-lg leading-tight font-bold text-white sm:text-xl">{member.name}</H>
        <p className="mt-1 text-sm leading-snug font-semibold text-maize sm:text-base">{member.role[lang]}</p>
      </div>
    </article>
  );
}
