import { getCollection } from "astro:content";
import { llmsIndex } from "../lib/discovery";
import {
  isCaseStudy,
  isCodeProject,
  isPublicProject,
  sortProjects,
} from "../lib/projects";

export async function GET() {
  const publicProjects = (await getCollection("projects"))
    .filter(isPublicProject)
    .sort(sortProjects);
  const caseStudies = publicProjects.filter(isCaseStudy);
  const codeProjects = publicProjects.filter(isCodeProject);
  return new Response(llmsIndex(caseStudies, codeProjects), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
