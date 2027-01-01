import type { Member } from "@/content/station";
import type { Locale } from "@/lib/i18n";
import { Photo } from "./Photo";

export function TeamMember({ member, lang, heading: H = "h3" }: { member: Member; lang: Locale; heading?: "h2" | "h3" }) {
  const initials = member.name.split(/[\s-]+/).map((w) => w[0]).slice(0, 2).join("");
  return (
    <article>
      <div className="aspect-4/5 overflow-hidden bg-sky">
        <Photo
          src={member.photo} alt={member.name}
          className="size-full object-cover"
          style={{ objectPosition: member.position ?? "50% 0%", transform: member.zoom ? `scale(${member.zoom})` : undefined, transformOrigin: member.position ?? "50% 0%" }}
          fallback={<div aria-hidden className="sign grid size-full place-items-center text-6xl text-navy/30">{initials}</div>}
        />
      </div>
      <H className="mt-4 text-lg leading-tight sm:text-xl font-bold">{member.name}</H>
      <p className="mt-1">{member.role[lang]}</p>
      {member.facebook && <a href={member.facebook} target="_blank" rel="noreferrer" className="tap font-semibold text-leaf underline underline-offset-4">Facebook</a>}
    </article>
  );
}
