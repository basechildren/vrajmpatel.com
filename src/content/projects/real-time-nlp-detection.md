---
title: 'HateBlocker: Classical NLP & Toxicity Detection'
domain: 'Machine Learning'
featured: false
order: 5
presentation: 'code'
visibility: 'public'
tech: ['Python', 'scikit-learn', 'XGBoost', 'TF-IDF', 'FastAPI', 'Chrome Extension']
github: 'https://github.com/PatVraj/hate-blocker/tree/main'
summary: 'Five-person toxicity-filtering system (24,783 tweets). Owned the classical-ML pipeline: 5,000-term TF-IDF + 17 stylometric features; XGBoost hit 90.72% held-out accuracy and ships as the default FastAPI model.'
contribution: 'Owned EDA, 5,000-term TF-IDF + 17 stylometric features, grid-searched classical baselines, and the default XGBoost serving artifact (within 1 point of GPU BERT without GPU inference).'
---

In a five-person project filtering toxic posts via a Chrome extension and FastAPI service (24,783 labeled tweets; 2,479 held-out test examples), I owned the classical-ML track: exploratory analysis, a 5,000-term TF-IDF vocabulary paired with 17 engineered stylometric features, and grid-searched logistic regression, SVM, random forest, naive Bayes, and XGBoost baselines.

XGBoost achieved **90.72% test accuracy**, within one point of teammates’ fine-tuned GPU BERT (`91.61%`) without GPU serving overhead, and serves as the default serialized model in the team’s FastAPI backend. Minority hateful-class recall remained `0.24`, documented as the primary target for class-reweighting follow-up.
