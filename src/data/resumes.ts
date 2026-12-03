import content from "./resumeContent.json" with { type: "json" };

const DEFAULT_POSTHOG_HOST = "https://us.i.posthog.com";

export type ResumeVariantId = (typeof content.variants)[number]["id"];

export const resumeVariants = content.variants.map((variant) => ({
  ...variant,
  pdf: `/resumes/${variant.id}.pdf`,
  markdown: `/resumes/${variant.id}.md`,
}));

export type ResumeVariant = (typeof resumeVariants)[number];

/**
 * Resolve a resume PDF href. When a first-party Cloudflare Worker proxy is
 * configured via PUBLIC_POSTHOG_HOST (distinct from us.i.posthog.com), route
 * PDF links through `<proxy>/r/<variant>.pdf` so direct and clicked PDF opens
 * emit server-side edge analytics before redirecting to the static PDF.
 */
export function resolveResumePdfHref(
  variantId: ResumeVariantId | "default" = "software",
  configuredHost?: string,
): string {
  const host = configuredHost ?? import.meta.env?.PUBLIC_POSTHOG_HOST;
  const staticPath =
    variantId === "default" ? "/resume.pdf" : `/resumes/${variantId}.pdf`;
  const trimmed = host?.trim();
  if (!trimmed) return staticPath;

  try {
    const parsed = new URL(trimmed);
    const normalized = parsed.href.replace(/\/+$/, "");
    if (
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password ||
      parsed.search ||
      parsed.hash ||
      normalized === DEFAULT_POSTHOG_HOST ||
      parsed.hostname.endsWith(".posthog.com")
    ) {
      return staticPath;
    }

    return `${normalized}/r/${variantId}.pdf`;
  } catch {
    return staticPath;
  }
}
