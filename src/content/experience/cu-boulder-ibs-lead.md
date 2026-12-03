---
organization: 'University of Colorado Boulder · Institute of Behavioral Science'
title: 'Lead Technical Research Assistant'
period: 'March 2023 – May 2025'
order: 3
visibility: 'public'
organizationMark: 'cu-boulder'
context: 'Concurrent IBS research appointment'
highlight: '200+ hrs Hindi AWS speech pipeline (40.1% → 30.1% WER CLM), 111K+ state legislative bills (40% fewer API calls), and PyTorch/ResNet50 vision research.'
relatedProject: "building-indian-parliamentary-datasets"
---

- Built the production AWS Hindi speech pipeline (Amazon S3, Transcribe, Translate) covering **300+ campaign speeches** and **200+ hours (`40+ GB`)** across 2014, 2019, and 2024; the 2024 run transcribed and translated **181 speeches (~110 hours)** at roughly **$0.03 per audio-minute**.
- Trained an Amazon Transcribe custom language model on **~110K words** of official Hindi transcripts, reducing Word Error Rate (WER) from **40.1% to 30.1%** on held-out evaluation audio.
- Collected **111,000+ U.S. state bill records** (2008–2023) from four NCSL archives and built a resumable LegiScan API client with response caching, HTTP 429 backoff, and per-bill checkpoints—cutting redundant API requests by **~40%**.
- Collaborated with PhD researchers to build a **PyTorch / truncated ResNet50** embedding and unsupervised k-means clustering pipeline studying visual bias in *New York Times* COVID-19 imagery.

<details>
<summary>Audio ingestion &amp; checkpointing details</summary>

- Standardized collected rally audio to 16 kHz WAV and staged runs in Amazon S3 with a durable job manifest so reruns skipped completed files automatically.
- Applied byte-aware text chunking before Amazon Translate requests to prevent API limit failures across long transcripts.

</details>
