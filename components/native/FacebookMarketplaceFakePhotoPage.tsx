// Facebook Marketplace fake photo buyer's guide: the three kinds of suspicious
// seller photos, six on-the-spot checks with copyable inputs and checked
// outputs, the file-level check the home-page tool adds, a worked example,
// what to do after the checks, and the way back to the tool. Same chrome, kit
// and type scale as /how-it-works/ and the other native guides; the copy comes
// from content/facebook-marketplace-fake-photo.json.
import type { ReactNode } from "react";

import { Closing, Faq, Points, Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader, SkipLink } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

type PageProps = { content: PageContent; config: SiteConfig };

/** A copy body may carry a pipe table between its paragraphs: render each paragraph and the table as it stands. */
function bodyBlocks(body: string): ReactNode[] {
  return body.split("\n\n").map((block, index) => {
    const lines = block.split("\n").map((line) => line.trim());
    if (lines.every((line) => line.startsWith("- "))) {
      return (
        <ul key={index}>
          {lines.map((line, lineIndex) => (
            <li key={lineIndex}>{inline(line.slice(2))}</li>
          ))}
        </ul>
      );
    }
    return <p key={index}>{inline(block)}</p>;
  });
}

export default function FacebookMarketplaceFakePhotoPage({ content, config }: PageProps) {
  const t = uiStringsFor(config.language);
  const primary = content.ctas.find((cta) => cta.primary) ?? content.ctas[0];
  const secondary = content.ctas.find((cta) => !cta.primary);
  return (
    <>
      <SkipLink t={t} />
      <SiteHeader config={config} t={t} />
      <main id="main">
        {/* Page order per the brief: H1, one short lead line, the tool entry
            right beneath it, then the answer sections. */}
        <Section id="fb-fake-top" title={content.h1} lead={content.heroText} level={1}>
          <span className="pc-ctas">
            {content.ctas.map((cta) => (
              <a key={cta.href} href={cta.href} className={cta.primary ? "ss-primary" : "ss-secondary"}>
                {cta.label}
              </a>
            ))}
          </span>
        </Section>
        {content.sections.map((section) => (
          <Section key={section.id} id={section.id} title={section.title}>
            {bodyBlocks(section.body)}
            {section.steps?.length ? (
              <Points
                items={section.steps.map((step) => ({ title: step.title, text: step.body }))}
                ordered
              />
            ) : null}
            {section.items?.length ? (
              <Points
                items={section.items.map((item) => ({ title: item.title, text: item.body }))}
              />
            ) : null}
          </Section>
        ))}
        {content.faq?.length ? (
          <Section id="fb-fake-faq" title="Frequently asked questions">
            <Faq items={content.faq} />
          </Section>
        ) : null}
        <Closing
          id="fb-fake-start"
          title={primary?.label ?? t.toolCtaShort}
          action={
            <>
              <a className="ss-primary" href={primary?.href ?? "/#tool"}>
                {primary?.label ?? t.toolCtaShort}
              </a>
              {secondary ? (
                <a className="ss-secondary" href={secondary.href}>
                  {secondary.label}
                </a>
              ) : null}
            </>
          }
        />
      </main>
      <SiteFooter config={config} t={t} />
    </>
  );
}
