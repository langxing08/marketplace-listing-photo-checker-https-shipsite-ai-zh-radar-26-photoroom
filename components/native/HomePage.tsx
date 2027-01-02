// The home page: the checker first, the working example just under it, then
// how the check works (with the sample photo in its flow), the honest limits,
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
              >
                <p>{inline(section.body)}</p>
                <figure className="pc-figure pc-moment">
                  <img
                    src="/images/how-it-works-moment.png"
                    alt="Diagram of the check's three passes: the photo's metadata, its pixel traces and the photo rules of thirteen marketplaces, ending in one report with clear, caution, fix and guidance verdicts"
                    width={1200}
                    height={675}
                    loading="lazy"
                  />
                  <figcaption>
                    The check's three passes, drawn from the method this page describes. Every pass runs in your
                    browser, and each finding in the report carries an uncertainty note.
                  </figcaption>
                </figure>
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
                <ol className="pc-steps">
                  {(section.steps ?? []).map((step, index) => (
                    <li key={step.title} className="pc-step">
                      <h3>{inline(step.title)}</h3>
                      <p>{inline(step.body)}</p>
                      {index === 0 ? (
                        <figure className="pc-step-fig">
                          <pre className="pc-code">
{`EXIF:Make              Apple
EXIF:Model             iPhone 14 Pro
EXIF:DateTimeOriginal  2026:11:08 14:32:07
EXIF:Software          <none found — no generation or editor tag>`}
                          </pre>
                          <figcaption>
                            An example of the tags this pass parses. A file without an EXIF block is reported as
                            absent, not judged.
                          </figcaption>
                        </figure>
                      ) : index === 1 ? (
                        <figure className="pc-step-fig">
                          <table className="pc-mkt-table">
                            <thead>
                              <tr>
                                <th scope="col">Signal</th>
                                <th scope="col">What can set it off innocently</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr>
                                <th scope="row">One perfectly uniform white</th>
                                <td>White paper or acrylic sweeps; strong JPEG compression flattens sensor noise.</td>
                              </tr>
                              <tr>
                                <th scope="row">Textures unusually smooth</th>
                                <td>Denoise tools, beauty filters and heavy compression smooth real photos the same way.</td>
                              </tr>
                              <tr>
                                <th scope="row">Highlights blown across the frame</th>
                                <td>Bright studio lighting does this on purpose for some categories.</td>
                              </tr>
                              <tr>
                                <th scope="row">A very small file, under 30 KB</th>
                                <td>Simple graphics compress to almost nothing legitimately.</td>
                              </tr>
                            </tbody>
                          </table>
                          <figcaption>
                            The four pixel heuristics and, beside each, the checker's own wording on what can set it
                            off innocently.
                          </figcaption>
                        </figure>
                      ) : (
                        <figure className="pc-step-fig">
                          <table className="pc-mkt-table">
                            <thead>
                              <tr>
                                <th scope="col">Marketplace</th>
                                <th scope="col">Min pixels</th>
                                <th scope="col">Max file size</th>
                                <th scope="col">Formats</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr>
                                <th scope="row">eBay</th>
                                <td>500 px</td>
                                <td>7 MB</td>
                                <td>JPEG, PNG</td>
                              </tr>
                              <tr>
                                <th scope="row">Etsy</th>
                                <td>2000 px</td>
                                <td>1 MB</td>
                                <td>JPEG, PNG, GIF</td>
                              </tr>
                              <tr>
                                <th scope="row">Amazon</th>
                                <td>1000 px</td>
                                <td>10 MB</td>
                                <td>JPEG, PNG, TIFF</td>
                              </tr>
                              <tr>
                                <th scope="row">Shopify</th>
                                <td>2048 px (guidance)</td>
                                <td>20 MB</td>
                                <td>JPEG, PNG, WebP, GIF</td>
                              </tr>
                            </tbody>
                          </table>
                          <figcaption>
                            Four of the thirteen marketplace rulebooks this pass compares, with their published
                            figures. The result shows all thirteen verdicts in one table.
                          </figcaption>
                        </figure>
                      )}
                    </li>
                  ))}
                </ol>
                <p>
                  The full method, signal by signal:{" "}
                  <a href="/how-it-works/">how AI photo detection works for marketplace listing photos</a>.
                </p>
                <p>
                  The published limits, platform by platform:{" "}
                  <a href="/platforms/">marketplace photo requirements</a>.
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
