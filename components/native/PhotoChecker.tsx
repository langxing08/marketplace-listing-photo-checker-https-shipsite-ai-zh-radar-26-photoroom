"use client";

// The listing photo checker: the site's tool. Everything runs in the browser —
// the photo never leaves the device. The engine (lib/photo-check.ts) holds the
// marketplace rules, the EXIF reader and the pixel heuristics; this component
// reads the visitor's file, shows the working moment, and renders the findings
// as one inspection report.
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { Field, PrimaryAction, ToolFrame } from "@/components/Layout";
import { formatMessage, formatNumber, type UiStrings } from "@/lib/ui-strings";
import {
  MARKETPLACES,
  RULES_LAST_CHECKED,
  allMarketplaceRows,
  checkPhoto,
  formatFromMime,
  readExif,
  type ExifInfo,
  type MarketplaceId,
  type MarketplaceRow,
  type MarketplaceRules,
  type PixelStats,
  type PhotoReport,
  type RowStatus,
} from "@/lib/photo-check";

const MAX_BYTES = 15 * 1024 * 1024;

type Held = {
  file: File;
  url: string;
  width?: number;
  height?: number;
  bytes?: number;
  mime?: string;
  exif?: ExifInfo;
  stats?: PixelStats;
  report?: PhotoReport;
    rows?: MarketplaceRow[];
    isSample: boolean;
  /** Set when the picked file cannot be checked (oversize, not an image): the file is held so the primary action stays enabled and surfaces the rejection on press. */
  reject?: { code: string; message: string };
};

type RunError = { code: string; message: string };

type Measured = { width: number; height: number; stats: PixelStats };

/** Decode the photo and measure it on a small canvas: brightness, saturation, uniform-white share, edge energy. */
async function measure(file: File): Promise<Measured> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const width = image.naturalWidth;
    const height = image.naturalHeight;
    if (!width || !height) throw new Error("no dimensions");
    const scale = Math.min(1, 512 / Math.max(width, height));
    const cw = Math.max(1, Math.round(width * scale));
    const ch = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("no 2d context");
    ctx.drawImage(image, 0, 0, cw, ch);
    const data = ctx.getImageData(0, 0, cw, ch).data;
    const lum = (i: number) => 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    let lumSum = 0;
    let satSum = 0;
    let whiteCount = 0;
    let edgeSum = 0;
    let samples = 0;
    let alphaCount = 0;
    for (let y = 0; y < ch; y += 2) {
      for (let x = 0; x < cw; x += 2) {
        const i = (y * cw + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        if (data[i + 3] < 250) alphaCount += 1;
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        lumSum += lum(i);
        satSum += max === 0 ? 0 : (max - min) / max;
        if (min >= 254) whiteCount += 1;
        if (x + 4 < cw) edgeSum += Math.abs(lum(i) - lum(i + 16));
        if (y + 2 < ch) edgeSum += Math.abs(lum(i) - lum(i + cw * 8));
        samples += 1;
      }
    }
    if (!samples) throw new Error("empty frame");
    return {
      width,
      height,
      stats: {
        brightness: lumSum / samples,
        saturation: satSum / samples,
        exactWhiteRatio: whiteCount / samples,
        edgeEnergy: edgeSum / samples,
        samples,
        hasAlpha: alphaCount / samples > 0.005,
      },
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** The plain-text report a visitor downloads: the facts, the findings and the full 13-marketplace table. */
function buildReportText(held: Held & { report: PhotoReport }): string {
  const r = held.report;
  const lines: string[] = [
    "Marketplace Listing Photo Checker — inspection report",
    `Marketplace photo rules last checked ${RULES_LAST_CHECKED}.`,
    "",
    `Photo: ${held.file.name}`,
    `Resolution: ${held.width ?? "?"} x ${held.height ?? "?"} px`,
    `File size: ${((held.bytes ?? 0) / 1048576).toFixed(2)} MB`,
    `Format: ${formatFromMime(held.mime ?? "")}`,
    `Checked against: ${r.marketplace.name} (min ${r.marketplace.minPx} px, max ${r.marketplace.maxMB} MB)`,
    "",
    "Findings:",
  ];
  r.findings.forEach((finding, index) => {
    lines.push(`${index + 1}. [${finding.kind.toUpperCase()}] ${finding.title}`);
    lines.push(`   ${finding.detail}`);
    lines.push(`   Note: ${finding.uncertainty}`);
    if (finding.action) lines.push(`   Action: ${finding.action}`);
  });
  if (held.rows && held.rows.length > 0) {
    lines.push("", "All marketplaces:");
    for (const row of held.rows) lines.push(`${row.name}: ${row.status.toUpperCase()} — ${row.detail}`);
  }
  lines.push("", `Recommendation: ${r.recommendation}`, "");
  return lines.join("\n");
}

export default function PhotoChecker({ t, sampleCredit }: { t: UiStrings; sampleCredit: string }) {
  const [marketplace, setMarketplace] = useState<MarketplaceId>("etsy");
  const [phase, setPhase] = useState<"idle" | "working" | "done" | "error">("idle");
  const [held, setHeld] = useState<Held | null>(null);
  const [error, setError] = useState<RunError | null>(null);
  const [stage, setStage] = useState<{ label: string; value: number }>({ label: "", value: 0 });
  const [dragging, setDragging] = useState(false);
  const [sampleLoading, setSampleLoading] = useState(false);
  const [reportUrl, setReportUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const urlRef = useRef<string | null>(null);
  const reportUrlRef = useRef<string | null>(null);

  const rules: MarketplaceRules = MARKETPLACES.find((m) => m.id === marketplace) ?? MARKETPLACES[1];

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  // The downloadable report blob: rebuilt whenever the held photo or its report
  // changes, revoked whenever it goes away and on unmount.
  useEffect(() => {
    if (held?.report && phase !== "error") {
      const blob = new Blob([buildReportText(held as Held & { report: PhotoReport })], {
        type: "text/plain;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      if (reportUrlRef.current) URL.revokeObjectURL(reportUrlRef.current);
      reportUrlRef.current = url;
      setReportUrl(url);
    } else {
      if (reportUrlRef.current) URL.revokeObjectURL(reportUrlRef.current);
      reportUrlRef.current = null;
      setReportUrl(null);
    }
  }, [held, phase]);

  const tick = (label: string, value: number) =>
    new Promise<void>((resolve) => {
      setStage({ label, value });
      setTimeout(resolve, 170);
    });

  const runCheck = async (next: { file: File; url: string }, mkt: MarketplaceRules, isSample: boolean) => {
    setPhase("working");
    setError(null);
    try {
      await tick(formatMessage(t.stageRead, {}), 12);
      const header = await next.file.slice(0, 300_000).arrayBuffer();
      await tick(formatMessage(t.stageMeta, {}), 34);
      const exif = readExif(header);
      const measured = await measure(next.file);
      await tick(formatMessage(t.stagePixels, {}), 68);
      await tick(formatMessage(t.stageSpecs, { name: mkt.name }), 88);
      const facts = {
        width: measured.width,
        height: measured.height,
        bytes: next.file.size,
        mime: next.file.type,
        exif,
        stats: measured.stats,
      };
      const report = checkPhoto(facts, mkt);
      const rows = allMarketplaceRows(facts);
      if (urlRef.current && urlRef.current !== next.url) URL.revokeObjectURL(urlRef.current);
      urlRef.current = next.url;
      setHeld({
        file: next.file,
        url: next.url,
        width: measured.width,
        height: measured.height,
        bytes: next.file.size,
        mime: next.file.type,
        exif,
        stats: measured.stats,
        report,
        rows,
        isSample,
      });
      setStage({ label: "", value: 100 });
      setPhase("done");
    } catch {
      setStage({ label: "", value: 0 });
      setError({ code: "decode_failed", message: t.errorDecode });
      setPhase("error");
    }
  };

  const onPick = (file?: File | null) => {
    if (!file) return;
    const reject =
      file.size > MAX_BYTES
        ? { code: "too_large", message: formatMessage(t.errorTooLarge, { mb: (file.size / 1048576).toFixed(1) }) }
        : !file.type.startsWith("image/")
          ? { code: "unsupported_format", message: t.errorNotImage }
          : null;
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    setError(null);
    setStage({ label: "", value: 0 });
    if (reject) {
      const url = URL.createObjectURL(file);
      setHeld({ file, url, isSample: false, reject });
      setPhase("idle");
      return;
    }
    const url = URL.createObjectURL(file);
    void runCheck({ file, url }, rules, false);
  };

  const onMarketplace = (event: ChangeEvent<HTMLSelectElement>) => {
    const id = event.target.value as MarketplaceId;
    setMarketplace(id);
    const nextRules = MARKETPLACES.find((m) => m.id === id);
    if (!nextRules) return;
    setHeld((current) => {
      if (
        !current ||
        current.reject ||
        current.width == null ||
        current.height == null ||
        current.bytes == null ||
        current.mime == null ||
        !current.exif ||
        !current.stats
      ) {
        return current;
      }
      const facts = {
        width: current.width,
        height: current.height,
        bytes: current.bytes,
        mime: current.mime,
        exif: current.exif,
        stats: current.stats,
      };
      return { ...current, report: checkPhoto(facts, nextRules), rows: allMarketplaceRows(facts) };
    });
  };

  const removePhoto = () => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    setHeld(null);
    setPhase("idle");
    setError(null);
    setStage({ label: "", value: 0 });
    if (fileRef.current) fileRef.current.value = "";
  };

  const loadSample = async () => {
    setSampleLoading(true);
    try {
      const response = await fetch("/samples/listing-photo.jpg");
      if (!response.ok) throw new Error(String(response.status));
      const blob = await response.blob();
      const file = new File([blob], "sample-listing-photo.jpg", { type: blob.type || "image/jpeg" });
      const url = URL.createObjectURL(file);
      await runCheck({ file, url }, rules, true);
    } catch {
      setError({ code: "sample_unavailable", message: t.sampleError });
      setPhase("error");
    } finally {
      setSampleLoading(false);
    }
  };

  const onDragOver = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setDragging(true);
  };
  const onDragLeave = () => setDragging(false);
  const onDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setDragging(false);
    onPick(event.dataTransfer.files?.[0] ?? null);
  };

  const onPrimary = () => {
    if (phase === "working") return;
    if (!held) {
      setError({ code: "no_photo", message: t.errorNoPhoto });
      setPhase("error");
      return;
    }
    if (held.reject) {
      setError(held.reject);
      setPhase("error");
      return;
    }
    void runCheck({ file: held.file, url: held.url }, rules, held.isSample);
  };

  const report = held?.report;
  const verdictLine = report
    ? report.fixes > 0
      ? formatMessage(t.summaryFixes, {
          n: formatNumber(report.fixes, "en"),
          word: t.summaryFixWord + (report.fixes === 1 ? "" : "s"),
          name: report.marketplace.name,
        })
      : report.cautions > 0
        ? formatMessage(t.summaryCautions, { n: formatNumber(report.cautions, "en") })
        : formatMessage(t.summaryAllClear, { name: report.marketplace.name })
    : "";

  const statusLabel = (status: RowStatus): string =>
    status === "pass"
      ? t.statusPass
      : status === "warn"
        ? t.statusWarn
        : status === "guidance"
          ? t.statusGuidance
          : t.statusFail;

  return (
    <div
      data-capability="listing-photo-check"
      data-operation="check"
      data-state={phase === "working" ? "working" : phase === "done" ? "success" : phase === "error" ? "error" : "idle"}
    >
      <ToolFrame
        id="checker"
      label={t.toolLabel}
      state={phase === "working" ? "working" : phase === "done" ? "success" : phase === "error" ? "error" : "idle"}
      error={phase === "error" ? (error?.code ?? "error") : undefined}
      input={
        <>
          <Field label={t.marketplaceLabel} htmlFor="pc-market">
            <select
              id="pc-market"
              className="pc-select"
              data-tool-input="marketplace"
              value={marketplace}
              onChange={onMarketplace}
            >
              {MARKETPLACES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </Field>
          <p className="pc-specline">
            {formatMessage(rules.minPxGuidance && rules.maxMBGuidance ? t.specLineGuidance : t.specLine, {
              name: rules.name,
              minPx: formatNumber(rules.minPx, "en"),
              formats: rules.formats.join(", "),
              mb: String(rules.maxMB),
            })}
          </p>
          <label
            className="ss-drop pc-drop"
            data-over={dragging ? "" : undefined}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
          >
              <input
                ref={fileRef}
                className="pc-file-input"
                type="file"
                accept="image/*"
                data-tool-input="photo"
                onChange={(event) => onPick(event.target.files?.[0])}
                aria-label={t.choosePhoto}
              />
              <div className="pc-drop-inner">
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 16V4m0 0L7 9m5-5 5 5" />
                  <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
                </svg>
                <strong>{t.dropTitle}</strong>
                <span>{t.dropHint}</span>
                {held ? (
                  <span className="pc-held">
                    {held.file.name}
                    <button
                      type="button"
                      className="pc-retry pc-remove"
                      onClick={(event) => {
                        event.preventDefault();
                        removePhoto();
                      }}
                    >
                      {t.removePhoto}
                    </button>
                  </span>
                ) : null}
                <button
                  type="button"
                  className="pc-choose"
                  onClick={(event) => {
                    event.preventDefault();
                    fileRef.current?.click();
                  }}
                >
                  {t.choosePhoto}
                </button>
              </div>
          </label>
          <p className="pc-sample">
            <button
              type="button"
              className="pc-sample-link"
              data-shipsite-sample
              onClick={() => void loadSample()}
              disabled={sampleLoading || phase === "working"}
            >
              {sampleLoading ? t.sampleLoading : t.sampleLink}
            </button>
          </p>
          {phase === "error" && error ? (
            <p className="pc-error" role="alert" data-tool-output>
              {error.message}{" "}
              <button
                type="button"
                className="pc-retry"
                onClick={() => {
                  if (held) void runCheck({ file: held.file, url: held.url }, rules, held.isSample);
                  else fileRef.current?.focus();
                }}
              >
                {t.retry}
              </button>
            </p>
          ) : null}
          <div className="capability-actions pc-actions">
            <PrimaryAction className="primary" onClick={onPrimary}>
              {phase === "working" ? t.working : t.analyze}
            </PrimaryAction>
            {phase === "working" ? (
              <div className="pc-progress">
                <p>{stage.label}</p>
                <div
                  className="pc-progress-track"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={stage.value}
                  aria-label={t.working}
                >
                  <div className="pc-progress-fill" style={{ width: `${stage.value}%` }} />
                </div>
              </div>
            ) : null}
          </div>
          <p className="pc-checked">
            {formatMessage(t.rulesLastChecked, { date: RULES_LAST_CHECKED })}
          </p>
        </>
      }
      result={held && report && phase !== "error" ? (
        <article className="pc-sheet" data-tool-output aria-label={t.sheetTitle}>
          <header className="pc-sheet-head">
            <div>
              <p className="pc-sheet-kicker">{held.isSample ? `${t.sampleBadge} · ${t.sheetTitle}` : t.sheetTitle}</p>
              <p className="pc-sheet-verdict">{verdictLine}</p>
            </div>
            <img className="pc-thumb" src={held.url} alt="" width={84} height={84} />
          </header>
          <p className="pc-sheet-note">{t.sheetIntro}</p>
          {reportUrl ? (
            <p className="pc-download">
              <a
                className="pc-download-link"
                href={reportUrl}
                download="listing-photo-report.txt"
                data-shipsite-export="txt"
              >
                {t.downloadReport}
              </a>
            </p>
          ) : null}
          <dl className="pc-meta">
            <div>
              <dt>{t.metaFile}</dt>
              <dd>{held.file.name}</dd>
            </div>
            <div>
              <dt>{t.metaResolution}</dt>
              <dd>{formatMessage(t.metaPixels, { w: formatNumber(held.width ?? 0, "en"), h: formatNumber(held.height ?? 0, "en") })}</dd>
            </div>
            <div>
              <dt>{t.metaSizeLabel}</dt>
              <dd>{formatMessage(t.metaSize, { mb: ((held.bytes ?? 0) / 1048576).toFixed(2) })}</dd>
            </div>
            <div>
              <dt>{t.metaFormat}</dt>
              <dd>{formatFromMime(held.mime ?? "")}</dd>
            </div>
            <div>
              <dt>{t.metaMarketplace}</dt>
              <dd>{report.marketplace.name}</dd>
            </div>
          </dl>
          {held.rows && held.rows.length > 0 ? (
            <section className="pc-mkt" aria-label={t.mktTableTitle}>
              <h3 className="pc-mkt-title">{t.mktTableTitle}</h3>
              <table className="pc-mkt-table">
                <thead>
                  <tr>
                    <th scope="col">{t.colMarketplace}</th>
                    <th scope="col">{t.colResult}</th>
                    <th scope="col">{t.colDetail}</th>
                  </tr>
                </thead>
                <tbody>
                  {held.rows.map((row) => (
                    <tr key={row.id} data-row={row.status}>
                      <th scope="row">{row.name}</th>
                      <td>
                        <span
                          className="verdict-chip"
                          data-verdict={
                            row.status === "pass"
                              ? "clear"
                              : row.status === "warn"
                                ? "caution"
                                : row.status === "guidance"
                                  ? "guidance"
                                  : "fix"
                          }
                        >
                          {statusLabel(row.status)}
                        </span>
                      </td>
                      <td>{row.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="pc-mkt-note">{t.mktTableNote}</p>
            </section>
          ) : null}
          <ol className="pc-findings">
            {report.findings.map((finding, index) => (
              <li key={index} className="pc-finding" data-kind={finding.kind}>
                <span
                  className="verdict-chip"
                  data-verdict={finding.kind === "ok" ? "clear" : finding.kind === "warn" ? "caution" : "fix"}
                >
                  {finding.kind === "ok" ? t.verdictClear : finding.kind === "warn" ? t.verdictCaution : t.verdictFix}
                </span>
                <div className="pc-finding-body">
                  <strong>{finding.title}</strong>
                  <p>{finding.detail}</p>
                  <p className="pc-finding-uncertainty">
                    <span>{t.uncertaintyLabel}</span> {finding.uncertainty}
                  </p>
                  {finding.action ? (
                    <p className="pc-finding-action">
                      <span>{t.nextLabel}</span> {finding.action}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
          <div className="pc-recommend">
            <strong>{t.recommendLabel}</strong>
            <p>{report.recommendation}</p>
          </div>
          <section className="pc-notchecked">
            <h3>{t.notCheckedTitle}</h3>
            <p>{t.notChecked}</p>
            <p className="pc-mkt-note">{t.notApproval}</p>
          </section>
          {held.isSample ? (
            <p className="pc-sample-credit">{formatMessage(t.sampleCredit, { credit: sampleCredit })}</p>
          ) : null}
        </article>
      ) : null}
    />
    </div>
  );
}
