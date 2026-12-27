// The site's shared chrome: skip link, header, footer. Every page composes
// these; the geometry is the kit's (components/Layout.tsx + app/frame.css),
// the look is the site's recipe (components/native/recipe-styles.ts).
import { Brand, Footer, Header } from "@/components/Layout";
import { siteConfig } from "@/lib/site-config";
import type { UiStrings } from "@/lib/ui-strings";

/** The header: brand left, the nav row (config.nav, aria-current on this page), menu on a phone. */
export function SiteHeader({ path, t }: { path: string; t: UiStrings }) {
  const links = siteConfig.nav.map((link) => (
    <a key={link.href} href={link.href} aria-current={path === link.href ? "page" : undefined}>
      {link.label}
    </a>
  ));
  return (
    <Header
      brand={<Brand name={siteConfig.brandName} logo={siteConfig.brandLogo} />}
      links={links}
      menuLabel={t.menuLabel}
    />
  );
}

/** The footer: every page in groups (config.footerGroups), the small print, the Free-plan credit. */
export function SiteFooter({ path, t }: { path: string; t: UiStrings }) {
  return (
    <Footer
      smallprint={
        <>
          <span>{siteConfig.footerNote}</span>
          <span>
            This site is built with <a href="https://shipsite.ai" rel="noopener noreferrer">ShipSite</a>.
          </span>
        </>
      }
    >
      {(siteConfig.footerGroups ?? []).map((group) => (
        <nav key={group.title} aria-label={group.title}>
          <h2>{group.title}</h2>
          <ul>
            {group.links.map((link) => (
              <li key={link.href}>
                <a href={link.href} aria-current={path === link.href ? "page" : undefined}>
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
