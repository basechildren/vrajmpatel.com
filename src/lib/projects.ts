import type { CollectionEntry } from "astro:content";

export const isPublicProject = (entry: CollectionEntry<"projects">) =>
  entry.data.visibility === "public";

export const isCaseStudy = (entry: CollectionEntry<"projects">) =>
  entry.data.presentation === "case-study";

export const isCodeProject = (entry: CollectionEntry<"projects">) =>
  entry.data.presentation === "code";

export const hasDetailPage = (entry: CollectionEntry<"projects">) =>
  isCaseStudy(entry) || (isCodeProject(entry) && entry.data.breakdown === true);

export const isPublicExperience = (entry: CollectionEntry<"experience">) =>
  entry.data.visibility === "public";

export const sortProjects = (
  left: CollectionEntry<"projects">,
  right: CollectionEntry<"projects">,
) => {
  const featuredOrder =
    Number(Boolean(right.data.featured)) - Number(Boolean(left.data.featured));
  return featuredOrder || (left.data.order ?? 99) - (right.data.order ?? 99);
};

export function domainFilterGroup(
  domain: CollectionEntry<"projects">["data"]["domain"],
): "backend-data" | "applied-ml" | "infrastructure" {
  switch (domain) {
    case "Machine Learning":
      return "applied-ml";
    case "Systems Infrastructure":
    case "Distributed Systems":
      return "infrastructure";
    default:
      return "backend-data";
  }
}
