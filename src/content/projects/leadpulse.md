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
contribution: 'Solo project for CSCI 5253 Datacenter Scale Computing (Fall 2026): architecture, Terraform, backend, console, tests and evaluation.'
breakdown: true
paper: 'https://github.com/basechildren/leedz/blob/main/report/LeadPulse_Report.pdf'
paperLabel: 'Project report'
systemPathLabel: 'Event-driven architecture'
systemPathHeading: 'Transactional outbox to lease-fenced workers'
systemPathDescription: 'Each inquiry is written once, published once, and claimed by exactly one worker, with a sweep that recovers anything stuck.'
proof:
  - value: 'Exactly-once email'
    label: '19 failure-injection tests (dropped publish, worker crash mid-send, Redis outage). Ten duplicate submits still send one email.'
  - value: '4.3× lower median latency'
    label: 'Scaling from 1 to 8 workers cut median latency from 763 to 179 ms over 200 inquiries, repeated three times.'
  - value: '96.7% top-5 clause recall'
    label: 'On 41 labeled questions, every citation was correct and every question that needed a person was escalated.'
systemPath:
  - title: 'API intake'
    purpose: 'Accept an inquiry without ever losing it or publishing it twice.'
    technical: 'A FastAPI service on Cloud Run writes the inquiry and an outbox record in one Firestore transaction, then publishes to Pub/Sub.'
  - title: 'Worker lease'
    purpose: 'Make sure only one worker can send each reply.'
    technical: 'A separate Cloud Run worker claims each inquiry with a lease and a generation counter, so redelivered or retried messages cannot double-send.'
  - title: 'Cited answer'
    purpose: 'Answer lease questions and hand off anything that needs a person.'
    technical: 'Retrieval over the property lease packet returns page and section citations. Rent negotiation, lease changes, tours and questions about other residents go to the property manager.'
  - title: 'Recovery'
    purpose: 'Recover stuck work and keep the stack reproducible.'
    technical: 'A Cloud Scheduler sweep republishes anything stuck. Terraform provisions everything in two stages, with private services and one service account per role.'
---

LeadPulse reads a renter's email, answers what the lease covers with page and section citations, and hands anything that needs a person (rent negotiation, lease changes, tours, questions about other residents) to the property manager.

**Cost:** about $0.013 per 1,000 inquiries at list price without a model call, and both tiers scale to zero when idle.

The data is synthetic, and throughput above 8 workers was estimated rather than load-tested.
