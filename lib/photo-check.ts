// The listing photo checker's engine: marketplace photo rules, a minimal EXIF
// reader and pixel heuristics. Pure and client-safe — no fs, no DOM — so the
// React tool (components/native/PhotoChecker.tsx) reads the file and the
// canvas in the browser, then calls checkPhoto() with plain facts, and the
// measurement scripts under checks/ can recompute findings in Node.

export type Severity = "ok" | "warn" | "fail";

export type Finding = {
  kind: Severity;
  title: string;
  detail: string;
  uncertainty: string;
  action?: string;
};

export type MarketplaceId = "ebay" | "etsy" | "facebook" | "amazon";

export type MarketplaceRules = {
  id: MarketplaceId;
  name: string;
  /** Minimum resolution in px on the shorter side. */
  minPx: number;
  /** Maximum file size in MB the listing page accepts. */
  maxMB: number;
  formats: string[];
};

export const MARKETPLACES: MarketplaceRules[] = [
  { id: "ebay", name: "eBay", minPx: 500, maxMB: 7, formats: ["JPEG", "PNG"] },
  { id: "etsy", name: "Etsy", minPx: 2000, maxMB: 1, formats: ["JPEG", "PNG", "GIF"] },
  { id: "facebook", name: "Facebook Marketplace", minPx: 500, maxMB: 4, formats: ["JPEG", "PNG"] },
  { id: "amazon", name: "Amazon", minPx: 1000, maxMB: 10, formats: ["JPEG", "PNG", "TIFF"] },
];

export type ExifInfo = {
  present: boolean;
  software?: string;
  camera?: string;
  dateOriginal?: string;
};

export type PixelStats = {
  /** Mean luminance 0–255. */
  brightness: number;
  /** Mean saturation 0–1. */
  saturation: number;
  /** Fraction of sampled pixels at (near-)exact white. */
  exactWhiteRatio: number;
  /** Mean neighbour-difference of luminance 0–255 (texture/edge energy). */
  edgeEnergy: number;
  /** How many pixels the stats sampled. */
  samples: number;
};

export type PhotoFacts = {
  width: number;
  height: number;
  bytes: number;
  mime: string;
  exif: ExifInfo;
  stats: PixelStats;
};

export type PhotoReport = {
  findings: Finding[];
  clears: number;
  cautions: number;
  fixes: number;
  recommendation: string;
  marketplace: MarketplaceRules;
};

const GENERATION_TOOLS = /midjourney|dall|stable[\s-]?diffusion|firefly|imagen|flux|sora|grok|nano[\s-]?banana|leonardo|ideogram|gpt|gemini/i;
const EDITOR_TOOLS = /photoshop|lightroom|gimp|affinity|snapseed|picsart|canva|fotor|pixlr|photopea|photoroom|remove\.bg|meitu|b612/i;

const MIME_NAMES: Record<string, string> = {
  jpeg: "JPEG",
  jpg: "JPEG",
  png: "PNG",
  webp: "WEBP",
  gif: "GIF",
  tiff: "TIFF",
  heic: "HEIC",
  avif: "AVIF",
};

export function formatFromMime(mime: string): string {
  const sub = (mime.split("/")[1] ?? "").toLowerCase();
  return MIME_NAMES[sub] ?? (sub ? sub.toUpperCase() : "UNKNOWN");
}

function joinFormats(formats: string[]): string {
  if (formats.length <= 1) return formats[0] ?? "";
  return `${formats.slice(0, -1).join(", ")} or ${formats[formats.length - 1]}`;
}

/** Read the EXIF block a JPEG carries (camera make/model, software, original
 *  date). PNG and WebP screenshots carry none of this — the tool reports that
 *  honestly rather than pretending to look. */
export function readExif(bytes: ArrayBuffer): ExifInfo {
  const none: ExifInfo = { present: false };
  try {
    const view = new DataView(bytes);
    if (bytes.byteLength < 12 || view.getUint16(0) !== 0xffd8) return none; // only JPEG carries the EXIF this reads
    let offset = 2;
    while (offset + 4 <= bytes.byteLength) {
      if (view.getUint8(offset) !== 0xff) break;
      const marker = view.getUint8(offset + 1);
      if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
        offset += 2;
        continue;
      }
      if (marker === 0xda) break; // start of scan — compressed data follows
      const size = view.getUint16(offset + 2);
      if (marker === 0xe1 && offset + 10 <= bytes.byteLength && view.getUint32(offset + 4) === 0x45786966 && view.getUint16(offset + 8) === 0) {
        return parseTiff(view, offset + 10);
      }
      offset += 2 + size;
    }
  } catch {
    return none;
  }
  return none;
}

function parseTiff(view: DataView, base: number): ExifInfo {
  try {
    const little = view.getUint16(base) === 0x4949;
    const u16 = (p: number) => view.getUint16(p, little);
    const u32 = (p: number) => view.getUint32(p, little);
    const out: ExifInfo = { present: true };
    let exifIfd = 0;
    const readIfd = (start: number, pass: number) => {
      const count = u16(start);
      for (let i = 0; i < count; i += 1) {
        const entry = start + 2 + i * 12;
        if (entry + 12 > view.byteLength) return;
        const tag = u16(entry);
        const type = u16(entry + 2);
        const num = u32(entry + 4);
        if (type !== 2) {
          // Only ASCII strings matter here; the ExifIFD pointer is LONG.
          if (pass === 0 && tag === 0x8769) exifIfd = base + u32(entry + 8);
          continue;
        }
        const valueOffset = num <= 4 ? entry + 8 : base + u32(entry + 8);
        let text = "";
        for (let c = 0; c < num - 1 && valueOffset + c < view.byteLength; c += 1) {
          const code = view.getUint8(valueOffset + c);
          if (code === 0) break;
          text += String.fromCharCode(code);
        }
        text = text.trim();
        if (!text) continue;
        if (pass === 0 && tag === 0x010f) out.camera = text;
        else if (pass === 0 && tag === 0x0110) out.camera = out.camera ? `${out.camera} ${text}` : text;
        else if (pass === 1 && tag === 0x0131) out.software = text;
        else if (pass === 1 && tag === 0x9003) out.dateOriginal = text;
      }
    };
    readIfd(base + u32(base + 4), 0);
    if (exifIfd) readIfd(exifIfd, 1);
    return out;
  } catch {
    return { present: false };
  }
}

const NO_EXIF_UNCERTAINTY =
  "Marketplaces, chat apps and screenshot tools strip EXIF when a photo is copied, so absence alone proves nothing about how the photo was made.";

export function checkPhoto(facts: PhotoFacts, rules: MarketplaceRules): PhotoReport {
  const findings: Finding[] = [];
  const format = formatFromMime(facts.mime);
  const mb = facts.bytes / (1024 * 1024);
  const minSide = Math.min(facts.width, facts.height);

  // 1. Metadata: what wrote the file.
  if (!facts.exif.present) {
    findings.push({
      kind: "ok",
      title: "No EXIF metadata found",
      detail: "The file carries no camera block: no camera model, no editing software, no capture date. Screenshots, downloads from messaging apps and most marketplace re-encodes look exactly like this.",
      uncertainty: NO_EXIF_UNCERTAINTY,
      action: "No action needed — judge the photo on the pixel checks below.",
    });
  } else if (facts.exif.software && GENERATION_TOOLS.test(facts.exif.software)) {
    findings.push({
      kind: "warn",
      title: `Software tag names a generation tool (${facts.exif.software})`,
      detail: "The photo's own metadata says it was written by AI-image software, not by a camera. That is the clearest signal this check can give.",
      uncertainty: "Software tags are plain text anyone can write or strip, and exports often lose them. Treat this as one strong clue, not proof.",
      action: "Ask the seller when and where the photo was taken.",
    });
  } else if (facts.exif.software && EDITOR_TOOLS.test(facts.exif.software)) {
    findings.push({
      kind: "warn",
      title: `Editing software left a trace (${facts.exif.software})`,
      detail: "Metadata shows editing software saved this file. Retouching a product photo is normal; tools that erase backgrounds or objects are also in this list.",
      uncertainty: "Sellers legitimately tidy photos, and some marketplace apps re-save uploads through an editor themselves.",
      action: "Zoom into the background and edges for erase marks.",
    });
  } else {
    const camera = facts.exif.camera ? `Camera data present (${facts.exif.camera})` : "EXIF metadata present";
    findings.push({
      kind: "ok",
      title: camera,
      detail: facts.exif.dateOriginal
        ? `The file carries a capture date of ${facts.exif.dateOriginal}${facts.exif.software ? `, saved by ${facts.exif.software}` : ""}.`
        : `${facts.exif.software ? `Saved by ${facts.exif.software}` : "The file carries camera metadata"}${facts.exif.dateOriginal ? "" : ", though no capture date."}`,
      uncertainty: "EXIF is easy to fabricate and easy to lose. Camera data shows the file came from a camera-shaped source, not that the photo shows the item.",
      action: undefined,
    });
  }

  // 2. Pixel heuristics: what the image itself looks like.
  const white = Math.round(facts.stats.exactWhiteRatio * 100);
  if (facts.stats.exactWhiteRatio > 0.28 && facts.stats.samples > 2000) {
    findings.push({
      kind: "warn",
      title: `${white}% of the photo is one perfectly uniform white`,
      detail: "AI-generated product shots and clean 3D renders fill the background with exactly the same white everywhere. A camera always leaves faint sensor noise, even on a white studio sweep.",
      uncertainty: "Listings shot on white paper or acrylic can score this too, and strong JPEG compression flattens noise.",
      action: "Compare with the seller's other photos — generated sets often share one background.",
    });
  }
  if (facts.stats.edgeEnergy < 3 && facts.stats.samples > 2000) {
    findings.push({
      kind: "warn",
      title: "Textures are unusually smooth",
      detail: "Across the photo, neighbouring pixels differ less than a camera usually records. Generated and heavily upscaled photos paint smooth, waxy textures where fabric, leather or metal should show grain.",
      uncertainty: "Denoise tools, beauty filters and heavy compression smooth real photos the same way.",
      action: "Zoom into edges and printed text — generated photos smear small details.",
    });
  }
  if (facts.stats.brightness > 246 && facts.stats.samples > 2000) {
    findings.push({
      kind: "warn",
      title: "Highlights blown across most of the frame",
      detail: `Average brightness is ${Math.round(facts.stats.brightness)} of 255. Over-bright, flat lighting hides the surfaces a real photo would show.`,
      uncertainty: "Bright studio lighting does this on purpose for some categories.",
      action: "Ask for one photo in normal room light.",
    });
  } else if (facts.stats.brightness < 24 && facts.stats.samples > 2000) {
    findings.push({
      kind: "warn",
      title: "Very dark photo — the checks read less",
      detail: `Average brightness is ${Math.round(facts.stats.brightness)} of 255, so the pixel checks have little to work with.`,
      uncertainty: "A dark photo is not a fake photo; it is just thin evidence.",
      action: "Ask for one photo in daylight.",
    });
  }
  if (facts.bytes < 30_000) {
    findings.push({
      kind: "warn",
      title: "Very small file",
      detail: "Under 30 KB usually means a screenshot, a thumbnail or a hard re-compress, so every check above has less to read.",
      uncertainty: "Simple graphics compress to almost nothing legitimately.",
      action: "Ask the seller for the original photo file.",
    });
  }

  // 3. The marketplace's own photo rules.
  if (!rules.formats.includes(format)) {
    findings.push({
      kind: "fail",
      title: `${format} is not on ${rules.name}'s accepted list`,
      detail: `${rules.name} lists ${joinFormats(rules.formats)} for listing photos. The upload page will reject this file or re-encode it heavily.`,
      uncertainty: "Marketplaces adjust specs quietly; JPEG has always passed.",
      action: "Convert to JPEG before listing or forwarding the photo.",
    });
  } else {
    findings.push({
      kind: "ok",
      title: `${format} is accepted by ${rules.name}`,
      detail: `${rules.name} lists ${joinFormats(rules.formats)} for listing photos, and this file is ${format}.`,
      uncertainty: "If an upload ever fails anyway, export as JPEG and try again.",
    });
  }
  if (mb > rules.maxMB) {
    findings.push({
      kind: "fail",
      title: `${mb.toFixed(1)} MB is over ${rules.name}'s ${rules.maxMB} MB cap`,
      detail: `${rules.name} accepts listing photos up to ${rules.maxMB} MB. Larger files get rejected at upload or compressed hard, which can erase the metadata the checks above read.`,
      uncertainty: "The cap is the listing page's limit, not a quality judgement.",
      action: "Compress to JPEG at about 90% quality — that keeps detail while fitting the cap.",
    });
  } else {
    findings.push({
      kind: "ok",
      title: `File size fits ${rules.name} (${mb.toFixed(2)} MB of ${rules.maxMB} MB)`,
      detail: `${rules.name} accepts listing photos up to ${rules.maxMB} MB.`,
      uncertainty: "Very small files carry less evidence, whatever the cap allows.",
    });
  }
  if (minSide < rules.minPx) {
    findings.push({
      kind: "fail",
      title: `Resolution ${facts.width}×${facts.height} is below ${rules.name}'s ${rules.minPx} px minimum`,
      detail: `${rules.name} wants listing photos at least ${rules.minPx} px on the shorter side. At ${minSide} px this one will look soft on the listing page and may be rejected.`,
      uncertainty: "Cropped screenshots of real photos land here too — the number proves the file, not the photo.",
      action: "Ask the seller for the original, full-size photo.",
    });
  } else {
    findings.push({
      kind: "ok",
      title: `Resolution clears ${rules.name}'s ${rules.minPx} px minimum (${facts.width}×${facts.height})`,
      detail: `${rules.name} asks for at least ${rules.minPx} px on the shorter side; this photo has ${minSide} px.`,
      uncertainty: "A big canvas can still hold a small, upscaled photo — the smooth-texture check above catches that.",
    });
  }

  const clears = findings.filter((f) => f.kind === "ok").length;
  const cautions = findings.filter((f) => f.kind === "warn").length;
  const fixes = findings.filter((f) => f.kind === "fail").length;
  return { findings, clears, cautions, fixes, recommendation: recommend(findings, rules), marketplace: rules };
}

function recommend(findings: Finding[], rules: MarketplaceRules): string {
  if (findings.some((f) => f.kind === "fail")) {
    return `Ask the seller for the original, full-size photo in ${joinFormats(rules.formats)} — the copy you have can't be judged fairly against ${rules.name}'s photo rules.`;
  }
  if (findings.some((f) => f.kind === "warn")) {
    return "Ask the seller for one more photo of the same item — a different angle, taken today. A real seller produces one easily; generated photos usually can't keep the item consistent between angles.";
  }
  return "Nothing here says the photo is AI-made — and nothing proves it isn't. If the price is high, ask the seller for a dated photo of the item beside a handwritten note with your name on it.";
}
