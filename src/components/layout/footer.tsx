import Link from "next/link";
import { LogoMark } from "../shared/logo-mark";
import { menuLinks } from "../../lib/site/schema";
import { publishedSite, type SiteView } from "../../lib/site/public";

/** Footer: columns on Mist (brand pale blue), hairline dividers. The tagline, contacts and social links come from the website builder. */
export async function Footer({ site, base = "/home" }: { site?: SiteView; base?: string }) {
  const s = site ?? (await publishedSite());
  const f = s.doc.footer;
  const socials = f.links.filter((l) => l.label);
  return (
    <footer id="contact" data-builder="footer" className="site-footer border-t border-foreground/10 bg-[#f2f5ff] text-foreground/80">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-[1.6fr_1fr_1fr] lg:px-10">
        <div>
          <p className="flex items-center gap-3 font-sans text-lg font-extrabold tracking-[0.08em] text-primary">
            <LogoMark /> COSISS
          </p>
          <p className="font-sans font-extrabold tracking-tight mt-6 max-w-md text-[1.7rem] leading-[1.15] text-primary">
            {f.tagline} {f.strong && <strong className="text-[var(--accent-ink)]">{f.strong}</strong>}
          </p>
        </div>
        <nav aria-label="Footer">
          <h3 className="text-base font-extrabold text-primary">Explore</h3>
          <ul className="mt-5 space-y-3 text-base">
            {menuLinks(s.doc, base).map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="draw-line pb-0.5 hover:text-primary">{l.label}</Link>
              </li>
            ))}
            <li><Link href="/gallery" className="draw-line pb-0.5 hover:text-primary">Gallery</Link></li>
            <li><Link href="/donate" className="draw-line pb-0.5 font-bold text-[var(--accent-ink)] hover:text-primary">Donate</Link></li>
          </ul>
        </nav>
        <div>
          <h3 className="text-base font-extrabold text-primary">Get in touch</h3>
          <ul className="mt-5 space-y-3 text-base">
            {f.address && <li>{f.address}</li>}
            {f.email && <li>{f.email.includes("@") ? <a href={`mailto:${f.email}`} className="draw-line pb-0.5 hover:text-primary">{f.email}</a> : f.email}</li>}
            {socials.map((l, i) => (
              <li key={i}>
                {l.href ? (
                  <a href={l.href} target="_blank" rel="noopener noreferrer" className="draw-line pb-0.5 hover:text-primary">{l.label}</a>
                ) : (
                  <>{l.label}: [link to be supplied]</>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-foreground/10 px-5 py-5 lg:px-10">
        <p className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 text-sm font-semibold text-foreground/70">
          <span>© 2026 COSISS, MUBAS</span>
          <span className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/privacy" className="underline underline-offset-4 hover:text-primary">Privacy policy</Link>
            <Link href="/credits" className="underline underline-offset-4 hover:text-primary">Photographs via Wikimedia Commons</Link>
          </span>
        </p>
      </div>
    </footer>
  );
}
