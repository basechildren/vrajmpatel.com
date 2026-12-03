import assert from "node:assert/strict";
import test from "node:test";

import worker, {
  enrichPostHogPayload,
  extractEdgeProperties,
  isLikelyBotUserAgent,
  isTestingIngestion,
  resolveResumeRedirect,
} from "../cloudflare/posthog-proxy/worker.js";

const testingRequest = (pathname: string) =>
  new Request(`https://e.vrajmpatel.com${pathname}`, {
    method: "POST",
    headers: {
      Origin: "https://www.vrajmpatel.com",
      "X-Vrajmpatel-Analytics-Mode": "testing",
    },
  });

test("recognizes only marked PostHog ingestion requests as testing traffic", () => {
  assert.equal(isTestingIngestion(testingRequest("/e/"), "/e/"), true);
  assert.equal(isTestingIngestion(testingRequest("/i/v0/e/"), "/i/v0/e/"), true);
  assert.equal(isTestingIngestion(testingRequest("/s/"), "/s/"), true);
  assert.equal(isTestingIngestion(testingRequest("/batch/"), "/batch/"), true);
  assert.equal(isTestingIngestion(testingRequest("/decide/?v=3"), "/decide/"), false);
  assert.equal(
    isTestingIngestion(new Request("https://e.vrajmpatel.com/e/", { method: "POST" }), "/e/"),
    false,
  );
});

test("returns locally for marked testing traffic instead of forwarding it to PostHog", async () => {
  const originalFetch = globalThis.fetch;
  let fetchCalls = 0;
  globalThis.fetch = async () => {
    fetchCalls += 1;
    return new Response(null, { status: 204 });
  };

  try {
    const response = await worker.fetch(
      testingRequest("/e/"),
      {},
      { waitUntil: () => undefined },
    );
    assert.equal(response.status, 204);
    assert.equal(response.headers.get("X-Vrajmpatel-Analytics-Excluded"), "testing");
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), "https://www.vrajmpatel.com");
    assert.equal(fetchCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("blocks disallowed origins and unknown proxy paths", async () => {
  const foreignRes = await worker.fetch(
    new Request("https://e.vrajmpatel.com/e/", {
      method: "POST",
      headers: { Origin: "https://evil.example" },
    }),
    {},
    { waitUntil: () => undefined },
  );
  assert.equal(foreignRes.status, 403);

  const unknownPathRes = await worker.fetch(
    new Request("https://e.vrajmpatel.com/admin/secret", {
      method: "GET",
      headers: { Origin: "https://www.vrajmpatel.com" },
    }),
    {},
    { waitUntil: () => undefined },
  );
  assert.equal(unknownPathRes.status, 404);
});

test("extracts Cloudflare request.cf metadata and enriches PostHog single, array, and batch payloads", () => {
  const edge = extractEdgeProperties({
    asn: 15169,
    asOrganization: "Google LLC",
    country: "US",
    region: "Colorado",
    city: "Boulder",
    timezone: "America/Denver",
    colo: "DEN",
    httpProtocol: "HTTP/3",
    tlsVersion: "TLSv1.3",
  });

  assert.deepEqual(edge, {
    cf_asn: 15169,
    cf_as_org: "Google LLC",
    cf_country: "US",
    cf_region: "Colorado",
    cf_city: "Boulder",
    cf_timezone: "America/Denver",
    cf_colo: "DEN",
    cf_http_protocol: "HTTP/3",
    cf_tls_version: "TLSv1.3",
  });

  const single = enrichPostHogPayload(
    { event: "$pageview", properties: { $pathname: "/", cf_as_org: "SpoofedCorp" } },
    edge,
  );
  assert.equal(single.properties.cf_as_org, "Google LLC");
  assert.equal(single.properties.$pathname, "/");

  const batched = enrichPostHogPayload(
    { batch: [{ event: "resume_clicked", properties: { variant: "software" } }] },
    edge,
  );
  assert.equal(batched.batch[0].properties.cf_city, "Boulder");
  assert.equal(batched.batch[0].properties.variant, "software");
});

test("tracks and redirects /r/<variant>.pdf resume requests without requiring an Origin header", async () => {
  assert.deepEqual(resolveResumeRedirect("/r/software.pdf"), {
    variant: "software",
    targetUrl: "https://www.vrajmpatel.com/resumes/software.pdf",
  });
  assert.deepEqual(resolveResumeRedirect("/r/default.pdf"), {
    variant: "default",
    targetUrl: "https://www.vrajmpatel.com/resume.pdf",
  });
  assert.equal(resolveResumeRedirect("/r/unknown.pdf"), null);

  const originalFetch = globalThis.fetch;
  const capturedBodies: string[] = [];
  globalThis.fetch = async (_input, init) => {
    if (typeof init?.body === "string") capturedBodies.push(init.body);
    return new Response(null, { status: 200 });
  };

  try {
    const pending: Promise<unknown>[] = [];
    const req = new Request(
      "https://e.vrajmpatel.com/r/ml.pdf?utm_source=linkedin",
      {
        method: "GET",
        headers: {
          Referer: "https://www.linkedin.com/in/vrajmp/?tracking=secret",
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        },
      },
    );
    Object.defineProperty(req, "cf", {
      value: { asn: 13335, asOrganization: "Cloudflare", country: "US", city: "Denver" },
    });

    const response = await worker.fetch(
      req,
      { POSTHOG_PROJECT_KEY: "phc_test_key_123456" },
      { waitUntil: (promise: Promise<unknown>) => pending.push(promise) },
    );
    await Promise.all(pending);

    assert.equal(response.status, 302);
    assert.equal(
      response.headers.get("Location"),
      "https://www.vrajmpatel.com/resumes/ml.pdf",
    );
    assert.equal(capturedBodies.length, 1);
    const sent = JSON.parse(capturedBodies[0]);
    assert.equal(sent.event, "resume_pdf_fetched");
    assert.equal(sent.properties.variant, "ml");
    assert.equal(sent.properties.utm_source, "linkedin");
    assert.equal(sent.properties.cf_as_org, "Cloudflare");
    assert.equal(sent.properties.$referring_domain, "www.linkedin.com");
    assert.equal(sent.properties.$referrer, undefined);

    // Bots and CLI crawlers still receive 302 redirect but emit zero PostHog events
    for (const botUa of ["Mozilla/5.0 (compatible)", "curl/8.7.1", ""]) {
      assert.equal(isLikelyBotUserAgent(botUa), true);
      const botPending: Promise<unknown>[] = [];
      const botRes = await worker.fetch(
        new Request("https://e.vrajmpatel.com/r/ml.pdf", {
          method: "GET",
          headers: botUa ? { "User-Agent": botUa } : {},
        }),
        { POSTHOG_PROJECT_KEY: "phc_test_key_123456" },
        { waitUntil: (promise: Promise<unknown>) => botPending.push(promise) },
      );
      await Promise.all(botPending);
      assert.equal(botRes.status, 302);
    }
    assert.equal(capturedBodies.length, 1, "crawler hits must not emit resume_pdf_fetched");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("enforces Workers native rate-limit binding on POST ingestion without blocking PDF redirects", async () => {
  const deniedLimiter = { limit: async () => ({ success: false }) };

  const ingestRes = await worker.fetch(
    new Request("https://e.vrajmpatel.com/e/", {
      method: "POST",
      headers: { Origin: "https://www.vrajmpatel.com", "CF-Connecting-IP": "203.0.113.9" },
      body: JSON.stringify({ event: "$pageview", properties: {} }),
    }),
    { INGEST_RATE_LIMITER: deniedLimiter },
    { waitUntil: () => undefined },
  );
  assert.equal(ingestRes.status, 429);
  assert.equal(ingestRes.headers.get("Retry-After"), "60");

  // Resume redirect still serves the user's PDF even if event capture is rate-limited
  const pdfRes = await worker.fetch(
    new Request("https://e.vrajmpatel.com/r/software.pdf", {
      method: "GET",
      headers: { "CF-Connecting-IP": "203.0.113.9" },
    }),
    { INGEST_RATE_LIMITER: deniedLimiter, POSTHOG_PROJECT_KEY: "phc_test_key_123456" },
    { waitUntil: () => undefined },
  );
  assert.equal(pdfRes.status, 302);
});
