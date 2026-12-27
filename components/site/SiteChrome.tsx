// The site's shared chrome: skip link, header, footer. Every page composes
// these; the geometry is the kit's (components/Layout.tsx + app/frame.css),
// the look is the site's recipe (components/native/recipe-styles.ts).
"use client";

import { usePathname } from "next/navigation";
import { Brand, Footer, Header } from "@/components/Layout";
import type { SiteConfig } from "@/lib/site-config";
import type { UiStrings } from "@/lib/ui-strings";

type ChromeProps = { config: SiteConfig; currentPath?: string; t: UiStrings };

/** The header: brand left, the nav row (config.nav, aria-current on this page), menu on a phone. */
export function SiteHeader({ config, currentPath, t }: ChromeProps) {
  // aria-current follows the URL itself; a page may still pass currentPath to
  // pin the highlighted link (a static export has one URL per page, so this
  // matches it anyway).
  const pathname = usePathname();
  const here = currentPath ?? pathname ?? "/";
  const brand = config.brandLogo ? (
    <img className="brand-logo" src={config.brandLogo} alt="" width={32} height={32} />
  ) : undefined;
  const links = config.nav.map((link) => (
    <a key={link.href} href={link.href} aria-current={here === link.href ? "page" : undefined}>
      {link.label}
    </a>
  ));
  return (
    <Header
      brand={<Brand name={config.brandName} logo={brand} />}
      links={links}
      menuLabel={t.menuLabel}
    />
  );
}

/** The footer: every page in groups (config.footerGroups), the small print, the Free-plan credit. */
export function SiteFooter({ config, currentPath, t }: ChromeProps) {
  const pathname = usePathname();
  const here = currentPath ?? pathname ?? "/";
  return (
    <Footer
      smallprint={
        <>
          <span>{config.footerNote}</span>
          <span>
            This site is built with <a href="https://shipsite.ai" rel="noopener noreferrer">ShipSite</a>.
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
                <a href={link.href} aria-current={here === link.href ? "page" : undefined}>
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
