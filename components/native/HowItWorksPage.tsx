// How it works: the detection method behind the checker — the short answer,
// the signals you can spot yourself, the three passes, what a check can
// honestly prove, and the way back to the tool.
import { Closing, Faq, Points, Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader, SkipLink } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

type PageProps = { content: PageContent; config: SiteConfig };

// Sections whose items render as a list of points; the pipeline reads in
// order, the rest as equal-width columns.
const POINT_SECTIONS: Record<string, boolean> = {
  signals: false,
  pipeline: true,
  limits: false,
  "what-to-do-next": false,
};

export default function HowItWorksPage({ content, config }: PageProps) {
  const t = uiStringsFor(config.language);
  const cta = content.ctas.find((c) => c.primary) ?? content.ctas[0];
  return (
    <>
      <SkipLink t={t} />
      <SiteHeader config={config} t={t} />
      <main id="main">
        <Section id="hiw-top" title={content.h1} lead={content.heroText} level={1} />
        {content.sections.map((section) => {
          if (section.id in POINT_SECTIONS) {
            return (
              <Section key={section.id} id={section.id} title={section.title}>
                <p>{inline(section.body)}</p>
                <Points
                  items={(section.items ?? []).map((item) => ({ title: item.title, text: item.body }))}
                  ordered={POINT_SECTIONS[section.id]}
                />
              </Section>
            );
          }
          return (
            <Section key={section.id} id={section.id} title={section.title}>
              <p>{inline(section.body)}</p>
            </Section>
          );
        })}
        {content.faq?.length ? (
          <Section id="hiw-faq" title="Frequently asked questions">
            <Faq items={content.faq} />
          </Section>
        ) : null}
        <Closing
          id="hiw-start"
          title={cta?.label ?? t.toolCtaShort}
          action={
            <>
              <a className="ss-primary" href={cta?.href ?? "/#tool"}>
                {cta?.label ?? t.toolCtaShort}
              </a>
              <a className="ss-secondary" href="/about/">
                About the checker
              </a>
              <a className="ss-secondary" href="/platforms/">
                Photo requirements for all 13 platforms
              </a>
              <a className="ss-secondary" href="/platforms/">
                marketplace photo requirements
              </a>
            </>
          }
        />
      </main>
      <SiteFooter config={config} t={t} />
    </>
  );
}
