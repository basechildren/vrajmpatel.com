import { getCollection } from "astro:content";
import { profileMarkdown } from "../lib/discovery";
import {
  isCaseStudy,
  isCodeProject,
  isPublicExperience,
  isPublicProject,
  sortProjects,
} from "../lib/projects";

export async function GET() {
  const publicProjects = (await getCollection("projects"))
    .filter(isPublicProject)
    .sort(sortProjects);
  const caseStudies = publicProjects.filter(isCaseStudy);
  const codeProjects = publicProjects.filter(isCodeProject);
  const experience = (await getCollection("experience"))
    .filter(isPublicExperience)
    .sort((a, b) => a.data.order - b.data.order);
  return new Response(profileMarkdown(caseStudies, experience, codeProjects), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
