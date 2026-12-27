// Privacy Policy: the policy as prose, in the order a reader needs it, with
// a short pointer to the contact form and to the checker at the end.
import { Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader, SkipLink } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

type PageProps = { content: PageContent; config: SiteConfig };

export default function PrivacyPage({ content, config }: PageProps) {
  const t = uiStringsFor(config.language);
  return (
    <>
      <SkipLink t={t} />
      <SiteHeader config={config} t={t} />
      <main id="main">
        <Section id="privacy-top" title={content.h1} lead={content.heroText} level={1} />
        {content.sections.map((section) => (
          <Section key={section.id} id={section.id} title={section.title}>
            <div><p>{inline(section.body)}</p></div>
          </Section>
        ))}
        <p className="pc-policy-helper">
          {t.policyHelper} <a href="/contact/">{t.policyContactLink}</a>
          {t.policyHelperTool} <a href="/#tool">{t.toolCtaShort}</a>
        </p>
      </main>
      <SiteFooter config={config} t={t} />
    </>
  );
}
