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
---

LeadPulse reads a renter's email, answers what the lease covers with page and section citations, and hands anything that needs a person (rent negotiation, lease changes, tours, questions about other residents) to the property manager.

An API service on Cloud Run saves each inquiry and an outbox record in one Firestore transaction, then publishes it to Pub/Sub. A separate worker service claims it with a lease and a generation counter, searches the property's lease packet, and sends the reply. A Cloud Scheduler sweep republishes anything that got stuck. Terraform provisions the whole stack in two stages, with private services and one service account per role.

- **Exactly-once email under failure:** 19 Docker tests inject a dropped publish, a worker crash mid-send and a Redis outage. Ten duplicate submits still produce one email.
- **Worker scaling:** going from 1 to 8 workers cut median latency 4.3× (763 to 179 ms over 200 inquiries, repeated three times) with no failed or duplicate emails.
- **Cost:** about $0.013 per 1,000 inquiries at list price without a model call, and both tiers scale to zero when idle.
- **Answer quality:** on 41 labeled questions, the right clause appeared in the top 5 results 96.7% of the time, every citation was correct, and every question that needed a person was escalated.

The data is synthetic, and throughput above 8 workers was estimated rather than load-tested.
