---
title: 'Operational Ticket Intelligence'
domain: 'Software Engineering'
featured: true
order: 1
visibility: 'public'
presentation: 'case-study'
topology: 'ticket-ops'
privateRepo: true
tech: ['FastAPI', 'PostgreSQL', 'React', 'TypeScript', 'OpenShift (AWS ROSA)', 'SQLAlchemy', 'Recharts', 'PyTorch / BERT', 'Docker']
summary: "A support-operations platform combining source reconciliation, advisory BERT ticket routing, and low-payload workload analytics behind human-in-the-loop controls."
contribution: "Sole architect across FastAPI ingestion, PostgreSQL state modeling, BERT/XGBoost model evaluation, React/Recharts analytics, and fail-closed write controls."
setting: 'Internal engineering · CU Boulder IBS'
settingLabel: 'Institute of Behavioral Science'
orgs: ['cu-boulder']
status: "Active internal development · read-only Freshdesk integration"
proof:
  - value: "82.63% acc · +5.36 F1"
    label: "Fine-tuned BERT routing candidate vs prior XGBoost baseline on 6,137 labeled tickets (sealed test set)."
  - value: "66% smaller bundle"
    label: "Cut visualization payload from 361 KB to 123 KB gzip (61% raw) by migrating Plotly to Recharts; 24.2 ms p50 snapshot reads."
  - value: "10,803 tickets"
    label: "Reconciled Freshdesk corpus spanning 4 years, 35,001 conversations, and 1,525 attachment records."
systemPathLabel: 'System topology'
systemPathHeading: 'How reconciliation, advisory ML, and delivery controls stay decoupled'
systemPathDescription: 'Canonical ingestion, advisory model predictions, human approval, and outbound policy caps operate as distinct layers.'
systemPath:
  - title: 'Source reconciliation'
    purpose: 'Ticket updates enter through one canonical, idempotent ingestion workflow.'
    technical: 'Scheduled polling serves as the correctness path with durable watermarks and overlapping recovery windows. Optional authenticated webhooks trigger canonical re-fetches rather than trusting partial event payloads.'
  - title: 'Durable PostgreSQL state'
    purpose: 'Lifecycle-aware tables separate raw source intake from reportable volume and ML training cohorts.'
    technical: 'Per-record transaction boundaries and failure-aware checkpoint advancement ensure partial ingests never advance cursors. Deleted, merged, and spam tickets stay auditable without distorting operational dashboards.'
  - title: 'Advisory ML boundary'
    purpose: 'Routing suggestions surface as reviewable evidence rather than autonomous writes.'
    technical: 'Training and serving paths remain strictly separated. Predictions retain model version and provenance metadata; unreviewed automation output is excluded from future training sets unless verified by a human operator.'
  - title: 'Fail-closed delivery controls'
    purpose: 'External system mutations require explicit approval plus runtime policy clearance.'
    technical: 'Approval records are decoupled from execution. Delivery enforces read-only and disabled switches, destination allowlists, daily write caps, dry-run validation, bounded retries, and a final pre-write lifecycle check.'
  - title: 'Operator analytics surface'
    purpose: 'React/TypeScript views unify review queues, busiest-hour diagnostics, and audit provenance.'
    technical: 'Migrating from Plotly to Recharts with accessible fallback tables reduced visualization assets from 1.07 MB to 415 KB raw (361 KB to 123 KB gzip) while keeping busiest weekdays and peak hours independently inspectable.'
overview:
  problem: "Support teams need accurate workload analytics and intelligent ticket triage across years of shifting tickets—without letting stale records or uncertain model predictions mutate external helpdesk state."
  built: "At CU Boulder’s Institute of Behavioral Science, I architected the FastAPI, PostgreSQL, and React/TypeScript platform unifying incremental Freshdesk reconciliation, advisory BERT routing evaluation, lifecycle-aware analytics, and fail-closed delivery guards."
---

## Model and data preparation

Rebuilding the canonical database yielded **10,399 canonical tickets** (`10,038` labeled), **35,001 conversations**, and **1,525 attachment metadata rows** with verified foreign keys, historical retention, and reconciled source IDs.

Applying strict lifecycle, provenance, text-quality, group-policy, and minimum-support eligibility gates narrowed the supervised routing set to **6,137 training tickets** across seven destination queues. A fine-tuned BERT routing candidate reached **82.63% sealed-test accuracy** and **0.7563 macro-F1**—outperforming the prior XGBoost baseline by **+3.11 accuracy points** and **+5.36 macro-F1 points** while staying decoupled from production serving until operational release gates are met.

<h2 id="current-operating-data">Reconciled corpus snapshot</h2>

In the August 27, 2026 local PostgreSQL snapshot (covering October 4, 2022 through August 27, 2026), read-only Freshdesk reconciliation captured **10,803 tickets**, of which **10,442 (96.7%)** carried a support-group ID across 14 observed groups (13 active runtime mappings plus one legacy ID appearing on three historical records).

<details>
<summary>Snapshot cohorts and training eligibility breakdown</summary>

- **Reportable cohort:** 10,649 tickets after excluding deleted, merged, and spam records (10,285 resolving cleanly to active runtime support groups).
- **Training eligibility:** 6,487 tickets met current text-quality, provenance, and class-support thresholds across seven active destination classes.
- **30-day activity window:** 610 tickets carried source updates during the trailing 30 days, encompassing all 524 newly created tickets alongside 86 updated older records.

</details>

## Reliability and control

- **Durable progress watermarks:** Cursor checkpoints advance only after per-record transactions commit, preventing silent gaps after transient API or network errors.
- **Fail-closed readiness:** Startup and target-environment health checks on the hosted OpenShift deployment (Red Hat OpenShift Service on AWS, ROSA) block traffic if required database schemas, migrations, or model contracts fail verification.
- **Provenance-first governance:** Human-assigned labels and automation-derived routing retain distinct provenance so unreviewed suggestions cannot leak back into retraining corpora.
- **Policy-bounded outbound path:** The checked-in hosted policy enforces read-only mode, disables automatic delivery, and caps daily external writes at zero until operators deliberately promote an approved rule.

## Operational evidence

Replacing Plotly with Recharts and accessible chart tables trimmed analytics bundle weight by **61% raw (`1.07 MB → 415 KB`)** and **66% gzip (`361 KB → 123 KB`)**, while separating raw intake from reportable workload and exposing busiest weekdays and peak hours independently.

Across the first **248 authenticated requests** logged against the persisted analytics-snapshot endpoint inside the Docker Compose service container, server-side response time measured **24.2 ms p50** and **45.8 ms p95**.

## Scope and measurement

All corpus counts, BERT sealed-test scores, and `24.2 ms p50 / 45.8 ms p95` persisted-snapshot timings are dated local container measurements (August 27, 2026) rather than live multi-tenant production SLAs or staff-adoption metrics. Because the source repository is internal to CU Boulder IBS, interactive previews on this page use labeled synthetic ticket records modeled on the real platform controls.
