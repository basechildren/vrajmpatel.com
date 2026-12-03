---
organization: 'University of Colorado Boulder · Institute of Behavioral Science'
title: 'Systems Integration Engineer'
period: 'May 2025 – Present'
order: 1
visibility: 'public'
organizationMark: 'cu-boulder'
highlight: 'FastAPI/React/PostgreSQL ticket platform (10.8K tickets), BERT routing (+5.36 macro-F1), 66% dashboard bundle cut, and AD offboarding automation.'
relatedProject: "operational-ticket-intelligence"
---

- Architecting and shipping a FastAPI, React/TypeScript, and PostgreSQL support-operations platform reconciling **10,803 Freshdesk tickets** (`35,001` conversations) with durable watermarks, per-record idempotent upserts, and fail-closed readiness checks.
- Fine-tuned a BERT ticket-routing candidate on **6,137 tickets** reaching **82.63% sealed-test accuracy** and **0.7563 macro-F1** (+3.11 accuracy and +5.36 macro-F1 over XGBoost), keeping predictions strictly advisory behind human approval.
- Cut the analytics visualization payload by **61% raw and 66% gzip** (`361 KB → 123 KB`) by replacing Plotly with Recharts and accessible chart tables; persisted snapshot reads measure **24.2 ms p50 / 45.8 ms p95**.
- Automated Active Directory offboarding cleanup in PowerShell, reducing typical group-cleanup time from **~15 minutes to under 1 minute** per user.

<details>
<summary>Infrastructure, security &amp; endpoint operations</summary>

- Containerized the platform for CU Boulder’s Red Hat OpenShift environment and worked on Microsoft Entra ID single sign-on integration for campus access.
- Managed Windows Autopilot and Jamf Pro enrollment and security compliance for **50+ endpoints** under CU Boulder’s restricted-data Secure Compute tier.

</details>
