// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
export const recipeStyles: string = `
:root{
  --background:#eef1ea;
  --surface:#ffffff;
  --surface-alt:#e3e9e0;
  --text:#1c2b23;
  --text-soft:#46564c;
  --text-muted:#5b6b60;
  --accent:#1e5a3c;
  --accent-strong:#174832;
  --on-accent:#ffffff;
  --accent-soft:#e2ece6;
  --accent-line:#b9cdbf;
  --caution:#9a6a00;
  --caution-ink:#7a5200;
  --caution-soft:#f4e8cb;
  --bad:#a13527;
  --bad-ink:#7d2d1f;
  --bad-soft:#f6dcd8;
  --line:#c9d2c6;
  --control-line:#7f9284;
  --radius:10px;
  --radius-large:16px;
  --font-display:'Piazzolla',Georgia,serif;
  --font-body:'Public Sans',system-ui,sans-serif;
}
html{scroll-behavior:smooth}
body{background:var(--background);color:var(--text);font-family:var(--font-body);line-height:1.65}
h1,h2,h3{font-family:var(--font-display);font-weight:600;letter-spacing:-0.01em;line-height:1.2}
a{color:var(--accent)}
:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
@media (prefers-reduced-motion:reduce){
  html{scroll-behavior:auto}
  *{animation:none!important;transition:none!important}
}

/* Skip link: off-screen until focused */
.ss-skip{position:absolute;left:16px;top:-64px;z-index:60;padding:10px 16px;background:var(--surface);border:2px solid var(--accent);border-radius:var(--radius);font-weight:600;text-decoration:none;transition:top .15s ease-out}
.ss-skip:focus{top:12px}

/* Verdict chips: the checker's stamps, reused by the page's guidance cards */
.verdict-chip{display:inline-flex;align-items:center;min-height:24px;padding:0 10px;border-radius:999px;font-size:13px;font-weight:600;white-space:nowrap}
.verdict-chip[data-verdict="clear"]{background:var(--accent);color:var(--on-accent)}
.verdict-chip[data-verdict="caution"]{background:var(--caution-soft);color:var(--caution-ink)}
.verdict-chip[data-verdict="fix"]{background:var(--bad-soft);color:var(--bad-ink)}

/* The checker's controls */
.pc-specline{margin:.4rem 0 0;font-size:var(--step--1,.9rem);color:var(--text-soft)}
.pc-select-wrap{position:relative}
.pc-select{appearance:none;-webkit-appearance:none;width:100%;min-height:48px;padding:0 42px 0 14px;border:1px solid var(--control-line);border-radius:var(--radius);background:var(--surface) url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='9' viewBox='0 0 14 9'%3E%3Cpath d='M1 1l6 6 6-6' fill='none' stroke='%231e5a3c' stroke-width='2'/%3E%3C/svg%3E") no-repeat right 14px center/14px 9px;font:inherit;color:var(--text);cursor:pointer}
.pc-select:hover{border-color:var(--accent)}
.pc-select:active{background-color:var(--accent-soft)}
.pc-file-input{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.pc-drop-inner{display:grid;gap:.3rem;justify-items:center;color:var(--text-soft);padding:.5rem}
.pc-drop-inner svg{width:34px;height:34px;color:var(--accent)}
.pc-drop-inner strong{font-size:1.05rem;color:var(--text)}
.pc-drop-inner span{font-size:.92rem}
.pc-held{margin-top:.35rem;font-size:.88rem;color:var(--text-soft);background:var(--surface-alt);border-radius:999px;padding:3px 12px;max-width:100%;overflow-wrap:anywhere}
.pc-actions{display:flex;flex-direction:column;gap:.4rem;margin-top:1.1rem}
.pc-ctas{display:flex;flex-wrap:wrap;gap:.6rem;margin-top:1rem}
.pc-held .pc-remove{margin-left:.35rem}
.pc-error{margin:.9rem 0 0;padding:.8rem 1rem;border:1px solid var(--bad);border-radius:var(--radius);background:var(--bad-soft);color:var(--bad-ink);font-size:.95rem}
/* The run button before a photo is chosen: the kit's own not-ready look, kept without aria-disabled so a press still answers. */
.pc-notready{opacity:.55;cursor:not-allowed}
.pc-notready:hover,.pc-notready:active{filter:none}
.ss-primary{transition:filter .15s ease}
.ss-primary:hover{filter:brightness(1.07)}
.ss-primary:active{filter:brightness(.9)}
.pc-retry{background:none;border:0;padding:2px 0;font:inherit;font-weight:600;color:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer;min-height:24px}
.pc-sample{margin:1rem 0 0;text-align:center}
.pc-sample-link{background:none;border:0;padding:8px 4px;font:inherit;font-size:.95rem;color:var(--accent);text-decoration:underline;text-underline-offset:3px;cursor:pointer;min-height:36px}
.pc-sample-link:hover{color:var(--accent-strong)}
.pc-sample-link:disabled{color:var(--text-soft);cursor:default;text-decoration:none}

/* The working moment */
.pc-progress{display:grid;gap:.45rem}
.pc-progress p{margin:0;font-size:.95rem;color:var(--text-soft)}
.pc-progress-track{height:8px;border-radius:999px;background:var(--surface-alt);border:1px solid var(--control-line);overflow:hidden}
.pc-progress-fill{height:100%;background:var(--accent);border-radius:999px;transition:width .25s ease-out}

/* The inspection report: the page's one rich moment */
.pc-sheet{display:grid;gap:.7rem;padding:1rem;border:1px solid var(--control-line);border-radius:var(--radius-large);background:var(--surface);animation:pc-in .3s ease-out both}
 [data-capability="listing-photo-check"][data-state="success"] .ss-drop{min-height:17rem}
@keyframes pc-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.pc-sheet-head{display:flex;gap:1rem;align-items:flex-start;justify-content:space-between}
.pc-sheet-kicker{margin:0;font-weight:600;color:var(--text-soft);font-size:.92rem}
.pc-sheet-verdict{margin:.2rem 0 0;font-family:var(--font-display);font-size:1.3rem;line-height:1.25;font-weight:600}
.pc-thumb{width:84px;height:84px;object-fit:cover;border-radius:var(--radius);border:1px solid var(--control-line);flex:none}
.pc-sheet-note{margin:0;font-size:.92rem;color:var(--text-soft)}
.pc-meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:.35rem .9rem;margin:0;padding:.55rem .9rem;background:var(--surface-alt);border-radius:var(--radius)}
.pc-meta>div{display:flex;gap:.5rem;align-items:baseline;min-width:0}
.pc-meta dt{font-size:.85rem;color:var(--text-soft);flex:none}
.pc-meta dd{margin:0;font-weight:600;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.pc-findings{list-style:none;display:grid;gap:.6rem;margin:0;padding:0 .35rem 0 0;max-height:12.5rem;overflow-y:auto;scrollbar-width:thin}
.pc-finding{display:flex;gap:.8rem;align-items:flex-start;padding:.9rem 1rem;background:var(--surface-alt);border-radius:var(--radius)}
.pc-finding .verdict-chip{flex:none;margin-top:2px}
.pc-finding-body{display:grid;gap:.3rem;min-width:0}
.pc-finding-body strong{font-size:1rem}
.pc-finding-body p{margin:0;font-size:.95rem;color:var(--text-soft)}
.pc-finding-uncertainty span,.pc-finding-action span{font-weight:700;color:var(--text)}
.pc-recommend{display:grid;gap:.3rem;padding:.7rem 1rem;border-radius:var(--radius);background:var(--accent-soft);border:1px solid var(--accent-line)}
.pc-recommend strong{font-size:.95rem;color:var(--accent)}
.pc-recommend p{margin:0;font-size:1rem}
.pc-sample-credit{margin:0;font-size:.85rem;color:var(--text-soft)}

/* Figures and their credits (the sample photo, evidence pictures) */
.pc-figure{margin:0;display:grid;gap:.55rem}
.pc-figure img{width:100%;height:auto;border-radius:var(--radius-large);border:1px solid var(--control-line)}
.pc-figure figcaption{font-size:.85rem;color:var(--text-soft);overflow-wrap:anywhere}
.pc-figure figcaption a,.pc-sample-credit a,.pc-policy-helper a{text-decoration:underline;text-underline-offset:2px}
.pc-figure figcaption a{overflow-wrap:anywhere}

/* Guidance cards led by a verdict chip (next steps) */
.pc-led-card{display:grid;gap:.6rem;padding:1.1rem;border-radius:var(--radius-large);background:var(--surface);border:1px solid var(--control-line)}
.pc-led-card h3{margin:0;font-size:1.05rem}
.pc-led-card p{margin:0;color:var(--text-soft);font-size:.95rem}

/* The about page's check diagram: the three lanes one check reads */
.pc-check-diagram{width:100%;max-width:430px;height:auto;color:var(--text-soft)}
.pc-check-diagram text{font-family:var(--font-body);font-weight:600}

/* The contact form */
.pc-contact-form{display:grid;gap:1rem}
.pc-contact-form input,.pc-contact-form textarea{width:100%;min-height:48px;padding:10px 14px;border:1px solid var(--control-line);border-radius:var(--radius);background:var(--surface);font:inherit;color:var(--text)}
.pc-contact-form textarea{min-height:150px;resize:vertical}
.pc-contact-form input:hover,.pc-contact-form textarea:hover{border-color:var(--accent)}
.pc-contact-form input:focus-visible,.pc-contact-form textarea:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
.pc-contact-send{display:grid;gap:.55rem;justify-items:start}
.pc-contact-send .ss-primary{min-height:48px;padding:0 22px}
.pc-contact-status{margin:0;font-size:.95rem;color:var(--text-soft);min-height:1.2em}

/* Legal pages: the restated date and the helper line at the end */
.pc-policy-date{margin:0;display:inline-flex;gap:.45rem;align-items:baseline;padding:6px 14px;border-radius:999px;background:var(--surface-alt);font-size:.9rem;color:var(--text-soft);font-variant-numeric:tabular-nums}
.pc-policy-helper{display:flex;flex-wrap:wrap;gap:.25rem .5rem;align-items:baseline;margin:1.2rem 0 0;font-size:.95rem;color:var(--text-soft)}

/* Header on phones: the kit hides the nav below 60rem and shows the menu —
   the same widths swap the long wordmark for the short one, and below 26rem
   the row's CTA steps aside (the tool's own primary button is on screen). */
.ss-brand-short{display:none}
@container ss-nav (width < 60rem){
  .ss-brand-full{display:none}
  .ss-brand-short{display:inline}
}
@container ss-nav (width < 26rem){
  .ss-header-actions > .ss-primary{display:none}
}
`;
