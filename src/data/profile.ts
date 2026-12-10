import type { OrganizationMark } from "./organizationMarks";
import resumeContent from "./resumeContent.json" with { type: "json" };

interface Affiliation {
  discipline: "Engineering" | "Research";
  organization: string;
  mark: OrganizationMark;
}

interface GitHubProfile {
  label: "Personal GitHub" | "Academic GitHub";
  accountKey: "personal" | "academic";
  username: string;
  href: `https://github.com/${string}`;
}

export const profile = {
  name: resumeContent.person.name,
  location: resumeContent.person.location,
  role: resumeContent.person.role,
  citizenship: resumeContent.person.citizenship,
  site: resumeContent.person.site,
  linkedin: resumeContent.person.linkedin,
  description: resumeContent.person.description,
  education: resumeContent.person.education,
  graduation: resumeContent.person.graduation,
  graduateGpa: "4.0 GPA",
  undergraduate: {
    degree: "B.S. Computer Science, Business Minor",
    institution: "University of Colorado Boulder",
    date: "May 2025",
    honors: "3.84 technical GPA · 3.65 overall · 5× Dean’s List",
  },
  employer: {
    name: "Institute of Behavioral Science",
    parent: "University of Colorado Boulder",
    short: "CU Boulder · Institute of Behavioral Science",
  },
  skills: resumeContent.skills,
  githubProfiles: [
    {
      label: "Personal GitHub",
      accountKey: "personal",
      username: "basechildren",
      href: "https://github.com/basechildren",
    },
    {
      label: "Academic GitHub",
      accountKey: "academic",
      username: "PatVraj",
      href: "https://github.com/PatVraj",
    },
  ] satisfies readonly GitHubProfile[],
  affiliations: [
    {
      discipline: "Engineering",
      organization: "CU Boulder",
      mark: "cu-boulder",
    },
    {
      discipline: "Research",
      organization: "Studio Lab · CU Boulder",
      mark: "cu-boulder",
    },
    {
      discipline: "Research",
      organization: "Princeton University",
      mark: "princeton",
    },
    {
      discipline: "Research",
      organization: "The Data Mine · Purdue University",
      mark: "purdue",
    },
    {
      discipline: "Research",
      organization: "L3Harris collaboration",
      mark: "l3harris",
    },
  ] satisfies readonly Affiliation[],
} as const;
