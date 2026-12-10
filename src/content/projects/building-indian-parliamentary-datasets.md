---
title: 'Indian Parliamentary Data'
domain: 'Data Engineering'
featured: true
order: 2
visibility: 'public'
presentation: 'case-study'
topology: 'parliamentary'
access: "These pipelines were built for university research groups, so the code and datasets aren't published here. The interactive preview below uses illustrative records. I'm glad to walk through the code and design in an interview."
tech: ['Python', 'Selenium', 'SQLite', 'Amazon Transcribe', 'Amazon Translate', 'Amazon S3', 'PyMuPDF', 'Google Speech-to-Text', 'Azure Speech', 'Deepgram Nova-2', 'NeuralSpace', 'Whisper']
summary: "Restartable speech and archival pipelines transforming 200+ hours of Hindi campaign audio and 1951–2024 parliamentary PDFs into auditable research datasets."
contribution: "Led 6-engine ASR benchmarking at CU Studio Lab, built the AWS speech pipeline at CU IBS, and engineered Princeton’s fault-tolerant parliamentary scraper and normalization stack."
setting: "CU Boulder Studio Lab & IBS · Princeton University"
settingLabel: 'Studio Lab, IBS & Princeton'
orgs: ['cu-boulder', 'princeton']
status: "Completed research pipeline · May 2026"
proof:
  - value: "40.1% → 30.1% WER"
    label: "10-point Word Error Rate drop using a 110K-word Hindi custom language model on held-out rally audio."
  - value: "200+ hours · $0.03/min"
    label: "300+ campaign speeches (40+ GB) transcribed & translated on AWS; 181 speeches in 2024 (~$216 total spend)."
  - value: "1951–2024 archives"
    label: "Resumable SQLite scraper + PyMuPDF extraction across Lok Sabha and Rajya Sabha parliamentary PDFs."
systemPathLabel: 'Pipeline topology'
systemPathHeading: 'Two specialized pipelines unified by checkpointed recovery'
systemPathDescription: 'Campaign speech processing (AWS) and archival PDF ingestion (SQLite + PyMuPDF) preserve raw, intermediate, and normalized stages independently.'
systemPath:
  - title: 'Multi-vendor ASR evaluation'
    purpose: 'Benchmark accuracy and domain-name handling before locking in cloud dependencies.'
    technical: 'Evaluated six Hindi speech-to-text engines (Amazon Transcribe, Google, Azure, Deepgram Nova-2, NeuralSpace, Whisper) by Word Error Rate (WER) plus Google, AWS, and Azure translation APIs at CU Boulder Studio Lab.'
  - title: 'S3 speech & translation pipeline'
    purpose: 'Convert 200+ hours of campaign rally audio into English transcripts cost-effectively and idempotently.'
    technical: 'Standardized audio to 16 kHz WAV in Amazon S3 behind a durable job manifest so reruns skip completed files. Trained a ~110K-word Amazon Transcribe custom language model and applied byte-aware chunking for Amazon Translate (~$0.03/audio-min).'
  - title: 'Resumable archive scraping'
    purpose: 'Collect multi-decade parliamentary records without restarting after network or pagination drops.'
    technical: 'Built fault-tolerant Selenium scrapers for India’s Parliament Digital Library spanning 1951–2024 (Lok Sabha and Rajya Sabha chambers) with SQLite cursor persistence across multi-day runs.'
  - title: 'PDF extraction & fuzzy normalization'
    purpose: 'Turn inconsistent historical ministry labels and multi-page statements into clean tabular records.'
    technical: 'Parsed thousands of parliamentary PDFs with PyMuPDF, evaluated OCR approaches for scanned pages, and mapped legacy ministry names via fuzzy matching while retaining original raw strings.'
  - title: 'Auditable checkpoint review'
    purpose: 'Ensure every automated transcription or normalization step remains inspectable by political scientists.'
    technical: 'Raw media, intermediate transcripts/PDF text, and standardized mappings live in distinct layers so researchers can verify edge cases and resume interrupted batches cleanly.'
overview:
  problem: "Political-science archives combine noisy regional-language rally audio, fragile paginated web portals, scanned multi-decade PDFs, and shifting ministry names. One network drop or opaque transformation can invalidate days of data collection."
  built: "Across three connected research appointments at CU Boulder Studio Lab, CU Boulder IBS, and Princeton University, I benchmarked six speech engines, shipped the production AWS Hindi speech pipeline, and built Princeton’s resumable archival ingestion and PDF normalization system."
---

## Studio Lab: 6-engine evaluation phase

At CU Boulder’s Studio Lab (Jan–Apr 2024), I designed Word Error Rate (WER) benchmarks across **six Hindi speech-to-text engines** (Amazon Transcribe, Google Speech-to-Text, Azure Speech, Deepgram Nova-2, NeuralSpace, and Whisper), alongside parallel translation comparisons across Google Cloud Translation, Amazon Translate, and Azure Translator. Evaluating domain adaptation for Indian political names and regional vocabulary directly informed the choice of **Amazon Transcribe** for production.

<h2 id="ibs-production-speech-pipeline-2024">IBS: production speech pipeline</h2>

Under my concurrent research appointment at CU Boulder IBS, I built the end-to-end AWS speech pipeline spanning **2014, 2019, and 2024** campaign rallies: more than **300 speeches** and **200+ hours (`40+ GB`)** of audio in total. Audio was resampled to 16 kHz WAV, staged in Amazon S3 with a resumable job manifest, and processed through Amazon Transcribe and byte-chunked Amazon Translate. The 2024 corpus alone transcribed and translated **181 of 182 collected speeches (~110 hours)** for roughly **$216 total AWS spend (~$0.03 per audio-minute)**.

Training an Amazon Transcribe **custom language model** on roughly **110K words** of official Hindi transcripts cut Word Error Rate from **40.1% to 30.1%** on held-out evaluation audio. Transcripts were then reconciled back to source video metadata via fuzzy title matching.

## Princeton: parliamentary archive engineering

Under a separate engineering appointment at **Princeton University** (Jan 2025–May 2026), I engineered collection and parsing workflows for **1951–2024** records from both chambers of India’s Parliament (**Lok Sabha**, the lower house, and **Rajya Sabha**, the upper house). Dynamic Selenium pagination was backed by **SQLite checkpoint tables** so multi-day runs resumed cleanly after interruptions. One retained checkpoint database captures **2,526 Lok Sabha debate records** spanning 1985–2024 (8th–18th Lok Sabha) as part of the wider archive.

Thousands of downloaded PDF statements were extracted with **PyMuPDF**, paired with OCR evaluation for older scanned pages, and mapped to a standardized ministry taxonomy using reviewable fuzzy matching.

## Engineering decisions

- **Evidence before vendor lock-in:** Benchmarked six ASR providers quantitatively on target Hindi political audio before committing production AWS spend.
- **Restartable state at every I/O boundary:** S3 manifests (audio) and SQLite checkpoints (scraping) make multi-day runs safely idempotent.
- **Layered immutability:** Keeping raw artifacts, extracted text, and normalized ministry labels separate lets researchers audit every automated transformation.
- **Corpus separation:** Campaign speech datasets (2014, 2019, 2024) and parliamentary document archives (1951–2024) remain cleanly separated so coverage claims never conflate.

## Scope and measurement

The `40.1% → 30.1%` WER gain was measured on a single held-out speech against edited official Hindi reference text rather than a full-corpus verbatim benchmark. This work spanned three distinct paid appointments: CU Boulder Studio Lab (Jan–Apr 2024), CU Boulder IBS (2024 speech pipeline), and Princeton University (Jan 2025–May 2026); see [Experience](/experience/) for appointment boundaries.
