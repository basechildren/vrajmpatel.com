---
title: 'Hybrid Home & Cloud Infrastructure'
domain: 'Systems Infrastructure'
featured: false
order: 4
presentation: 'code'
visibility: 'public'
tech: ['Terraform', 'Oracle Cloud', 'Docker Compose', 'LiteLLM', 'PostgreSQL + pgvector', 'TrueNAS', 'Tailscale']
github: 'https://github.com/PatVraj/home-cloud-infra'
summary: 'Terraform defined Oracle Cloud ARM node plus local Docker Compose AI gateway (LiteLLM, Ollama, Open WebUI + pgvector, n8n) and TrueNAS services behind Tailscale.'
contribution: 'Provisioning automation with availability domain retry logic, internal only DB networking, and reproducible self hosted service stacks.'
---

Personal hybrid infrastructure spanning local TrueNAS SCALE / Docker nodes and a Terraform managed Oracle Cloud A1 instance, with automated retry deployment across availability domains when ARM capacity is constrained.

Runs a self hosted AI gateway (`LiteLLM` routing across local `Ollama` and hosted models), `Open WebUI` backed by `PostgreSQL + pgvector`, and `n8n` automation, isolating database traffic on internal Docker networks with private Tailscale access.
