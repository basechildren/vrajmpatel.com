// Demo data for the badge variants: which organizations each flagship project
// belongs to, plus short labels so the logo does the naming.
export interface ProjectSetting {
  orgs: readonly ("cu-boulder" | "princeton")[];
  /** Quiet-text variant. */
  plain: string;
  /** Text shown next to the marks. */
  unit: string;
  /** Screen-reader text for the marks variant. */
  full: string;
}

export const projectSettings: Record<string, ProjectSetting> = {
  "operational-ticket-intelligence": {
    orgs: ["cu-boulder"],
    plain: "Internal platform at CU Boulder IBS",
    unit: "Institute of Behavioral Science",
    full: "Internal engineering at the CU Boulder Institute of Behavioral Science",
  },
  "building-indian-parliamentary-datasets": {
    orgs: ["cu-boulder", "princeton"],
    plain: "Research with CU Boulder and Princeton",
    unit: "Studio Lab, IBS & Princeton",
    full: "CU Boulder Studio Lab and IBS, and Princeton University",
  },
  "full-stack-biometric-marathon": {
    orgs: ["cu-boulder"],
    plain: "CU Boulder capstone, now a commercial service",
    unit: "Capstone → commercial service",
    full: "CU Boulder capstone, now a live commercial service",
  },
};
