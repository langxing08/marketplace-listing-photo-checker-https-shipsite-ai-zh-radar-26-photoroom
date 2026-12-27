// Cookie Policy: what the site sets (almost nothing), the date the policy
// was last restated, and the non-affiliation note.
import { Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader, SkipLink } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

type PageProps = { content: PageContent; config: SiteConfig };

export default function CookiesPage({ content, config }: PageProps) {
  const t = uiStringsFor(config.language);
  const schemaMeta = content.schema as { dateModified?: string } | undefined;
  const modified = schemaMeta?.dateModified;
  return (
    <>
      <SkipLink t={t} />
      <SiteHeader config={config} t={t} />
      <main id="main">
        <Section
          id="cookies-top"
          title={content.h1}
          lead={content.heroText}
          level={1}
          aside={
            modified ? (
              <p className="pc-policy-date">
                {t.legalUpdated} <time dateTime={modified}>{modified}</time>
              </p>
            ) : undefined
          }
        />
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
