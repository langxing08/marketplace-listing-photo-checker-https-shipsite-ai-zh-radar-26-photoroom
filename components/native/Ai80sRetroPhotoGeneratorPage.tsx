// AI 80s retro photo generator guide: what the 80s style actually is, how
// the generation works, the five usage steps and a worked example, how this
// guide relates to the photo checker on the home page (the one tool this
// site runs), and where the style fits. Same chrome, kit and type scale as
// /how-it-works/ and /etsy-listing-photos-ai/; the copy comes from
// content/ai-80s-retro-photo-generator.json.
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

function SignalTable({ table }: { table: NonNullable<PageContent["sections"][number]["table"]> }) {
  return (
    <figure>
      <table>
        {table.caption ? <figcaption>{table.caption}</figcaption> : null}
        <thead>
          <tr>
            {table.columns.map((cell, cellIndex) => (
              <th key={cellIndex} scope="col">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.cells.map((cell, cellIndex) => (
                <td key={cellIndex}>{inline(cell)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export default function Ai80sRetroPhotoGeneratorPage({ content, config }: PageProps) {
  const t = uiStringsFor(config.language);
  const primary = content.ctas.find((cta) => cta.primary) ?? content.ctas[0];
  const secondary = content.ctas.find((cta) => !cta.primary);
  return (
    <>
      <SkipLink t={t} />
      <SiteHeader config={config} t={t} />
      <main id="main">
        <Section id="retro-80s-top" title={content.h1} lead={content.heroText} level={1} />
        {content.sections.map((section) => (
          <Section key={section.id} id={section.id} title={section.title}>
            {bodyBlocks(section.body)}
            {section.steps?.length ? (
              <Points
                items={section.steps.map((step) => ({ title: step.title, text: step.body }))}
                ordered
              />
            ) : null}
            {section.table ? <SignalTable table={section.table} /> : null}
            {section.items?.length ? (
              <Points
                items={section.items.map((item) => ({ title: item.title, text: item.body }))}
              />
            ) : null}
          </Section>
        ))}
        {content.faq?.length ? (
          <Section id="retro-80s-faq" title="Frequently asked questions">
            <Faq items={content.faq} />
          </Section>
        ) : null}
        <Closing
          id="retro-80s-start"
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
              <a className="ss-secondary" href="/etsy-listing-photos-ai/">
                Etsy listing photos and AI generation
              </a>
              <a className="ss-secondary" href="/ai-baby-photo-generator/">
                AI baby photo generator guide
              </a>
            </>
          }
        />
      </main>
      <SiteFooter config={config} t={t} />
    </>
  );
}
