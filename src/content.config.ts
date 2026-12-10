import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const experience = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/experience' }),
  schema: z.object({
    organization: z.string(),
    title: z.string(),
    period: z.string(),
    order: z.number(),
    visibility: z.enum(['public', 'archived']),
    location: z.string().optional(),
    context: z.string().optional(),
    highlight: z.string().optional(),
    poster: z.string().optional(),
    posterLabel: z.string().optional(),
    relatedProject: z.string().optional(),
    organizationMark: z
      .enum(['cu-boulder', 'princeton', 'purdue', 'l3harris', 'purdue-l3harris'])
      .optional(),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    domain: z.enum([
      'Data Engineering',
      'Machine Learning',
      'Software Engineering',
      'Systems Infrastructure',
      'Distributed Systems',
      'Research',
    ]),
    visibility: z.enum(['public', 'archived']),
    presentation: z.enum(['case-study', 'code', 'note']).default('case-study'),
    featured: z.boolean().optional(),
    order: z.number().optional(),
    tech: z.array(z.string()).optional(),
    github: z.url().optional(),
    link: z.url().optional(),
    paper: z.string().optional(),
    paperLabel: z.string().optional(),
    paperResource: z.enum(['paper', 'funding_proposal']).optional(),
    notebook: z.url().optional(),
    privateRepo: z.boolean().optional(),
    /** Shown when there is no public code: why, and what a reviewer can still check. */
    access: z.string().optional(),
    tags: z.array(z.string()).optional(),
    summary: z.string().optional(),
    contribution: z.string().optional(),
    setting: z.string().optional(),
    /** Short label shown beside organization marks on project cards. */
    settingLabel: z.string().optional(),
    award: z.string().optional(),
    /** Code projects with a written breakdown get their own detail page. */
    breakdown: z.boolean().optional(),
    orgs: z.array(z.enum(['cu-boulder', 'princeton'])).optional(),
    status: z.string().optional(),
    overview: z.object({ problem: z.string(), built: z.string() }).optional(),
    systemPathLabel: z.string().optional(),
    systemPathHeading: z.string().optional(),
    systemPathDescription: z.string().optional(),
    topology: z.enum(['ticket-ops', 'parliamentary', 'seemyrace', 'leadpulse', 'linear']).optional(),
    /** A real system diagram, shown in place of the generated topology. */
    architectureImage: image().optional(),
    architectureAlt: z.string().optional(),
    /** One product screenshot with a short caption. */
    screenshot: z
      .object({ src: image(), alt: z.string(), caption: z.string().optional() })
      .optional(),
    proof: z
      .array(
        z.object({
          value: z.string(),
          label: z.string(),
        }),
      )
      .max(3)
      .optional(),
    systemPath: z
      .array(
        z.object({
          title: z.string(),
          purpose: z.string(),
          technical: z.string(),
        }),
      )
      .optional(),
  }),
});

export const collections = { experience, projects };
