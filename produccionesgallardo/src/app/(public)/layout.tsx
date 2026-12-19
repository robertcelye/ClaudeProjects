import Link from "next/link";
import { connection } from "next/server";
import { Mail, MapPin } from "lucide-react";
import { Logo } from "@/components/Logo";
import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon, YouTubeIcon } from "@/components/SocialIcons";
import { getSettings } from "@/lib/settings";
import { waLink } from "@/lib/phone";
import { SiteHeader } from "./SiteHeader";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const s = await getSettings();
  const wa = waLink(s.businessWhatsapp);
  const socials = [
    { href: s.facebookUrl, label: "Facebook", Icon: FacebookIcon },
    { href: s.instagramUrl, label: "Instagram", Icon: InstagramIcon },
    { href: s.tiktokUrl, label: "TikTok", Icon: TikTokIcon },
    { href: s.youtubeUrl, label: "YouTube", Icon: YouTubeIcon },
  ].filter((x) => x.href);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader whatsappHref={wa} />
      <main className="flex-1">{children}</main>
      <footer className="no-print relative border-t border-white/[0.08] bg-ink-900">
        <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-500/40 to-transparent" />
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-8">
          <div>
            <Logo tagline className="text-[15px]" />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/55">
              Dueños directos de toda la infraestructura técnica: audio, pantallas LED, tarimas y banda en vivo. Sin intermediarios, un solo equipo responsable de tu evento.
            </p>
            {socials.length > 0 && (
              <div className="mt-6 flex gap-2">
                {socials.map(({ href, label, Icon }) => (
                  <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-white/60 transition hover:border-gold-500/50 hover:text-gold-300">
                    <Icon className="h-[18px] w-[18px]" />
                  </a>
                ))}
              </div>
            )}
          </div>
          <FooterCol title="Servicios">
            <FooterLink href="/catalogo?cat=AUDIO">Audio profesional</FooterLink>
            <FooterLink href="/catalogo?cat=VIDEO_LED">Pantallas LED</FooterLink>
            <FooterLink href="/catalogo?cat=ESTRUCTURAS">Tarimas y estructuras</FooterLink>
            <FooterLink href="/catalogo?cat=BANDA">Banda en vivo</FooterLink>
          </FooterCol>
          <FooterCol title="Empresa">
            <FooterLink href="/#proceso">Cómo trabajamos</FooterLink>
            <FooterLink href="/#cobertura">Cobertura</FooterLink>
            <FooterLink href="/#faq">Preguntas frecuentes</FooterLink>
            <FooterLink href="/cotizar">Solicitar cotización</FooterLink>
          </FooterCol>
          <FooterCol title="Contacto">
            <a className="flex items-center gap-2.5 hover:text-white" href={wa} target="_blank" rel="noreferrer">
              <WhatsAppIcon className="h-4 w-4 shrink-0 text-emerald-400" /> {s.businessWhatsapp}
            </a>
            <a className="flex items-center gap-2.5 break-all hover:text-white" href={`mailto:${s.contactEmail}`}>
              <Mail className="h-4 w-4 shrink-0 text-gold-400" /> {s.contactEmail}
            </a>
            <p className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 shrink-0 text-gold-400" /> Machala · El Oro · Ecuador
            </p>
          </FooterCol>
        </div>
        <div className="border-t border-white/[0.06]">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-white/40 sm:flex-row sm:px-6 lg:px-8">
            <p>© {new Date().getFullYear()} {s.companyName}. Todos los derechos reservados.</p>
            <Link href="/admin" className="hover:text-white/70">Acceso del equipo</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold tracking-[0.18em] text-white/90 uppercase">{title}</p>
      <div className="mt-5 flex flex-col gap-3 text-sm text-white/55">{children}</div>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="w-fit transition hover:text-white">
      {children}
    </Link>
  );
}
