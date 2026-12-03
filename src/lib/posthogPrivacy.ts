import type { CaptureResult, Properties } from "posthog-js";

const publicProjectTokenPattern = /^phc_[A-Za-z0-9_-]{8,128}$/;
const propertyValuePattern = /^[a-z0-9][a-z0-9_-]{0,47}$/;

const allowedEventNames = new Set([
  "$pageview",
  "$pageleave",
  "$autocapture",
  "$web_vitals",
  "$heatmap",
  "$$heatmap",
  "$dead_click",
  "$dead_swipe",
  "$rageclick",
  "$exception",
  "$snapshot",
  "outbound_link_clicked",
  "project_opened",
  "recruiter_brief_opened",
  "resume_clicked",
  "social_profile_clicked",
  "demo_interacted",
  "section_viewed",
  "engaged_time",
  "brief_printed",
  "proof_clicked",
  "experience_case_opened",
  "toc_jumped",
  "disclosure_toggled",
]);

const allowedEventPrefixes = ["$snapshot", "$heatmap", "$$heatmap"] as const;

const clickIdPropertyNames = new Set([
  "gclid",
  "gclsrc",
  "dclid",
  "gbraid",
  "wbraid",
  "fbclid",
  "msclkid",
  "twclid",
  "li_fat_id",
  "igshid",
  "ttclid",
  "rdt_cid",
  "epik",
  "qclid",
  "sccid",
  "irclid",
  "_kx",
]);

const currentUrlPropertyNames = new Set([
  "$current_url",
  "$initial_current_url",
  "$session_entry_url",
]);

export const isPostHogProjectToken = (value: string | undefined) =>
  Boolean(value && publicProjectTokenPattern.test(value));

export const isReplayPostHogEvent = (eventName: string) =>
  eventName === "$snapshot" || eventName.startsWith("$snapshot");

export const isAllowedPostHogEvent = (eventName: string) =>
  allowedEventNames.has(eventName) ||
  allowedEventPrefixes.some(
    (prefix) => eventName === prefix || eventName.startsWith(`${prefix}_`),
  );

/** Normalize tracked attribute values to lowercase safe identifiers so mixed-case values (e.g. PatVraj) are never dropped. */
export const normalizeTrackingValue = (
  value: string | undefined,
): string | undefined => {
  const normalized = value?.trim().toLowerCase();
  if (!normalized || !propertyValuePattern.test(normalized)) return undefined;
  return normalized;
};

export type ReferrerCategory =
  | "linkedin"
  | "github"
  | "search"
  | "direct"
  | "other";

const matchesHost = (host: string, domain: string) =>
  host === domain || host.endsWith(`.${domain}`);

const googleHostPattern = /^(?:[a-z0-9-]+\.)*google\.[a-z]{2,}(?:\.[a-z]{2})?$/;

export const classifyReferrer = (referrer: string): ReferrerCategory => {
  if (!referrer) return "direct";
  try {
    const host = new URL(referrer).hostname.toLowerCase();
    if (matchesHost(host, "linkedin.com") || host === "lnkd.in") {
      return "linkedin";
    }
    if (matchesHost(host, "github.com")) return "github";
    if (
      googleHostPattern.test(host) ||
      matchesHost(host, "bing.com") ||
      matchesHost(host, "duckduckgo.com") ||
      matchesHost(host, "search.yahoo.com") ||
      matchesHost(host, "perplexity.ai")
    ) {
      return "search";
    }
    return "other";
  } catch {
    return "other";
  }
};

const clickIdSuffix = (propertyName: string) => {
  if (clickIdPropertyNames.has(propertyName)) return true;

  const withoutPrefixes = propertyName
    .replace(/^\$session_entry_/, "")
    .replace(/^\$initial_/, "")
    .replace(/^\$/, "");

  return clickIdPropertyNames.has(withoutPrefixes);
};

const sanitizeCurrentUrl = (value: unknown) => {
  if (typeof value !== "string") return undefined;

  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return undefined;
    }

    return url.origin + url.pathname;
  } catch {
    return undefined;
  }
};

const scrubProperties = (properties: Properties | undefined) => {
  if (!properties) return properties;

  const sanitizedProperties: Properties = {};
  for (const [propertyName, value] of Object.entries(properties)) {
    if (clickIdSuffix(propertyName)) continue;

    if (currentUrlPropertyNames.has(propertyName)) {
      const sanitizedUrl = sanitizeCurrentUrl(value);
      if (sanitizedUrl) sanitizedProperties[propertyName] = sanitizedUrl;
      continue;
    }

    sanitizedProperties[propertyName] = value;
  }

  return sanitizedProperties;
};

/**
 * Final outbound privacy boundary for PostHog events.
 *
 * Keeps pageviews, pageleaves, autocapture, web vitals, heatmaps, dead clicks,
 * rageclicks, exceptions, replay snapshots, and structured portfolio events.
 * Query strings and fragments are stripped from current URLs and ad click IDs
 * are dropped while preserving UTMs and referrer attribution.
 */
export const sanitizePostHogEvent = (
  event: CaptureResult | null,
): CaptureResult | null => {
  if (!event || !isAllowedPostHogEvent(event.event)) return null;

  return {
    ...event,
    properties: scrubProperties(event.properties) ?? {},
    ...(event.$set ? { $set: scrubProperties(event.$set) } : {}),
    ...(event.$set_once
      ? { $set_once: scrubProperties(event.$set_once) }
      : {}),
  };
};

export const filterConsentedPostHogEvent = (
  event: CaptureResult | null,
  consent: { analytics: boolean; replay: boolean },
): CaptureResult | null => {
  if (!event) return null;

  if (isReplayPostHogEvent(event.event)) {
    return consent.replay ? sanitizePostHogEvent(event) : null;
  }

  if (!consent.analytics) return null;
  return sanitizePostHogEvent(event);
};
