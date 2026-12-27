// The home page: the checker first, the working example just under it, then
// how the check works (with the sample photo beside it), the honest limits,
// what to do next, questions — and the page ends back at the tool.
import { Cards, Closing, Faq, HeroTool, Points, Section, inline } from "@/components/Layout";
import PhotoChecker from "@/components/native/PhotoChecker";
import { SiteFooter, SiteHeader, SkipLink } from "@/components/site/SiteChrome";
import { SAMPLE_PHOTO } from "@/lib/sample-photo";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

type PageProps = { content: PageContent; config: SiteConfig };

export default function HomePage({ content, config }: PageProps) {
  const t = uiStringsFor(config.language);
  const primaryCta = content.ctas.find((cta) => cta.primary) ?? content.ctas[0];
  // Which situation each next-step card answers, in the checker's own verdict vocabulary.
  const cardVerdicts = ["caution", "clear", "fix"] as const;
  return (
    <>
      <SkipLink t={t} />
      <SiteHeader config={config} t={t} />
      <main id="main">
        <HeroTool
          id="tool"
          title={content.h1}
          intro={
            <>
              {content.heroText}
              <span className="pc-ctas">
                {content.ctas.map((cta) => (
                  <a key={cta.href} href={cta.href} className={cta.primary ? "ss-primary" : "ss-secondary"}>
                    {cta.label}
                  </a>
                ))}
              </span>
            </>
          }
        >
          <PhotoChecker t={t} sampleCredit={SAMPLE_PHOTO.credit} />
        </HeroTool>
        {content.sections.map((section) => {
          if (section.id === "how-it-works") {
            return (
              <Section
                key={section.id}
                id={section.id}
                title={section.title}
                aside={
                  <figure className="pc-figure">
                    <img
                      src={SAMPLE_PHOTO.src}
                      alt={SAMPLE_PHOTO.alt}
                      width={SAMPLE_PHOTO.width}
                      height={SAMPLE_PHOTO.height}
                      loading="lazy"
                    />
                    <figcaption>
                      The sample photo the checker above analyses. Photo via{" "}
                      <a href={SAMPLE_PHOTO.sourceUrl} rel="noopener noreferrer">
                        Wikimedia Commons
                      </a>
                      , {SAMPLE_PHOTO.licence}.
                    </figcaption>
                  </figure>
                }
              >
                <p>{inline(section.body)}</p>
                <Points ordered items={(section.steps ?? []).map((step) => ({ title: step.title, text: step.body }))} />
                <p>
                  The full method, signal by signal:{" "}
                  <a href="/how-it-works/">how AI photo detection works for marketplace listing photos</a>.
                </p>
              </Section>
            );
          }
          if (section.id === "limitations") {
            return (
              <Section key={section.id} id={section.id} title={section.title} lead={section.body} band>
                <Points items={(section.items ?? []).map((item) => ({ title: item.title, text: item.body }))} />
              </Section>
            );
          }
          if (section.id === "next-steps") {
            return (
              <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
                <Cards>
                  {(section.items ?? []).map((item, index) => (
                    <div key={item.title ?? index} className="pc-led-card">
                      <span className="verdict-chip" data-verdict={cardVerdicts[index % cardVerdicts.length]}>
                        {cardVerdicts[index % cardVerdicts.length] === "clear"
                          ? t.verdictClear
                          : cardVerdicts[index % cardVerdicts.length] === "caution"
                            ? t.verdictCaution
                            : t.verdictFix}
                      </span>
                      <h3>{item.title}</h3>
                      <p>{inline(item.body)}</p>
                    </div>
                  ))}
                </Cards>
              </Section>
            );
          }
          if (section.id === "start") {
            // The questions sit just before the closing so the page ends back at
            // the tool; the closing's action links up to the checker.
            return (
              <>
                <Section id="faq" title={t.faqSectionTitle}>
                  <Faq items={(content.faq ?? []).map((entry) => ({ question: entry.question, answer: entry.answer }))} />
                </Section>
                <Closing
                  key={section.id}
                  id={section.id}
                  title={section.title}
                  line={section.body}
                  action={
                    <a className="ss-primary" href="#tool">
                      {primaryCta.label}
                    </a>
                  }
                />
              </>
            );
          }
          return (
            <Section key={section.id} id={section.id} title={section.title}>
              <p>{inline(section.body)}</p>
            </Section>
          );
        })}
      </main>
      <SiteFooter config={config} t={t} />
    </>
  );
}
