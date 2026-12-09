---
title: 'SeeMyRace'
domain: 'Software Engineering'
featured: true
order: 3
visibility: 'public'
presentation: 'case-study'
topology: 'seemyrace'
tech: ['Flask', 'PostgreSQL + pgvector', 'InsightFace / ArcFace', 'PaddleOCR', 'YOLOv8', 'Google Drive API', 'Docker']
privateRepo: true
link: 'https://seemyrace.ecolocate.org/'
summary: "Multimodal marathon photo search matching athletes by bib number or selfie, backed by authenticated match verification and GPX course creation."
contribution: "Owned authenticated athlete confirm/deny review, GPX-validated race creation, admin & upload/search workflows (32 commits · 7 merged PRs across 24 paths), and bib OCR/SWT evaluation."
setting: "CU Boulder CS Senior Capstone · now a live commercial service"
settingLabel: 'CS Senior Capstone → Commercial Service'
orgs: ['cu-boulder']
award: '1st of 32 teams at the 2025 CU Boulder CS Capstone Expo, ahead of NASA/JPL, Northrop Grumman & Boeing-sponsored teams'
status: 'Live production service · Private repository'
systemPathLabel: 'Multimodal retrieval architecture'
systemPathHeading: 'Parallel bib OCR and face-vector search converging in athlete review'
systemPathDescription: 'Person crops fan out into independent PaddleOCR and ArcFace/pgvector retrieval branches, scoped by race, before athletes confirm matches.'
proof:
  - value: "32 commits · 7 PRs"
    label: "Shipped across 24 paths spanning Flask routes, Peewee models, admin portal, upload/search UI, and GPX validation."
  - value: "Live commercial product"
    label: "Continued beyond capstone into production at seemyrace.ecolocate.org for real race events."
  - value: "<50 ms vector search"
    label: "Capstone pgvector face lookup & ~30% higher recall on hard images when pairing face embeddings with bib OCR."
systemPath:
  - title: 'Idempotent Drive intake'
    purpose: 'Synchronize bulk event photography without exposing half-processed galleries.'
    technical: 'Google Drive file IDs act as idempotency keys. A single-worker queue bounds GPU/model memory, startup recovery requeues interrupted jobs, and public galleries filter out unfinished rows.'
  - title: 'YOLOv8 body detection'
    purpose: 'Isolate individual runners in crowded frames before downstream recognition runs.'
    technical: 'YOLOv8l person crops with Intersection-over-Union (IoU) overlap suppression replaced earlier face-to-torso heuristics, allowing bib recognition to succeed even when a runner’s face is turned away.'
  - title: 'Bib OCR branch'
    purpose: 'Extract blurry, angled, or alphanumeric bib text from torso regions.'
    technical: 'Following my Stroke Width Transform (SWT)/Tesseract and multi-OCR evaluations, the team’s PaddleOCR pipeline scans 15–95% of each body crop, applies unsharp masking and CLAHE (contrast-limited adaptive histogram equalization), upscales small crops, and filters candidates above 0.75 confidence.'
  - title: 'ArcFace + pgvector branch'
    purpose: 'Retrieve visually similar runners by selfie strictly within the selected race.'
    technical: 'InsightFace (ArcFace) upgraded embeddings from 128-d FaceNet to 512-d vectors stored inside PostgreSQL + pgvector—keeping relational event data and cosine-distance vector search in one transactional database.'
  - title: 'Athlete verification & GPX'
    purpose: 'Turn uncertain multimodal candidates into per-user confirmed galleries with course context.'
    technical: 'Bib and face matches are unioned and deduplicated per race. My confirm/deny workflow persists timestamped, signed-in user decisions (`pending`, `confirmed`, `denied`), paired with sanitized GPX course uploads during race creation.'
overview:
  problem: "Marathon photos suffer from motion blur, glare, occluded faces, and folded bibs—making any single vision model brittle. Athletes need fast multimodal search and a clean way to confirm or reject uncertain matches."
  built: "On the founding CU Boulder capstone team, I built the authenticated athlete confirm/deny review workflow, GPX-backed race creation, admin portal and upload/search interfaces, and early bib OCR/Stroke Width Transform (SWT) evaluations. Teammates later extended the production YOLOv8, PaddleOCR, and ArcFace retrieval pipeline."
---

## Engineering highlights

- **Full-stack ownership across 24 paths:** Authored **32 commits** (`27` direct change commits) landing via **7 merged pull requests** covering Flask routes, Peewee ORM persistence, Jinja templates, JavaScript, CSS, input validation, and user-facing error handling.
- **Athlete verification workflow:** Built the authenticated per-user confirm/deny flow that records timestamped verification state (`pending`, `confirmed`, `denied`) for each candidate match—turning noisy automated recall into auditable user decisions.
- **GPX-backed race creation:** Engineered race-course file ingestion with extension allowlisting, filename sanitization, extracted course metadata persistence, and coordinated frontend/backend validation.
- **Admin portal from spec to ship:** Defined portal requirements and Figma direction, drove ticket scoping, and co-developed the Flask/Jinja admin backend and feedback states.
- **Bib-recognition failure analysis:** Evaluated Canny-backed **Stroke Width Transform (SWT)**, Tesseract, EasyOCR, and PaddleOCR across glare, motion blur, and crop-isolation failure modes before the team standardized on body-first PaddleOCR.

## Architecture decisions

- **Unified relational + vector storage:** Migrating from MongoDB float arrays to **PostgreSQL + pgvector** kept races, photos, body crops, athlete reviews, and 512-d face vectors transactionally consistent without operating a separate vector store.
- **Body-first branching:** Detecting runner bounding boxes before running OCR lets bib search succeed even when a runner’s face is occluded, while independent ArcFace retrieval recovers photos when a bib is folded or blocked.
- **Alphanumeric bib normalization:** Evolved from rigid numeric length assumptions to normalized alphanumeric candidates (up to 8 characters) with exact and containment matching.
- **Model licensing awareness:** While [InsightFace source code](https://github.com/deepinsight/insightface) is MIT-licensed, its pretrained [buffalo_l weights](https://github.com/deepinsight/insightface/tree/master/model_zoo) carry non-commercial research restrictions—tracked explicitly as part of production compliance.

## Scope and measurement

SeeMyRace (team CS24) took **1st place out of 32 undergraduate teams** at the CU Boulder Engineering Projects Expo 2025 Computer Science capstone competition, ahead of teams sponsored by NASA/JPL, Northrop Grumman, and Boeing ([mentor's announcement](https://www.linkedin.com/pulse/griffmonsters-see-my-race-ecolocate-take-1st-3rd-cu-griff-ph-d--zzu8c/), [Expo 2025 program](https://www.colorado.edu/engineering/media/15105)).

Following the capstone, SeeMyRace continued as a live commercial service at [seemyrace.ecolocate.org](https://seemyrace.ecolocate.org/). My verified ownership spans athlete verification, GPX race creation, admin and upload/search workflows, and early OCR/SWT evaluation; teammates led subsequent YOLOv8, PaddleOCR, and 512-d ArcFace upgrades. Capstone team measurements on the earlier 128-d pipeline showed `<50 ms` pgvector face search, `<100 ms` UI latency during async bulk uploads, and `~30%` higher recall on hard images (informal capstone benchmarks rather than a repo-committed controlled study). The repository remains private.
