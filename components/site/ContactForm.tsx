"use client";

// The contact form: posts to the site's own Worker, which stores the message
// in D1 and answers whether it landed. On failure the typed text stays in the
// fields so a retry does not start from nothing.
import { useState, type FormEvent } from "react";

import { Field, Fields } from "@/components/Layout";
import type { UiStrings } from "@/lib/ui-strings";

type Status = "idle" | "sending" | "ok" | "error";

export default function ContactForm({ t }: { t: UiStrings }) {
  const [status, setStatus] = useState<Status>("idle");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setStatus("sending");
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(data.get("email") ?? ""),
          message: String(data.get("message") ?? ""),
        }),
      });
      if (!response.ok) throw new Error(`contact_post_${response.status}`);
      setStatus("ok");
      form.reset();
    } catch {
      setStatus("error");
    }
  }

  return (
    <form className="pc-contact-form" data-shipsite-contact onSubmit={onSubmit} aria-busy={status === "sending"}>
      <Fields>
        <Field label={t.contactEmailLabel} htmlFor="contact-email" value={t.contactEmailHint}>
          <input
            id="contact-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
          />
        </Field>
        <Field label={t.contactMessageLabel} htmlFor="contact-message" value={t.contactMessageHint}>
          <textarea id="contact-message" name="message" rows={7} required />
        </Field>
      </Fields>
      <div className="pc-contact-send">
        <button type="submit" className="ss-primary" disabled={status === "sending"}>
          {status === "sending" ? t.contactSending : t.contactSend}
        </button>
        <p className="pc-contact-status" data-shipsite-status role="status" aria-live="polite">
          {status === "ok" ? t.contactStatusOk : status === "error" ? t.contactStatusError : ""}
        </p>
      </div>
    </form>
  );
}
