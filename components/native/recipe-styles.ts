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
.verdict-chip[data-verdict="guidance"]{background:var(--surface-alt);color:var(--text-soft);border:1px solid var(--line)}

/* The checker's controls */
.pc-specline{margin:.4rem 0 0;font-size:var(--step--1,.9rem);color:var(--text-soft)}
.pc-select-wrap{position:relative}
.pc-select{appearance:none;-webkit-appearance:none;width:100%;min-height:48px;padding:0 42px 0 14px;border:1px solid var(--control-line);border-radius:var(--radius);background:var(--surface) url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='9' viewBox='0 0 14 9'%3E%3Cpath d='M1 1l6 6 6-6' fill='none' stroke='%231e5a3c' stroke-width='2'/%3E%3C/svg%3E") no-repeat right 14px center/14px 9px;font:inherit;color:var(--text);cursor:pointer}
.pc-select:hover{border-color:var(--accent)}
.pc-select:active{background-color:var(--accent-soft)}
.pc-file-input{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
/* The whole drop area is one real clickable control (a label around the file
   input). It needs a visibly boxed edge so a visitor recognises it as an
   upload box at a glance: a solid 2px frame in the accent (a dashed hairline
   in the control line does not read as an edge at desktop widths) over a
   tone-step fill, on the white tool card. */
.pc-drop{position:relative;border:2px solid var(--accent);border-radius:var(--radius);background:var(--surface-alt);padding:var(--space-m) var(--space-l)}
.pc-drop:hover,.pc-drop:focus-within,.pc-drop[data-over]{background:var(--accent-soft);border-color:var(--accent)}
.pc-drop:focus-within{outline:3px solid var(--accent);outline-offset:2px}
.pc-choose{display:inline-flex;align-items:center;justify-content:center;min-height:44px;margin-top:.4rem;padding:0 var(--space-m);border:1px solid var(--control-line);border-radius:var(--radius);font:inherit;font-weight:600;color:var(--accent);background:transparent;cursor:pointer}
.pc-drop:hover .pc-choose,.pc-drop:focus-within .pc-choose,.pc-drop[data-over] .pc-choose{border-color:var(--accent)}
.pc-drop-inner{display:grid;gap:.3rem;justify-items:center;color:var(--text-soft);padding:.5rem}
.pc-drop-inner svg{width:34px;height:34px;color:var(--accent)}
.pc-drop-inner strong{font-size:1.05rem;color:var(--text)}
.pc-drop-inner span{font-size:.92rem}
.pc-held{margin-top:.35rem;font-size:.88rem;color:var(--text-soft);background:var(--surface-alt);border-radius:999px;padding:3px 12px;max-width:100%;overflow-wrap:anywhere}
/* Held state: the photo is in, so the empty-state prompt stands down and the
   drop zone collapses to its content (the replace-photo control stays) */
.pc-drop-inner:has(.pc-held) svg,.pc-drop-inner:has(.pc-held) strong,.pc-drop-inner:has(.pc-held) > span:not(.pc-held):not(.pc-choose){display:none}
.ss-hero-tool .ss-drop:has(.pc-held){min-block-size:auto}
.pc-actions{display:flex;flex-direction:column;gap:.4rem;margin-top:.6rem}
.pc-ctas{display:flex;flex-wrap:wrap;gap:.6rem;margin-top:1rem}
.pc-held .pc-remove{margin-left:.35rem}
/* The inspection report is in: give the report column the wider half so its
   findings stack fewer lines tall (finding 2: the whole run fits one screen).
   Beats frame.css's two-column rule on specificity, so load order is free. */
@container ss-tool (min-width: 46rem){
  .ss-hero-tool .ss-tool > .ss-tool-body[data-split]:has(> .ss-tool-part:last-child .pc-sheet){
    grid-template-columns: minmax(13rem, 30fr) minmax(0, 46fr);
  }
}
.pc-error{margin:.9rem 0 0;padding:.8rem 1rem;border:1px solid var(--bad);border-radius:var(--radius);background:var(--bad-soft);color:var(--bad-ink);font-size:.95rem}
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

/* The inspection report: the page's one rich moment. Bounded to the viewport
   so the whole run fits one screen (the report scrolls inside its own box
   instead of stretching the page past a 900px screen and pushing the actions
   off it); shorter reports are untouched. */
.pc-sheet{display:grid;gap:.5rem;align-content:start;padding:.7rem .85rem;border:1px solid var(--control-line);border-radius:var(--radius-large);background:var(--surface);animation:pc-in .3s ease-out both;max-block-size:calc(100svh - 9rem);overflow:auto}
@keyframes pc-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.pc-sheet-head{display:flex;gap:1rem;align-items:flex-start;justify-content:space-between}
.pc-sheet-kicker{margin:0;font-weight:600;color:var(--text-soft);font-size:.92rem}
.pc-sheet-verdict{margin:.1rem 0 0;font-family:var(--font-display);font-size:1.15rem;line-height:1.25;font-weight:600}
.pc-thumb{width:56px;height:56px;object-fit:cover;border-radius:var(--radius);border:1px solid var(--control-line);flex:none}
.pc-sheet-note{margin:0;font-size:.88rem;color:var(--text-soft)}
 .pc-download{margin:.75rem 0 0}
 .pc-download-link{color:var(--accent);font-size:.88rem;text-decoration:underline;text-underline-offset:3px;min-height:36px;display:inline-block}
 .pc-download-link:hover{color:var(--accent-strong)}
.pc-meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.15rem .75rem;margin:0;padding:.4rem .6rem;background:var(--surface-alt);border-radius:var(--radius)}
.pc-meta>div{display:flex;gap:.5rem;align-items:baseline;min-width:0}
.pc-meta dt{font-size:.8rem;color:var(--text-soft);flex:none}
.pc-meta dd{margin:0;font-weight:600;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.pc-findings{list-style:none;display:grid;gap:.35rem;margin:0;padding:0}
.pc-finding{display:flex;gap:.55rem;align-items:flex-start;padding:.45rem .6rem;background:var(--surface-alt);border-radius:var(--radius)}
.pc-finding .verdict-chip{flex:none;margin-top:2px}
.pc-finding-body{display:grid;gap:.15rem;min-width:0}
.pc-finding-body strong{font-size:.95rem}
.pc-finding-body p{margin:0;font-size:.82rem;line-height:1.35;color:var(--text-soft)}
.pc-finding-uncertainty span,.pc-finding-action span{font-weight:700;color:var(--text)}
.pc-recommend{display:grid;gap:.15rem;padding:.5rem .75rem;border-radius:var(--radius);background:var(--accent-soft);border:1px solid var(--accent-line)}
.pc-recommend strong{font-size:.9rem;color:var(--accent)}
.pc-recommend p{margin:0;font-size:.85rem;line-height:1.4}
.pc-sample-credit{margin:0;font-size:.8rem;color:var(--text-soft)}

/* The per-marketplace table: every supported platform's verdict at once */
.pc-mkt{display:grid;gap:.4rem;margin:0}
.pc-mkt-title{margin:0;font-size:1rem}
.pc-mkt-table{width:100%;border-collapse:collapse;font-size:.82rem;line-height:1.4}
.pc-mkt-table th,.pc-mkt-table td{padding:.3rem .45rem;text-align:left;vertical-align:top;border-bottom:1px solid var(--line)}
.pc-mkt-table thead th{font-size:.72rem;text-transform:uppercase;letter-spacing:.04em;color:var(--text-soft)}
.pc-mkt-table tbody th{font-weight:600;overflow-wrap:anywhere}
.pc-mkt-table .verdict-chip{min-height:20px;font-size:11.5px;padding:0 8px}
.pc-mkt-note{margin:0;font-size:.8rem;color:var(--text-soft)}
.pc-notchecked{display:grid;gap:.3rem;padding:.6rem .8rem;border-radius:var(--radius);background:var(--surface-alt)}
.pc-notchecked h3{margin:0;font-size:.95rem}
.pc-notchecked p{margin:0;font-size:.85rem;line-height:1.45;color:var(--text-soft)}

/* Figures and their credits (the sample photo, evidence pictures) */
.pc-figure{margin:0;display:grid;gap:.55rem}
.pc-figure img{width:100%;height:auto;border-radius:var(--radius-large);border:1px solid var(--control-line)}
.pc-figure figcaption{font-size:.85rem;color:var(--text-soft);overflow-wrap:anywhere}
.pc-figure figcaption a{overflow-wrap:anywhere}

/* Guidance cards led by a verdict chip (next steps) */
.pc-led-card{display:grid;gap:.6rem;padding:1.1rem;border-radius:var(--radius-large);background:var(--surface);border:1px solid var(--control-line)}
.pc-led-card h3{margin:0;font-size:1.05rem}
.pc-led-card p{margin:0;color:var(--text-soft);font-size:.95rem}

/* The about page's check diagram: the three lanes one check reads */
.pc-check-diagram{width:100%;max-width:430px;height:auto;color:var(--text-soft)}
.pc-check-diagram text{font-family:var(--font-body);font-weight:600}
/* The pass summary beside it (fills the aside to the body's height) */
.pc-check-passes{display:grid;gap:.5rem;margin:0;padding:.9rem 1rem;border-radius:var(--radius);background:var(--surface-alt)}
.pc-check-passes h3{margin:0;font-size:.95rem}
.pc-check-passes dl{display:grid;gap:.45rem;margin:0}
.pc-check-passes dt{font-size:.88rem;font-weight:600}
.pc-check-passes dd{margin:0;font-size:.85rem;line-height:1.45;color:var(--text-soft)}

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

/* How-it-works: the three steps each carry a code-drawn visual (a metadata
   readout, the pixel heuristics' innocent causes, real marketplace figures),
   and the section leads with the moment diagram (post-launch fixes, 2026-12-27). */
.pc-moment img{width:100%;height:auto;border-radius:var(--radius-large);border:1px solid var(--control-line)}
.pc-moment figcaption,.pc-step-fig figcaption{font-size:.85rem;color:var(--text-soft)}
.pc-steps{list-style:none;counter-reset:pc-step;display:grid;gap:1.4rem;margin:1.4rem 0 0;padding:0}
.pc-step{counter-increment:pc-step;display:grid;gap:.7rem;padding:1.1rem;border-radius:var(--radius-large);background:var(--surface);border:1px solid var(--control-line)}
/* Grid children keep their content's min-width unless told otherwise, which
   lets a long code line inside a step push past the viewport; zero lets the
   pre shrink to the track and scroll inside itself instead. */
.pc-step > *,.pc-step-fig > *{min-width:0}
.pc-step h3{margin:0;font-size:1.1rem}
.pc-step h3::before{content:counter(pc-step) ". "}
.pc-step-fig{margin:0;display:grid;gap:.55rem}
.pc-step .pc-mkt-table{margin:0}
.pc-code{margin:0;padding:.8rem 1rem;border-radius:var(--radius);background:var(--surface-alt);border:1px solid var(--line);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.82rem;line-height:1.55;overflow-x:auto}
`;
