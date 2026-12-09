---
title: 'LeadPulse: Event-Driven Inquiry Processing on GCP'
domain: 'Distributed Systems'
featured: false
order: 4
presentation: 'code'
visibility: 'public'
tech: ['Python', 'FastAPI', 'Cloud Run', 'Pub/Sub', 'Firestore', 'Terraform', 'React', 'TypeScript']
github: 'https://github.com/basechildren/leedz'
summary: 'Rental inquiry pipeline on Google Cloud that answers lease questions with page citations and sends each email exactly once, even when the queue redelivers or a worker crashes mid-send.'
contribution: 'Solo project: architecture, Terraform, FastAPI backend and worker, React console, failure-injection tests and evaluation.'
setting: 'CSCI 5253 Datacenter Scale Computing · CU Boulder · Fall 2026'
breakdown: true
paper: 'https://github.com/basechildren/leedz/blob/main/report/LeadPulse_Report.pdf'
paperLabel: 'Project report'
overview:
  problem: 'Property managers answer the same renter questions all day, and the answers are buried in lease PDFs. Automating that is easy to get wrong on a cloud queue: Pub/Sub delivers at least once and Cloud Run instances can stop mid-request, so a naive pipeline either loses an inquiry or emails a renter twice. A model answering from a lease also has to cite its source and know when a person should decide.'
  built: 'A two-tier Cloud Run system with a transactional outbox, lease-fenced workers and an IN_PROGRESS send guard, plus cited lease retrieval, a manager console and a live voice agent.'
architectureImage: '../../assets/leadpulse/system-map.webp'
architectureAlt: 'LeadPulse system map on Google Cloud. Test clients and a Gmail inbox feed the API service on Cloud Run, which writes to Firestore and publishes to Pub/Sub. The inquiry worker on Cloud Run reads lease packets from Cloud Storage, calls the Gemini API and sends through the Gmail API. Failed deliveries go to a dead-letter topic, Cloud Scheduler runs a recovery sweep, and Talk to an agent uses Gemini Live.'
screenshot:
  src: '../../assets/leadpulse/console-inbox.webp'
  alt: 'LeadPulse console inbox. An inquiry from a prospect asks about a cat, the security deposit, parking and a lower rent. Three questions are answered automatically with lease citations, and the rent question waits under Needs your answer for the manager.'
  caption: 'One email, four questions. Three are answered from the lease with page and section citations. The rent question is held for the manager, who can answer it and save the answer to the property details.'
systemPathLabel: 'System design'
systemPathHeading: 'Two failure boundaries between a renter and their reply'
systemPathDescription: 'Pub/Sub can redeliver and any instance can stop mid-request, so intake and sending are each guarded. Select the diagram to open it full size.'
proof:
  - value: 'Exactly-once email'
    label: '19 failure-injection tests (dropped publish, worker crash mid-send, Redis outage). Ten duplicate submits still send one email.'
  - value: '4.3× lower median latency'
    label: 'Scaling from 1 to 8 workers cut median latency from 763 to 179 ms over 200 inquiries, repeated three times.'
  - value: '96.7% top-5 clause recall'
    label: 'On 41 labeled questions, every citation was correct and every question that needed a person was escalated.'
systemPath:
  - title: 'Intake'
    purpose: 'Accept every inquiry once, from the console or a real inbox.'
    technical: 'The FastAPI service hashes each source ID and writes the inquiry with a pending outbox flag in one Firestore transaction before returning 202. Only the call that created the record publishes to Pub/Sub, so ten duplicate submits enqueue one message. Gmail intake syncs from a stored history cursor and enters the same transaction.'
  - title: 'Claim'
    purpose: 'Let only one worker own an inquiry at a time.'
    technical: 'Pub/Sub pushes to a separate worker service. The worker claims the inquiry by bumping a generation counter and setting a 120-second lease. A second worker gets a 503 and backs off, and every later write checks both the generation and the lease.'
  - title: 'Answer'
    purpose: 'Answer only from the lease and hand the rest to a person.'
    technical: 'BM25S search over the property lease packet in Cloud Storage returns candidate clauses. Gemini 3.1 Flash-Lite extracts the questions and may only pick from the returned chunk IDs, so every answer cites a file, page and section. Rent negotiation, lease changes, questions about other residents and prompt injections go to the manager.'
  - title: 'Send'
    purpose: 'Never email a renter twice, even if a worker stops mid-send.'
    technical: 'Each delivery is marked IN_PROGRESS before the Gmail API call and SENT after it. If a worker crashes and another takes over the expired lease, it sees IN_PROGRESS and routes the inquiry to review instead of sending again. The manager gets a summary of anything that needs an answer.'
  - title: 'Recover'
    purpose: 'Recover stuck work and keep the stack reproducible.'
    technical: 'A Cloud Scheduler sweep every 5 minutes republishes any inquiry whose publish failed, and messages that fail more than 10 pushes land in a dead-letter topic. Terraform provisions everything in two stages, with private services and one service account per role.'
---

## Talk to an agent

Prospects can also click **Talk to an agent** for a live voice conversation in the browser. The API bridges the call over WebSocket to Gemini Live, and the agent's lease search tool uses the same retrieval and escalation rules as email. When the call ends, the transcript goes back to the worker for the follow-up email.

## Testing and evaluation

- **254 unit and integration tests** run in CI on every push, covering idempotency, claim leases, generation fences, uncertain sends, citations and fair-housing rules.
- **19 failure-injection tests** run against the Docker stack: a dropped publish recovered by the sweep, a worker crash with lease expiry, an uncertain send routed to review, ten concurrent replays producing one email, the dead-letter path, a Redis outage and Gmail push replay.
- **41 labeled questions** measure answer quality: 96.7% top-5 clause recall (29 of 30), 100% citation accuracy (22 of 22) and 100% escalation recall (11 of 11).

Escalation precision is 57.9% (11 of 19) on purpose. Every question that needed a person was caught, and the eight extra escalations were lease questions phrased in ways lexical search did not match, so the system asked rather than guessed.

## Scaling

200 unique inquiries at client concurrency 8 on the Docker stack, repeated three times (median of the runs):

| Workers | Median latency | Median queue wait | p95 latency |
| --- | --- | --- | --- |
| 1 | 763 ms | 604 ms | 1,081 ms |
| 2 | 482 ms | 392 ms | 636 ms |
| 4 | 259 ms | 180 ms | 2,050 ms |
| 8 | 179 ms | 76 ms | 2,065 ms |

Adding workers drained the queue wait, with zero failed or duplicate emails across every run. The p95 jump at 4 and 8 workers came from the single test client, not the workers: each inquiry needs only about 20 ms of worker time.

## Cost

At us-central1 list prices, 1,000 inquiries cost about **$0.013** without a model call and about **$0.49** with Gemini. Both Cloud Run services scale to zero, so an idle system costs close to nothing.

## Scope and limits

All six properties and their lease packets are synthetic. Throughput above 8 workers was estimated from warm timings rather than load-tested, a dropped publish can wait up to 5 minutes for the sweep, and lexical search misses some unfamiliar phrasing, which a semantic fallback would improve.
