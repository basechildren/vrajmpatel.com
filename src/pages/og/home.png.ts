import type { APIRoute } from "astro";
import { profile } from "../../data/profile";
import { renderBusinessCard } from "../../lib/ogCard";

// Homepage link preview, styled as a business card. Other pages use the
// templated cards in ./[...route].ts.
export const GET: APIRoute = async () => {
  const png = await renderBusinessCard({
    name: profile.name,
    roleLines: ["Systems Integration, Backend,", "Data & Applied ML Engineer"],
    org: profile.employer.short,
    url: "vrajmpatel.com",
    location: profile.location,
    // Resolved from the project root at build time, like astro-og-canvas paths.
    photoPath: "./src/assets/profile.jpg",
  });
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
};
