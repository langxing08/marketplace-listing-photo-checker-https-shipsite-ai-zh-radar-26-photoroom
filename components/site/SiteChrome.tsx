"use client";

// The site's shared chrome: skip link, header, footer. Every page composes
// these; the geometry is the kit's (components/Layout.tsx + app/frame.css),
// the look is the site's recipe (components/native/recipe-styles.ts).
// The header and footer are client components only because aria-current is
// read from the router (usePathname): no page has to pass its own path.
// Everything they say arrives as props — config (routes, brand, footer
// groups) and t (the site's strings from lib/ui-strings.ts).
import { usePathname } from "next/navigation";
import { Brand, Footer, Header } from "@/components/Layout";
import type { SiteConfig } from "@/lib/site-config";
import type { UiStrings } from "@/lib/ui-strings";

/** "/" and "/about/" both read as "/about", so aria-current survives the slash. */
const withoutTrailingSlash = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);

type ChromeProps = { config: SiteConfig; t: UiStrings; currentPath?: string };

/** The header: brand left (config.brandLogo as the mark), the nav row (config.nav) with aria-current on this page, menu on a phone. */
export function SiteHeader({ config, t, currentPath }: ChromeProps) {
  const pathname = usePathname();
  const active = withoutTrailingSlash(currentPath ?? pathname ?? "/");
  const links = config.nav.map((link) => (
    <a key={link.href} href={link.href} aria-current={withoutTrailingSlash(link.href) === active ? "page" : undefined}>
      {link.label}
    </a>
  ));
  return (
    <Header
      brand={
        <Brand
          name={
            <>
              <span className="ss-brand-full">{config.brandName}</span>
              <span className="ss-brand-short">{t.brandShort}</span>
            </>
          }
          logo={
            config.brandLogo ? (
              <img className="brand-logo" src={config.brandLogo} alt="" width={32} height={32} />
            ) : undefined
          }
        />
      }
      links={links}
      actions={
        <a className="ss-primary" href="/#tool">
          {t.toolCtaShort}
        </a>
      }
      menuLabel={t.menuLabel}
    />
  );
}

/** The footer: every page in groups (config.footerGroups), the small print, the Free-plan credit. */
export function SiteFooter({ config, t, currentPath }: ChromeProps) {
  const pathname = usePathname();
  const active = withoutTrailingSlash(currentPath ?? pathname ?? "/");
  return (
    <Footer
      smallprint={
        <>
          <span>{config.footerNote}</span>
          <span>
            {t.creditLead}{" "}
            <a href="https://shipsite.ai" rel="noopener noreferrer">
              {t.creditName}
            </a>
            .
          </span>
        </>
      }
    >
      {(config.footerGroups ?? []).map((group) => (
        <nav key={group.title} aria-label={group.title}>
          <h2>{group.title}</h2>
          <ul>
            {group.links.map((link) => (
              <li key={link.href}>
                <a href={link.href} aria-current={withoutTrailingSlash(link.href) === active ? "page" : undefined}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </Footer>
  );
}

/** The skip link every page carries. */
export function SkipLink({ t }: { t: UiStrings }) {
  return (
    <a className="ss-skip" href="#main">
      {t.skipToContent}
    </a>
  );
}
