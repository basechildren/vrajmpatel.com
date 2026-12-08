export interface ProofPoint {
  value: string;
  label: string;
  href?: string;
  linkLabel?: string;
}

export const proofPoints: readonly ProofPoint[] = [
  {
    value: "82.63% acc · +5.36 F1",
    label: "Fine-tuned BERT routing model over the prior XGBoost baseline on 6,137 labeled support tickets.",
    href: "/projects/operational-ticket-intelligence/#model-and-data-preparation",
    linkLabel: "Model evaluation",
  },
  {
    value: "66% gzip cut · 24.2 ms p50",
    label: "Replaced Plotly with Recharts (361 KB → 123 KB gzip) and persisted snapshots for fast dashboard reads.",
    href: "/projects/operational-ticket-intelligence/#operational-evidence",
    linkLabel: "Analytics & latency",
  },
  {
    value: "40.1% → 30.1% WER",
    label: "Custom 110K-word Hindi ASR model across 200+ hours of campaign audio, plus 111K+ legislative records.",
    href: "/projects/building-indian-parliamentary-datasets/#ibs-production-speech-pipeline-2024",
    linkLabel: "Pipeline impact",
  },
  {
    value: "L3Harris & Purdue Data Mine",
    label: "Presented satellite cyberattack detection to U.S. Space Force, L3Harris, Lockheed Martin, Northrop Grumman & CrowdStrike.",
    href: "/experience/#data-mine-l3harris",
    linkLabel: "Research & poster",
  },
];

export const selectedEngineering = [
  {
    title: "Separating ML predictions from write authorization",
    description: "Reconciliation watermarks, provenance tracking, human review, and fail-closed delivery caps.",
    href: "/projects/operational-ticket-intelligence/#reliability-and-control",
  },
  {
    title: "Making multi-day archive and speech pipelines restartable",
    description: "SQLite and S3 job checkpoints, byte-aware translation chunking, and auditable normalization stages.",
    href: "/projects/building-indian-parliamentary-datasets/#engineering-decisions",
  },
  {
    title: "Turning uncertain CV matches into auditable athlete decisions",
    description: "Authenticated per-user confirm/deny state, GPX-validated race creation, and bib OCR evaluation in SeeMyRace.",
    href: "/projects/full-stack-biometric-marathon/#engineering-highlights",
  },
] as const;
