import React, { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { buildSocialShareTargets } from "@/lib/socialShare";
import { awardAchievement, getLocalRefCode } from "@/lib/achievementEngine";

type SocialShareProps = {
  /** A path from the current public route; queries and hashes are discarded. */
  path?: string;
  /** Used only for the accessible section label, never added to share text. */
  title?: string;
};

async function copyWithFallback(value: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Continue with the legacy copy path for browsers that reject Clipboard API.
    }
  }

  if (typeof document === "undefined" || !document.body) return false;
  const field = document.createElement("textarea");
  field.value = value;
  field.setAttribute("readonly", "");
  field.setAttribute("aria-hidden", "true");
  field.style.position = "fixed";
  field.style.left = "-9999px";
  document.body.appendChild(field);
  field.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  } finally {
    document.body.removeChild(field);
  }
  return copied;
}

/**
 * Share a clean public card or Deck Gallery URL. Social actions open a share
 * composer for the user; this component never posts to a social account.
 */
export function SocialShare({ path, title = "this page" }: SocialShareProps) {
  const currentPath =
    path ?? (typeof window === "undefined" ? "" : window.location.pathname);
  const refCode = typeof window === "undefined" ? undefined : getLocalRefCode();
  const targets = buildSocialShareTargets(currentPath, refCode);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle"
  );

  if (!targets) return null;

  const handleCopy = async () => {
    const copied = await copyWithFallback(targets.url);
    if (copied) awardAchievement("friend-share-link");
    setCopyState(copied ? "copied" : "failed");
    window.setTimeout(() => setCopyState("idle"), 3000);
  };

  return (
    <section
      aria-label={`Share ${title}`}
      className="mt-6 border-2 border-border bg-card p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-1 inline-flex items-center gap-2 text-sm font-black">
          <Share2 className="h-4 w-4 text-primary" aria-hidden="true" />
          Share this page
        </h2>
        <a
          href={targets.facebook}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Share this page on Facebook"
          onClick={() => awardAchievement("friend-share-link")}
          className="inline-flex min-h-11 items-center border-2 border-border bg-background px-3 py-2 text-xs font-bold hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Facebook
        </a>
        <a
          href={targets.x}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Share this page on X"
          onClick={() => awardAchievement("friend-share-link")}
          className="inline-flex min-h-11 items-center border-2 border-border bg-background px-3 py-2 text-xs font-bold hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          X
        </a>
        <a
          href={targets.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Share this page on WhatsApp"
          onClick={() => awardAchievement("friend-share-link")}
          className="inline-flex min-h-11 items-center border-2 border-border bg-background px-3 py-2 text-xs font-bold hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          WhatsApp
        </a>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-11 items-center gap-2 border-2 border-primary bg-primary px-3 py-2 text-xs font-bold text-primary-foreground hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {copyState === "copied" ? (
            <Check className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Copy className="h-4 w-4" aria-hidden="true" />
          )}
          {copyState === "copied" ? "Link copied" : "Copy link"}
        </button>
      </div>
      {copyState === "failed" && (
        <p
          className="mt-3 text-xs leading-5 text-muted-foreground"
          role="status"
        >
          Copy was unavailable. Use this public link:{" "}
          <a className="break-all underline" href={targets.url}>
            {targets.url}
          </a>
        </p>
      )}
      {copyState === "copied" && (
        <p className="sr-only" role="status" aria-live="polite">
          Public page link copied.
        </p>
      )}
    </section>
  );
}
