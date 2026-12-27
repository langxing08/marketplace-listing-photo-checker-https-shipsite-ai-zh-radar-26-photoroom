// Contact: the form is the page — it sits where the eye lands, with the
// kinds of message worth sending (and the boundary of what the owner can
// do) set beneath it.
import { Points, Section, inline } from "@/components/Layout";
import ContactForm from "@/components/site/ContactForm";
import { SiteFooter, SiteHeader, SkipLink } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";

type PageProps = { content: PageContent; config: SiteConfig };

export default function ContactPage({ content, config }: PageProps) {
  const t = uiStringsFor(config.language);
  return (
    <>
      <SkipLink t={t} />
      <SiteHeader path="/contact/" t={t} />
      <main id="main">
        <Section id="contact-top" title={content.h1} lead={content.heroText} level={1} />
        <Section id="write" title={t.contactFormTitle} band>
          <ContactForm t={t} />
        </Section>
        {content.sections.map((section) => {
          if (section.id === "what-to-write-about") {
            return (
              <Section key={section.id} id={section.id} title={section.title} lead={section.body}>
                <Points items={(section.items ?? []).map((item) => ({ title: item.title, text: item.body }))} />
              </Section>
            );
          }
          return (
            <Section key={section.id} id={section.id} title={section.title}>
              <p>{inline(section.body)}</p>
            </Section>
          );
        })}
      </main>
      <SiteFooter path="/contact/" t={t} />
    </>
  );
}
