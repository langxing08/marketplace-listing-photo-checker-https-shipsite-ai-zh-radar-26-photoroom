"use client";

// The owner's analytics tags (lib/site-config.json → analyticsTags — public
// identifiers, never secrets), loaded by the page itself on production builds
// only. Renders nothing: the effect below appends each configured vendor's
// script to <head> — importing this module alone loads nothing.
import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
  }
}

// One loader per page session: the component is mounted once in the rendered
// body, and this guard keeps a later mount from appending a second copy of a
// tag that already works.
let tagsAppended = false;

export function AnalyticsTags() {
  useEffect(() => {
    // Only the workflow's NEXT_PUBLIC_BUILD_ENV=production compile measures;
    // previews stay unmeasured (the same gate as the preview's noindex).
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    if (tagsAppended) return;
    const tags = siteConfig.analyticsTags;
    if (!tags) return;
    tagsAppended = true;

    const appendScript = (src: string, attrs: Record<string, string> = {}) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      for (const [name, value] of Object.entries(attrs)) {
        script.setAttribute(name, value);
      }
      document.head.appendChild(script);
    };

    // Google Analytics 4.
    if (typeof tags.ga4 === "string" && tags.ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag(...args: unknown[]) {
        window.dataLayer?.push(args);
      };
      window.gtag("js", new Date());
      window.gtag("config", tags.ga4);
      appendScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
    }

    // Google Tag Manager.
    if (typeof tags.gtm === "string" && tags.gtm) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}`);
    }

    // Microsoft Clarity.
    if (typeof tags.clarity === "string" && tags.clarity) {
      const clarityQueue = window.clarity || function clarity(...args: unknown[]) {
        const stub = clarity as ((...args: unknown[]) => void) & { q?: unknown[] };
        stub.q = stub.q || [];
        stub.q.push(args);
      };
      window.clarity = clarityQueue as Window["clarity"];
      appendScript(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
    }

    // Cloudflare Web Analytics.
    if (typeof tags.cloudflare === "string" && tags.cloudflare) {
      appendScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    // Plausible (self-hosted or cloud; the src is read from the config, never
    // written here).
    if (tags.plausible && typeof tags.plausible.src === "string" && tags.plausible.src) {
      try {
        const src = new URL(tags.plausible.src);
        if (src.protocol === "https:") {
          appendScript(src.toString(), {
            "data-domain": typeof tags.plausible.domain === "string" ? tags.plausible.domain : "",
          });
        }
      } catch {
        // An invalid src is skipped, never guessed at.
      }
    }
  }, []);

  return null;
}
