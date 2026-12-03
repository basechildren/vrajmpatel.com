import assert from "node:assert/strict";
import test from "node:test";

import type { CaptureResult } from "posthog-js";

import {
  classifyReferrer,
  filterConsentedPostHogEvent,
  isAllowedPostHogEvent,
  isPostHogProjectToken,
  normalizeTrackingValue,
  sanitizePostHogEvent,
} from "../src/lib/posthogPrivacy.ts";

test("accepts only bounded public PostHog project tokens", () => {
  assert.equal(isPostHogProjectToken("phc_ci_build_only"), true);
  assert.equal(
    isPostHogProjectToken(
      "phc_0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
    ),
    true,
  );
  assert.equal(isPostHogProjectToken("phx_personal_api_key"), false);
  assert.equal(isPostHogProjectToken("phc_short"), false);
  assert.equal(isPostHogProjectToken("phc_contains.period"), false);
  assert.equal(isPostHogProjectToken(undefined), false);
});

test("allows consented analytics, rageclick, exception, heatmap, replay, and custom recruiter events", () => {
  for (const eventName of [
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
    "$snapshot_item",
    "resume_clicked",
    "recruiter_brief_opened",
    "demo_interacted",
    "section_viewed",
    "engaged_time",
    "brief_printed",
    "proof_clicked",
    "experience_case_opened",
    "toc_jumped",
    "disclosure_toggled",
  ]) {
    assert.equal(isAllowedPostHogEvent(eventName), true, `expected ${eventName} to be allowed`);
  }

  assert.equal(isAllowedPostHogEvent("identify"), false);
  assert.equal(isAllowedPostHogEvent("$identify"), false);
});

test("normalizes mixed-case tracking identifiers cleanly and rejects invalid strings", () => {
  assert.equal(normalizeTrackingValue("PatVraj"), "patvraj");
  assert.equal(normalizeTrackingValue("  Academic  "), "academic");
  assert.equal(normalizeTrackingValue("operational-ticket-intelligence"), "operational-ticket-intelligence");
  assert.equal(normalizeTrackingValue("invalid value!"), undefined);
  assert.equal(normalizeTrackingValue(""), undefined);
  assert.equal(normalizeTrackingValue(undefined), undefined);
});

test("classifies common portfolio referrer sources", () => {
  assert.equal(classifyReferrer(""), "direct");
  assert.equal(classifyReferrer("https://www.linkedin.com/in/vrajmp/"), "linkedin");
  assert.equal(classifyReferrer("https://lnkd.in/abc123"), "linkedin");
  assert.equal(classifyReferrer("https://github.com/PatVraj"), "github");
  assert.equal(classifyReferrer("https://www.google.com/search?q=vraj+patel"), "search");
  assert.equal(classifyReferrer("https://www.google.co.uk/search?q=vraj+patel"), "search");
  assert.equal(classifyReferrer("https://www.bing.com/search?q=vraj+patel"), "search");
  assert.equal(classifyReferrer("https://duckduckgo.com/?q=vraj+patel"), "search");
  assert.equal(classifyReferrer("https://notlinkedin.com.evil.example/"), "other");
  assert.equal(classifyReferrer("https://evilbing.com/"), "other");
  assert.equal(classifyReferrer("https://news.ycombinator.com/"), "other");
});

test("keeps referrer and UTM while dropping click ids and URL query state", () => {
  const event: CaptureResult = {
    uuid: "00000000-0000-7000-8000-000000000000",
    event: "$pageview",
    properties: {
      $current_url: "https://vrajmpatel.com/projects/?gclid=abc#section",
      $pathname: "/projects/",
      project: "operational-ticket-intelligence",
      utm_source: "linkedin",
      utm_medium: "social",
      utm_campaign: "portfolio",
      gclid: "private-click-id",
      fbclid: "private-click-id",
      $referrer: "https://www.linkedin.com/in/vrajmp/",
      $referring_domain: "www.linkedin.com",
      $search_engine: "google",
      ph_keyword: "systems-integration",
      $initial_utm_source: "linkedin",
      $initial_gclid: "private-click-id",
      $initial_current_url: "https://vrajmpatel.com/?fbclid=private#home",
      $session_entry_url: "https://vrajmpatel.com/projects/?gclid=abc",
      $session_entry_referrer: "https://www.linkedin.com/in/vrajmp/",
      $session_entry_utm_campaign: "portfolio",
      $session_entry_gclid: "private-click-id",
    },
    $set: {
      $current_url: "https://vrajmpatel.com/about/?private=value#profile",
      resource: "resume",
      fbclid: "private-click-id",
      $initial_referrer: "https://www.linkedin.com/in/vrajmp/",
    },
    $set_once: {
      $current_url: "https://vrajmpatel.com/?utm_source=linkedin#home",
      placement: "header",
      $initial_gclid: "private-click-id",
      utm_medium: "social",
    },
  };

  assert.deepEqual(sanitizePostHogEvent(event), {
    uuid: event.uuid,
    event: "$pageview",
    properties: {
      $current_url: "https://vrajmpatel.com/projects/",
      $pathname: "/projects/",
      project: "operational-ticket-intelligence",
      utm_source: "linkedin",
      utm_medium: "social",
      utm_campaign: "portfolio",
      $referrer: "https://www.linkedin.com/in/vrajmp/",
      $referring_domain: "www.linkedin.com",
      $search_engine: "google",
      ph_keyword: "systems-integration",
      $initial_utm_source: "linkedin",
      $initial_current_url: "https://vrajmpatel.com/",
      $session_entry_url: "https://vrajmpatel.com/projects/",
      $session_entry_referrer: "https://www.linkedin.com/in/vrajmp/",
      $session_entry_utm_campaign: "portfolio",
    },
    $set: {
      $current_url: "https://vrajmpatel.com/about/",
      resource: "resume",
      $initial_referrer: "https://www.linkedin.com/in/vrajmp/",
    },
    $set_once: {
      $current_url: "https://vrajmpatel.com/",
      placement: "header",
      utm_medium: "social",
    },
  });
});

test("drops PII identify calls outside the consented analytics contract", () => {
  const event: CaptureResult = {
    uuid: "00000000-0000-7000-8000-000000000002",
    event: "identify",
    properties: {
      $current_url: "https://vrajmpatel.com/",
      $pathname: "/",
    },
  };

  assert.equal(sanitizePostHogEvent(event), null);
  assert.equal(sanitizePostHogEvent(null), null);
});

test("enforces independent analytics and replay opt-outs before send", () => {
  const pageview: CaptureResult = {
    uuid: "00000000-0000-7000-8000-000000000007",
    event: "$pageview",
    properties: { $current_url: "https://vrajmpatel.com/" },
  };
  const snapshot: CaptureResult = {
    uuid: "00000000-0000-7000-8000-000000000008",
    event: "$snapshot",
    properties: { $snapshot_data: [] },
  };

  assert.equal(
    filterConsentedPostHogEvent(pageview, { analytics: true, replay: true })?.event,
    "$pageview",
  );
  assert.equal(
    filterConsentedPostHogEvent(snapshot, { analytics: true, replay: true })?.event,
    "$snapshot",
  );
  assert.equal(
    filterConsentedPostHogEvent(pageview, { analytics: false, replay: true }),
    null,
  );
  assert.equal(
    filterConsentedPostHogEvent(snapshot, { analytics: true, replay: false }),
    null,
  );
  assert.equal(
    filterConsentedPostHogEvent(pageview, { analytics: true, replay: false })?.event,
    "$pageview",
  );
  assert.equal(
    filterConsentedPostHogEvent(snapshot, { analytics: false, replay: true })?.event,
    "$snapshot",
  );
});
