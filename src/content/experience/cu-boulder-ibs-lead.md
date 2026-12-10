---
organization: 'University of Colorado Boulder · Institute of Behavioral Science'
title: 'Lead Technical Research Assistant'
period: 'March 2023 – May 2025'
order: 3
visibility: 'public'
organizationMark: 'cu-boulder'
context: 'Concurrent IBS research appointment'
highlight: "Built the AWS pipeline that transcribed and translated 200+ hours of Hindi campaign speeches, alongside legislative data and computer vision research."
relatedProject: "building-indian-parliamentary-datasets"
---

- Built the production AWS Hindi speech pipeline (S3, Transcribe, Translate) for **300+ campaign speeches**, **200+ hours** of audio across 2014, 2019, and 2024, at about **$0.03 per audio minute**.
- Trained an Amazon Transcribe custom language model on **~110K words** of official transcripts, cutting Word Error Rate from **40.1% to 30.1%**.
- Collected **111,000+ U.S. state bill records** (2008–2023) with a resumable LegiScan client that cut redundant API calls by **~40%**.
- Built a **PyTorch ResNet50** embedding and k-means clustering pipeline with PhD researchers to study visual bias in *New York Times* COVID-19 imagery.

<details>
<summary>Audio ingestion &amp; checkpointing details</summary>

- Standardized rally audio to 16 kHz WAV and tracked runs in an S3 job manifest, so reruns skipped finished files.
- Chunked long transcripts by byte size before Amazon Translate calls to stay under API limits.

</details>
