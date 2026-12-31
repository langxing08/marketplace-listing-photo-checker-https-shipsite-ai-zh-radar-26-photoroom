// Platforms: the thirteen marketplaces' photo rules in one verifiable
// table, the four verified rows spelled out as cards, and the way back
// to the checker and the method behind it. Same chrome, kit and type
// scale as /how-it-works/ — no new look of its own.
import type { ReactNode } from "react";

import { Cards, Closing, Faq, Section, inline } from "@/components/Layout";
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
    if (lines[0]?.startsWith("|")) {
      const rows = lines
        .filter((line) => !/^\|[\s:|-]+\|$/.test(line))
        .map((line) =>
          line
            .replace(/^\|/, "")
            .replace(/\|$/, "")
            .split("|")
            .map((cell) => cell.trim()),
        );
      const [head, ...rest] = rows;
      return (
        <table key={index}>
          <thead>
            <tr>
              {head.map((cell, cellIndex) => (
                <th key={cellIndex} scope="col">
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rest.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
    }
    return <p key={index}>{inline(block)}</p>;
  });
}

export default function PlatformsPage({ content, config }: PageProps) {
  const t = uiStringsFor(config.language);
  const primary = content.ctas.find((cta) => cta.primary) ?? content.ctas[0];
  const secondary = content.ctas.find((cta) => !cta.primary);
  return (
    <>
      <SkipLink t={t} />
      <SiteHeader config={config} t={t} />
      <main id="main">
        <Section id="platforms-top" title={content.h1} lead={content.heroText} level={1} />
        {content.sections.map((section) =>
          section.items?.length ? (
            <Section key={section.id} id={section.id} title={section.title}>
              <p>{inline(section.body)}</p>
              <Cards>
                {section.items.map((item) => (
                  <div key={item.title}>
                    <h3>{inline(item.title)}</h3>
                    {bodyBlocks(item.body)}
                  </div>
                ))}
              </Cards>
            </Section>
          ) : (
            <Section key={section.id} id={section.id} title={section.title}>
              {bodyBlocks(section.body)}
            </Section>
          ),
        )}
        {content.faq?.length ? (
          <Section id="platforms-faq" title="Frequently asked questions">
            <Faq items={content.faq} />
          </Section>
        ) : null}
        <Closing
          id="platforms-start"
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
