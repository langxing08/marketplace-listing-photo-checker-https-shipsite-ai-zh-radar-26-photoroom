// About: who the checker is for, how a result is made (with the three things
// one check reads drawn beside it), what it does not do, who runs it — and
// the page ends back at the tool.
import { Closing, Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader, SkipLink } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

type PageProps = { content: PageContent; config: SiteConfig };

export default function AboutPage({ content, config }: PageProps) {
  const t = uiStringsFor(config.language);
  return (
    <>
      <SkipLink t={t} />
      <SiteHeader config={config} t={t} />
      <main id="main">
        <Section id="about-top" title={content.h1} lead={content.heroText} level={1} />
        {content.sections.map((section) => {
          if (section.id === "how-a-result-is-made") {
            return (
              <Section key={section.id} id={section.id} title={section.title} band
                aside={
                  <div className="pc-figure">
                    <figure className="pc-figure">
                      <svg viewBox="0 0 340 190" role="img" aria-label={t.aboutDiagramCaption} className="pc-check-diagram">
                      {/* the listing photo being checked */}
                      <rect x="8" y="45" width="86" height="100" rx="8" fill="none" stroke="currentColor" strokeWidth="1.5" />
                      <circle cx="38" cy="78" r="9" fill="none" stroke="currentColor" strokeWidth="1.5" />
                      <path d="M16 132 L48 102 L66 118 L84 96" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      {/* the three lanes a check reads */}
                      <g strokeWidth="1.5" strokeLinecap="round">
                        <line x1="102" y1="70" x2="130" y2="70" stroke="currentColor" strokeDasharray="3 4" />
                        <line x1="102" y1="95" x2="130" y2="95" stroke="currentColor" strokeDasharray="3 4" />
                        <line x1="102" y1="120" x2="130" y2="120" stroke="currentColor" strokeDasharray="3 4" />
                        <rect x="134" y="52" width="196" height="36" rx="7" fill="none" stroke="currentColor" />
                        <rect x="134" y="95" width="196" height="36" rx="7" fill="none" stroke="currentColor" />
                        <rect x="134" y="138" width="196" height="36" rx="7" fill="none" stroke="currentColor" />
                      </g>
                      <g fontSize="13" fill="currentColor">
                        <text x="146" y="74">Metadata</text>
                        <text x="146" y="117">Pixels</text>
                        <text x="146" y="160">Marketplace rules</text>
                      </g>
                      <g fill="none" stroke="var(--pc-accent, currentColor)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M306 66 l5 5 l9 -10" />
                        <path d="M306 109 l5 5 l9 -10" />
                        <path d="M306 152 l5 5 l9 -10" />
                      </g>
                    </svg>
                    <figcaption>{t.aboutDiagramCaption}</figcaption>
                  </figure>
                  <div className="pc-check-passes">
                    <h3>{t.aboutPassesTitle}</h3>
                    <dl>
                      <div>
                        <dt>{t.aboutPassMetadataTitle}</dt>
                        <dd>{t.aboutPassMetadataBody}</dd>
                      </div>
                      <div>
                        <dt>{t.aboutPassPixelsTitle}</dt>
                        <dd>{t.aboutPassPixelsBody}</dd>
                      </div>
                      <div>
                        <dt>{t.aboutPassRulesTitle}</dt>
                        <dd>{t.aboutPassRulesBody}</dd>
                      </div>
                    </dl>
                  </div>
                </div>
              }
              >
                <p>{inline(section.body)}</p>
                <p>
                  Each of these signals is explained in detail on{" "}
                  <a href="/how-it-works/">How It Works</a>.
                </p>
              </Section>
            );
          }
          if (section.id === "what-it-does-not-do") {
            return (
              <Section key={section.id} id={section.id} title={section.title}>
                <p>{inline(section.body)}</p>
              </Section>
            );
          }
          return (
            <Section key={section.id} id={section.id} title={section.title}>
              <p>{inline(section.body)}</p>
            </Section>
          );
        })}
        <Closing
          id="start"
          title={t.toolCtaShort}
          line={t.aboutClosing}
          action={
            <a className="ss-primary" href="/#tool">
              {t.toolCtaShort}
            </a>
          }
        />
      </main>
      <SiteFooter config={config} t={t} />
    </>
  );
}
