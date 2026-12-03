---
title: 'Automated Interview Scoring'
domain: 'Machine Learning'
featured: false
order: 7
presentation: 'code'
visibility: 'public'
tech: ['SentenceTransformers', 'scikit-learn', 'TensorFlow', 'SHAP', 'Python']
github: 'https://github.com/PatVraj/automated-interview-scoring'
summary: 'Multimodal regression pipeline aligning 138 MIT mock interviews via MiniLM embeddings with lexical and 35 prosodic audio features, mutual-information selection, and SHAP interpretation.'
contribution: 'Question-turn embedding alignment (all-MiniLM-L6-v2), lexical & prosodic feature engineering, k-fold regressor benchmarking, and SHAP attribution.'
---

Graduate ML group project (CSCI 5622) predicting `Overall` and `Excited` interview ratings across 138 MIT mock interviews.

Interviewer turns align to canonical questions via `all-MiniLM-L6-v2` sentence embeddings (cosine similarity ≥ 0.40). Lexical signals (cohesion, type-token ratio, filler rate, sentiment) and 35 averaged prosodic features are ranked by mutual information and evaluated across k-fold gradient-boosting, random-forest, and feed-forward regressors with SHAP feature-importance notebooks.
