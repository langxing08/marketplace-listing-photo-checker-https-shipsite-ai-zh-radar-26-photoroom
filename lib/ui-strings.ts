// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // chrome
  skipToContent: "Skip to content",
  menuLabel: "Menu",
  faqSectionTitle: "Questions people ask before checking a photo",

  // the tool
  toolLabel: "Listing photo checker",
  marketplaceLabel: "Marketplace",
  dropTitle: "Drop the listing photo here",
  dropHint: "JPEG, PNG or WebP, up to 15 MB. The photo never leaves your device.",
  choosePhoto: "Choose a photo",
  specLine: "{name} photo rules: at least {minPx} px on the shorter side, {formats}, up to {mb} MB.",
  specLineGuidance:
    "{name} publishes no official photo spec. Practical levels: about {minPx} px on the shorter side, {formats}, around {mb} MB. The checker warns but never fails on these — verify in the seller portal.",
  analyze: "Analyze photo",
  working: "Checking…",
  removePhoto: "Remove photo",
  sampleLink: "Try the sample photo",
  sampleLoading: "Loading sample…",
  sampleError: "The sample photo couldn't load — check your connection and try again.",

  // working stages
  stageRead: "Reading the file…",
  stageMeta: "Reading photo metadata…",
  stagePixels: "Scanning pixels…",
  stageSpecs: "Comparing with {name} rules…",

  // errors
  errorTooLarge: "That file is {mb} MB. The checker reads photos up to 15 MB — compress the photo or ask the seller for a smaller export, then check again.",
  errorNoPhoto: "No photo chosen yet. The checker reads one JPEG, PNG or WebP photo up to 15 MB — choose one, then check again.",
  errorNotImage: "That file isn't a readable photo. Check it opens in your image viewer, and try the original download rather than a chat-app copy.",
  errorDecode: "This browser couldn't read that photo. Re-save it as JPEG or PNG and check again.",
  retry: "Try again",

  // the inspection report
  sheetTitle: "Inspection report",
  sheetIntro: "Each finding carries an uncertainty note — this is evidence for your judgement, not a verdict.",
  verdictClear: "Clear",
  mktTableTitle: "This photo against every supported marketplace",
  colMarketplace: "Marketplace",
  colResult: "Result",
  colDetail: "Detail",
  statusPass: "Pass",
  statusWarn: "Watch",
  statusFail: "Fix",
  statusGuidance: "Guidance",
  mktTableNote:
    "Guidance rows: the platform publishes no official photo spec, so these compare a practical level and can only warn. Verify in the seller portal.",
  toolCtaShort: "Check a photo now",
  legalUpdated: "Last updated",
  aboutClosing: "The checker runs in your browser and asks for nothing but the photo.",
  contactFormTitle: "Write to the owner",
  policyContactLink: "contact form",
  aboutDiagramCaption: "One check reads three things: the file's embedded metadata, its pixels, and the marketplace's photo rules.",
  aboutPassesTitle: "The three passes in one check",
  aboutPassMetadataTitle: "Metadata",
  aboutPassMetadataBody: "Parses the EXIF block a JPEG carries — camera make and model, the software that saved the file, the original capture date.",
  aboutPassPixelsTitle: "Pixels",
  aboutPassPixelsBody: "Runs heuristics for common AI-generated photo traces: uniform white backgrounds, waxy grain-free surfaces, blown-out or too-dark lighting, files under 30 KB.",
  aboutPassRulesTitle: "Marketplace rules",
  aboutPassRulesBody: "Measures the file against the photo specs the selected marketplace publishes — minimum pixels, formats and file size.",
  contactEmailLabel: "Your email",
  contactEmailHint: "For the reply. Nothing else is sent with it.",
  contactMessageLabel: "Your message",
  contactMessageHint: "What you checked, what the result said, and what you expected instead.",
  contactSend: "Send message",
  contactSending: "Sending…",
  contactStatusOk: "Stored. The owner reads the mailbox and answers by email.",
  contactStatusError: "That did not reach the mailbox. Check your connection and send again.",
  policyHelper: "Questions about this page? Write via the",
  policyHelperTool: "or run a check:",
  verdictCaution: "Caution",
  verdictFix: "Fix",
  uncertaintyLabel: "Uncertainty:",
  nextLabel: "Next:",
  recommendLabel: "Recommended next step",
  notCheckedTitle: "What this check does not look at",
  notChecked:
    "The checker reads pixels and file metadata only. It cannot see watermarks, overlaid or garbled text, props, or the scene around the item — those need a human eye. Look at the photo yourself before you trust a listing.",
  notApproval:
    "Passing these checks is not marketplace approval. Photo rules vary by category and change over time; verify the current requirements in the seller portal before you list.",
  summaryFixes: "{n} {word} needed against {name}'s photo rules",
  summaryCautions: "{n} cautions on how the photo was made",
  summaryAllClear: "Meets {name}'s photo rules; nothing here says it is AI-made",
  summaryFixWord: "fix",
  metaFile: "File",
  metaResolution: "Resolution",
  metaSizeLabel: "Size",
  metaPixels: "{w} × {h} px",
  metaSize: "{mb} MB",
  metaFormat: "Format",
  metaMarketplace: "Marketplace",
  sampleBadge: "Sample",
  sampleCredit: "Sample photo — {credit}",
  rulesLastChecked: "Marketplace photo rules last checked {date}.",
  downloadReport: "Download report (.txt)",
  removeButton: "Remove photo",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
