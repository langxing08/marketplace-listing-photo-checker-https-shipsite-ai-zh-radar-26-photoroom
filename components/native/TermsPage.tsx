// Terms of Use: acceptable use, what the results are, liability,
// independence — plain prose, ending with the way back to the tool.
import { Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader, SkipLink } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

type PageProps = { content: PageContent; config: SiteConfig };

export default function TermsPage({ content, config }: PageProps) {
  const t = uiStringsFor(config.language);
  return (
    <>
      <SkipLink t={t} />
      <SiteHeader config={config} t={t} />
      <main id="main">
        <Section id="terms-top" title={content.h1} lead={content.heroText} level={1} />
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
