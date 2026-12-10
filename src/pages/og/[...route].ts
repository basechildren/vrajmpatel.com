import { createRequire } from "node:module";
import { OGImageRoute } from "astro-og-canvas";
import { getCollection } from "astro:content";
import { hasDetailPage, isPublicProject } from "../../lib/projects";

interface OgEntry {
  title: string;
  description: string;
}

const require = createRequire(import.meta.url);
const serifFont = require.resolve(
  "@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff",
);
const monoFont = require.resolve(
  "@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff",
);

// The homepage card is rendered separately in ./home.png.ts.
const staticPages: Record<string, OgEntry> = {
  projects: {
    title: "Projects & Open-Source Code",
    description:
      "Flagship architecture case studies with interactive previews and public repositories.",
  },
  experience: {
    title: "Engineering & Research Experience",
    description:
      "CU Boulder IBS, Princeton University, Purdue Data Mine, and L3Harris.",
  },
  about: {
    title: "About Vraj Patel",
    description:
      "M.S. Computer Science + M.E. Engineering Management · Boulder, Colorado",
  },
  brief: {
    title: "Recruiter Brief | Vraj Patel",
    description:
      "60-second overview of role fit, technical stack, quantified outcomes, and resumes.",
  },
  resume: {
    title: "Role-Specific Resumes",
    description:
      "Tailored one-page Software, Data, and ML resumes plus a comprehensive master resume.",
  },
  privacy: {
    title: "Privacy & Telemetry Controls",
    description:
      "First-party PostHog analytics, Cloudflare edge proxy disclosure, and opt-out controls.",
  },
};

const collection = (await getCollection("projects"))
  .filter(isPublicProject)
  .filter(hasDetailPage);

const projectPages = Object.fromEntries(
  collection.map(({ id, data }) => [
    id,
    {
      title: data.title,
      description: data.summary ?? "Engineering case study by Vraj Patel.",
    } satisfies OgEntry,
  ]),
);

const pages: Record<string, OgEntry> = {
  ...staticPages,
  ...projectPages,
};

export const { getStaticPaths, GET } = await OGImageRoute({
  pages,
  getImageOptions: async (_path, page: OgEntry) => ({
    title: page.title,
    description: page.description,
    // Background carries the accent bar, dot grid, and the
    // "vrajmpatel.com" footer so every card is branded in chat previews.
    bgImage: { path: "./src/assets/og/background.png", fit: "cover" },
    logo: { path: "./public/apple-touch-icon.png", size: [84] },
    padding: 80,
    font: {
      title: {
        size: 84,
        lineHeight: 1.05,
        weight: "Normal",
        color: [20, 20, 31],
        families: ["Instrument Serif"],
      },
      description: {
        size: 32,
        lineHeight: 1.4,
        weight: "Normal",
        color: [66, 67, 84],
        families: ["IBM Plex Mono"],
      },
    },
    fonts: [serifFont, monoFont],
  }),
});
