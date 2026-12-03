const API_HOST = "us.i.posthog.com";
const ASSET_HOST = "us-assets.i.posthog.com";
const CANONICAL_SITE_ORIGIN = "https://www.vrajmpatel.com";
const ANALYTICS_MODE_HEADER = "X-Vrajmpatel-Analytics-Mode";
const TESTING_MODE = "testing";

const ALLOWED_ORIGINS = new Set([
  "https://www.vrajmpatel.com",
  "https://vrajmpatel.com",
]);

const ingestionPath = /^\/(?:e|i|s|batch)\//;
const enrichableEventPath = /^\/(?:e|i\/v0\/e|batch)\//;
const allowedPostPaths = /^\/(?:e\/|i\/v0\/e\/|s\/|batch\/|flags\/|decide\/)/;
const resumeRoutePattern = /^\/r\/(software|data|ml|master|default)\.pdf$/;

export function corsHeadersFor(request) {
  const origin = request.headers.get("Origin");
  if (!origin || !ALLOWED_ORIGINS.has(origin)) {
    return {
      Vary: "Origin",
    };
  }
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Content-Encoding, X-Vrajmpatel-Analytics-Mode",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function withCors(request, response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(corsHeadersFor(request))) {
    headers.set(name, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function isAllowedOrigin(request) {
  const origin = request.headers.get("Origin");
  return !origin || ALLOWED_ORIGINS.has(origin);
}

export function isTestingIngestion(request, pathname) {
  return (
    request.headers.get(ANALYTICS_MODE_HEADER) === TESTING_MODE &&
    request.method === "POST" &&
    ingestionPath.test(pathname)
  );
}

/** Extract coarse, non-PII network & geographic metadata supplied by Cloudflare at the edge. */
export function extractEdgeProperties(cf) {
  if (!cf || typeof cf !== "object") return {};
  const props = {};
  if (typeof cf.asn === "number") props.cf_asn = cf.asn;
  if (typeof cf.asOrganization === "string" && cf.asOrganization) {
    props.cf_as_org = cf.asOrganization;
  }
  if (typeof cf.country === "string" && cf.country) props.cf_country = cf.country;
  if (typeof cf.region === "string" && cf.region) props.cf_region = cf.region;
  if (typeof cf.city === "string" && cf.city) props.cf_city = cf.city;
  if (typeof cf.timezone === "string" && cf.timezone) props.cf_timezone = cf.timezone;
  if (typeof cf.colo === "string" && cf.colo) props.cf_colo = cf.colo;
  if (typeof cf.httpProtocol === "string" && cf.httpProtocol) {
    props.cf_http_protocol = cf.httpProtocol;
  }
  if (typeof cf.tlsVersion === "string" && cf.tlsVersion) {
    props.cf_tls_version = cf.tlsVersion;
  }
  if (cf.isEUCountry === "1" || cf.isEUCountry === true) {
    props.cf_is_eu = true;
  }
  return props;
}

/** Attach Cloudflare edge properties onto single PostHog events, arrays, or batch envelopes. */
export function enrichPostHogPayload(payload, edgeProps) {
  if (!edgeProps || Object.keys(edgeProps).length === 0 || !payload || typeof payload !== "object") {
    return payload;
  }

  const attach = (entry) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return entry;
    if (typeof entry.event !== "string") return entry;
    const existing =
      entry.properties && typeof entry.properties === "object" && !Array.isArray(entry.properties)
        ? entry.properties
        : {};
    return {
      ...entry,
      properties: {
        ...existing,
        ...edgeProps,
      },
    };
  };

  if (Array.isArray(payload)) {
    return payload.map(attach);
  }
  if (Array.isArray(payload.batch)) {
    return { ...payload, batch: payload.batch.map(attach) };
  }
  return attach(payload);
}

function excludedTestingResponse(request) {
  return new Response(null, {
    status: 204,
    headers: {
      ...corsHeadersFor(request),
      "Cache-Control": "no-store",
      "X-Vrajmpatel-Analytics-Excluded": TESTING_MODE,
    },
  });
}

async function retrieveAsset(request, pathname, ctx) {
  let response = await caches.default.match(request);
  if (!response) {
    response = await fetch(`https://${ASSET_HOST}${pathname}`);
    if (response.ok) {
      ctx.waitUntil(caches.default.put(request, response.clone()));
    }
  }
  return response;
}

async function decodeBodyText(arrayBuffer, isGzip) {
  if (!isGzip) {
    return new TextDecoder().decode(arrayBuffer);
  }
  if (typeof DecompressionStream !== "function") return null;
  const stream = new Blob([arrayBuffer])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  return new Response(stream).text();
}

async function forwardRequest(request, url) {
  const ip = request.headers.get("CF-Connecting-IP") || "";
  const originHeaders = new Headers(request.headers);
  originHeaders.delete("cookie");
  originHeaders.delete(ANALYTICS_MODE_HEADER);
  originHeaders.set("X-Forwarded-For", ip);

  const forwardUrl = new URL(`https://${API_HOST}${url.pathname}${url.search}`);
  let body = null;

  if (request.method !== "GET" && request.method !== "HEAD") {
    const rawBuffer = await request.arrayBuffer();
    body = rawBuffer;

    const edgeProps = extractEdgeProperties(request.cf);
    if (
      enrichableEventPath.test(url.pathname) &&
      Object.keys(edgeProps).length > 0 &&
      rawBuffer.byteLength > 0 &&
      rawBuffer.byteLength <= 512_000
    ) {
      const contentEncoding = (request.headers.get("Content-Encoding") || "").toLowerCase();
      const compressionParam = (url.searchParams.get("compression") || "").toLowerCase();
      const isGzip =
        contentEncoding.includes("gzip") || compressionParam === "gzip-js";
      const isBase64 = compressionParam === "base64";

      if (!isBase64) {
        try {
          const decodedText = await decodeBodyText(rawBuffer, isGzip);
          if (decodedText && (decodedText.startsWith("{") || decodedText.startsWith("["))) {
            const parsed = JSON.parse(decodedText);
            const enriched = enrichPostHogPayload(parsed, edgeProps);
            body = JSON.stringify(enriched);
            originHeaders.set("Content-Type", "application/json");
            originHeaders.delete("Content-Encoding");
            originHeaders.delete("Content-Length");
            if (isGzip) {
              forwardUrl.searchParams.delete("compression");
            }
          }
        } catch {
          // Graceful fallback: forward untouched raw body so zero events are lost.
          body = rawBuffer;
        }
      }
    }
  }

  const originRequest = new Request(forwardUrl.href, {
    method: request.method,
    headers: originHeaders,
    body,
    redirect: request.redirect,
  });

  return fetch(originRequest);
}

/**
 * Resolve tracked PDF downloads (/r/<variant>.pdf) with non-blocking PostHog capture.
 * Works even when recruiters open a resume PDF directly from LinkedIn or an ATS (zero JS).
 */
export function resolveResumeRedirect(pathname) {
  const match = resumeRoutePattern.exec(pathname);
  if (!match) return null;
  const variant = match[1];
  const targetPath =
    variant === "default" ? "/resume.pdf" : `/resumes/${variant}.pdf`;
  return { variant, targetUrl: `${CANONICAL_SITE_ORIGIN}${targetPath}` };
}

const botUserAgentPattern =
  /(?:bot|crawler|spider|slurp|curl\/|wget\/|python-requests|go-http-client|httpie|headlesschrome|playwright|puppeteer|lighthouse|facebookexternalhit|linkedinbot|twitterbot|slackbot|discordbot|whatsapp|preview|uptime|monitoring|^mozilla\/5\.0 \(compatible\)$)/i;

export function isLikelyBotUserAgent(userAgent) {
  const trimmed = (userAgent || "").trim();
  if (!trimmed) return true;
  return botUserAgentPattern.test(trimmed);
}

function sanitizeReferrerDomain(referer) {
  if (!referer) return undefined;
  try {
    const parsed = new URL(referer);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return undefined;
    return parsed.hostname.toLowerCase();
  } catch {
    return undefined;
  }
}

async function trackResumeDownload(request, env, url, variant) {
  const apiKey = env?.POSTHOG_PROJECT_KEY?.trim();
  if (!apiKey) return;

  const isTesting =
    request.headers.get(ANALYTICS_MODE_HEADER) === TESTING_MODE ||
    url.searchParams.get("analytics_mode") === TESTING_MODE;
  if (isTesting) return;

  const userAgent = request.headers.get("User-Agent") || "";
  if (isLikelyBotUserAgent(userAgent)) return;

  const ip = request.headers.get("CF-Connecting-IP") || "";
  const referringDomain = sanitizeReferrerDomain(request.headers.get("Referer") || "");
  const edgeProps = extractEdgeProperties(request.cf);
  const utmProps = {};
  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content"]) {
    const val = url.searchParams.get(key);
    if (val) utmProps[key] = val.slice(0, 100);
  }

  const payload = {
    api_key: apiKey,
    event: "resume_pdf_fetched",
    distinct_id: `edge-${crypto.randomUUID()}`,
    properties: {
      ...edgeProps,
      ...utmProps,
      variant,
      $referring_domain: referringDomain,
      $raw_user_agent: userAgent || undefined,
      $ip: ip || undefined,
      source: "cloudflare_edge_redirect",
    },
  };

  try {
    await fetch(`https://${API_HOST}/i/v0/e/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.error(
      JSON.stringify({
        level: "error",
        msg: "resume_pdf_track_failed",
        variant,
        error: err instanceof Error ? err.message : String(err),
      }),
    );
  }
}

async function checkRateLimit(request, env, bucket) {
  if (!env?.INGEST_RATE_LIMITER?.limit) return true;
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  try {
    const { success } = await env.INGEST_RATE_LIMITER.limit({
      key: `${bucket}:${ip}`,
    });
    if (!success) {
      console.warn(
        JSON.stringify({
          level: "warn",
          msg: "rate_limited",
          bucket,
        }),
      );
    }
    return success;
  } catch {
    return true;
  }
}

export async function handleRequest(request, env, ctx) {
  const url = new URL(request.url);

  // 1. Tracked resume PDF redirect endpoint (allows direct browser navigation without Origin)
  if (request.method === "GET" || request.method === "HEAD") {
    const resumeTarget = resolveResumeRedirect(url.pathname);
    if (resumeTarget) {
      if (request.method === "GET" && ctx?.waitUntil) {
        const withinLimit = await checkRateLimit(request, env, "resume");
        if (withinLimit) {
          ctx.waitUntil(trackResumeDownload(request, env, url, resumeTarget.variant));
        }
      }
      return new Response(null, {
        status: 302,
        headers: {
          Location: resumeTarget.targetUrl,
          "Cache-Control": "no-store",
        },
      });
    }
  }

  // 2. Enforce strict Origin allowlist for PostHog proxy endpoints
  if (!isAllowedOrigin(request)) {
    return new Response("Forbidden", { status: 403, headers: { Vary: "Origin" } });
  }

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeadersFor(request) });
  }

  if (isTestingIngestion(request, url.pathname)) {
    return excludedTestingResponse(request);
  }

  // 3. Static SDK assets (GET only)
  if (
    request.method === "GET" &&
    (url.pathname.startsWith("/static/") || url.pathname.startsWith("/array/"))
  ) {
    const response = await retrieveAsset(request, url.pathname + url.search, ctx);
    return withCors(request, response);
  }

  // 4. Event ingestion & session replay (POST only, allowlisted paths, rate-limited)
  if (request.method === "POST" && allowedPostPaths.test(url.pathname)) {
    const withinLimit = await checkRateLimit(request, env, "ingest");
    if (!withinLimit) {
      return withCors(
        request,
        new Response("Too Many Requests", {
          status: 429,
          headers: { "Retry-After": "60" },
        }),
      );
    }
    const response = await forwardRequest(request, url);
    return withCors(request, response);
  }

  return new Response("Not Found", {
    status: 404,
    headers: corsHeadersFor(request),
  });
}

export default {
  async fetch(request, env, ctx) {
    return handleRequest(request, env, ctx);
  },
};
