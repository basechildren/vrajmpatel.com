---
title: 'Operational Ticket Intelligence'
domain: 'Software Engineering'
featured: true
order: 1
visibility: 'public'
presentation: 'case-study'
topology: 'ticket-ops'
privateRepo: true
access: "The code stays private because the system runs on a live internal help desk at CU Boulder IBS. The interactive preview below uses made up tickets, and every number on this page comes from the internal evaluation. I'm glad to walk through the code and design in an interview."
tech: ['FastAPI', 'PostgreSQL', 'React', 'TypeScript', 'OpenShift (AWS ROSA)', 'SQLAlchemy', 'Recharts', 'PyTorch / BERT', 'Docker']
summary: "An IT and HR operations platform live on OpenShift at CU Boulder IBS that unifies 10,000+ Freshdesk tickets, routes them with reviewed rules plus staff confirmed model suggestions (BERT reached 82.6% accuracy in offline testing), and turns the history into workload analytics and Spotify Wrapped style stats for the director's institute wide updates."
contribution: "Sole architect across FastAPI ingestion, PostgreSQL state modeling, BERT/XGBoost model evaluation, React/Recharts analytics, and fail closed write controls."
setting: 'Internal engineering · CU Boulder IBS'
settingLabel: 'Institute of Behavioral Science'
orgs: ['cu-boulder']
status: "Active internal development · read only Freshdesk integration"
proof:
  - value: "82.63% acc · +5.36 F1"
    label: "Finetuned BERT routing candidate vs prior XGBoost baseline on 6,137 labeled tickets (sealed test set)."
  - value: "66% smaller bundle"
    label: "Cut visualization payload from 361 KB to 123 KB gzip (61% raw) by migrating Plotly to Recharts; snapshot reads under 25 ms p50 and 50 ms p95."
  - value: "10,000+ tickets"
    label: "Reconciled Freshdesk corpus spanning 4 years, 35,000+ conversations, and 1,500+ attachment records."
systemPathLabel: 'System topology'
systemPathHeading: 'How reconciliation, advisory ML, and delivery controls stay decoupled'
systemPathDescription: 'Ingestion, durable state, advisory routing, human review, outbound policy, and model release are separate layers, each with one job and its own failure mode. Select any node to jump to its design rationale.'
systemPath:
  - title: 'Source reconciliation'
    purpose: 'Tickets enter through three paths that all converge on one shared field map and one idempotent upsert, so the same ticket yields the same row whichever way it arrived.'
    technical: 'An operator supplied account export is the baseline and the only source of archived tickets; the .zip is streamed in place and rejected up front for path traversal, symlinks, nested archives, or zip bomb compression ratios. Once enabled, a leased incremental poll against an updated since watermark is the correctness path. The optional webhook carries only a ticket ID and triggers a canonical refetch rather than trusting the event payload. Delivery is deliberately at least once with no "webhook failed, fall back" state, and analytics refresh only after a successful, untruncated poll so a partial catch up never shows as current.'
  - title: 'Durable PostgreSQL state and event ledger'
    purpose: 'PostgreSQL is the only source of truth, and every group, status, and label decision is appended to a tamper evident ticket history.'
    technical: 'Each ledger event hashes its canonical fields plus the previous event for the same ticket, and a unique (ticket, previous hash) constraint makes a forked chain impossible to commit; a verifier CLI checks every chain. Per record transactions mean partial ingests never advance cursors, lifecycle aware tables keep raw intake, reportable volume, and training cohorts apart, and the app refuses to start if the live schema fingerprint does not match the code. Database leases ensure only one replica runs each scheduled job.'
  - title: 'Advisory routing'
    purpose: 'Reviewed routing rules catch the deterministic cases first; a checked model release suggests the rest, and every suggestion stays advisory.'
    technical: 'Rules are measured against real tickets before they are accepted and never override a person. The served model is an ONNX INT8 encoder with a traditional LightGBM/XGBoost/linear fallback; if nothing can serve, the API returns no_prediction instead of a guessed label. Prediction logs are immutable, and correctness is computed by joining each one to the latest trusted label (human decision first, then the group Freshdesk held at resolution). Model and rule output are never treated as ground truth or recycled into training unless a person verifies them.'
  - title: 'Operator console and analytics'
    purpose: 'React/TypeScript views unify the prediction review queue, the labeling workspace, workload dashboards, and audit provenance.'
    technical: 'Approving a suggestion records a routing decision and queues it for delivery; it never writes to the help desk directly. Corrections flow back into the ledger as trusted human labels, and the labeling queue prioritizes the tickets the model is least sure about. Migrating from Plotly to Recharts with accessible fallback tables cut visualization assets from 1.07 MB to 415 KB raw (361 KB to 123 KB gzip) while keeping busiest weekdays and peak hours independently inspectable. The server enforces four roles; the browser only hides what a role cannot use.'
  - title: 'Fail closed delivery controls'
    purpose: 'An external write needs an explicit approval and a runtime policy clearance, and production is pinned to read only.'
    technical: 'Read only mode, disabled auto push, and a daily push cap of zero are locked in the deployment manifest, so a credential alone never enables writes. When an operator deliberately promotes a rule, delivery still enforces the daily budget, batch limits, blocked destination groups, dry run validation, bounded retries with backoff into a dead letter state, supersession of stale approvals, and a final lifecycle check that skips tickets already closed, merged, or deleted.'
  - title: 'Offline model release gate'
    purpose: 'Training happens offline from versioned snapshots, and a new model reaches routing only through a reviewed, checksummed release.'
    technical: 'Encoders train on the university GPU cluster or a local machine, never inside the web app, and the serving image never contains PyTorch. A promotion gate rejects a staged model that misses the macro-F1 floor, regresses accuracy or any class by more than its tolerance, drops a class, lacks temporal holdout metrics, or exceeds CPU latency and memory budgets. A manifest records provenance, library versions, metrics, and a SHA-256 for every file; the image build and app startup both verify it and fail closed, and admins can only switch between releases already in the image.'
overview:
  problem: "Support teams need accurate workload analytics and intelligent ticket triage across years of shifting tickets, without letting stale records or uncertain model predictions mutate external helpdesk state."
  built: "At CU Boulder’s Institute of Behavioral Science, I architected the FastAPI, PostgreSQL, and React/TypeScript platform unifying incremental Freshdesk reconciliation, advisory BERT routing evaluation, lifecycle aware analytics, and fail closed delivery guards."
---

## Model and data preparation

Rebuilding the canonical database yielded **10,399 canonical tickets** (`10,038` labeled), **35,001 conversations**, and **1,525 attachment metadata rows** with verified foreign keys, historical retention, and reconciled source IDs.

Applying strict lifecycle, provenance, text quality, group policy, and minimum support eligibility gates narrowed the supervised routing set to **6,137 training tickets** across seven destination queues. A finetuned BERT routing candidate reached **82.63% sealed test accuracy** and **0.7563 macro-F1**, outperforming the prior XGBoost baseline by **+3.11 accuracy points** and **+5.36 macro-F1 points** while staying decoupled from production serving until operational release gates are met.

<h2 id="current-operating-data">Reconciled corpus snapshot</h2>

In the August 27, 2026 local PostgreSQL snapshot (covering October 4, 2022 through August 27, 2026), read only Freshdesk reconciliation captured **10,803 tickets**, of which **10,442 (96.7%)** carried a support group ID across 14 observed groups (13 active runtime mappings plus one legacy ID appearing on three historical records).

<details>
<summary>Snapshot cohorts and training eligibility breakdown</summary>

- **Reportable cohort:** 10,649 tickets after excluding deleted, merged, and spam records (10,285 resolving cleanly to active runtime support groups).
- **Training eligibility:** 6,487 tickets met current text quality, provenance, and class support thresholds across seven active destination classes.
- **30 day activity window:** 610 tickets carried source updates during the trailing 30 days, encompassing all 524 newly created tickets alongside 86 updated older records.

</details>

## Reliability and control

- **Durable progress watermarks:** Cursor checkpoints advance only after per record transactions commit, preventing silent gaps after transient API or network errors.
- **Fail closed readiness:** Startup and target environment health checks on the hosted OpenShift deployment (Red Hat OpenShift Service on AWS, ROSA) block traffic if required database schemas, migrations, or model contracts fail verification.
- **Provenance first governance:** Human assigned labels and automation derived routing retain distinct provenance so unreviewed suggestions cannot leak back into retraining corpora.
- **Policy bounded outbound path:** The checked in hosted policy enforces read only mode, disables automatic delivery, and caps daily external writes at zero until operators deliberately promote an approved rule.

## Operational evidence

Replacing Plotly with Recharts and accessible chart tables trimmed analytics bundle weight by **61% raw (`1.07 MB → 415 KB`)** and **66% gzip (`361 KB → 123 KB`)**, while separating raw intake from reportable workload and exposing busiest weekdays and peak hours independently.

Across the first **248 authenticated requests** logged against the persisted analytics snapshot endpoint inside the Docker Compose service container, server side response time measured **24.2 ms p50** and **45.8 ms p95**.

## Scope and measurement

All corpus counts, BERT sealed test scores, and `24.2 ms p50 / 45.8 ms p95` persisted snapshot timings are dated local container measurements (August 27, 2026) rather than live multitenant production SLAs or staff adoption metrics. Because the source repository is internal to CU Boulder IBS, interactive previews on this page use labeled synthetic ticket records modeled on the real platform controls.
