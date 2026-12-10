---
title: 'Diabetes Risk Modeling & SHAP Analysis'
domain: 'Machine Learning'
featured: false
order: 6
presentation: 'code'
visibility: 'public'
tech: ['TensorFlow', 'Keras Tuner', 'scikit-learn', 'SHAP', 'Pandas', 'NumPy']
github: 'https://github.com/PatVraj/Classifying-Diabetes/tree/main'
summary: 'Built SVM (74.8%) and Hyperband-tuned Keras neural network (75.5%) plus SHAP DeepExplainer analysis on a balanced 70,692-row CDC BRFSS sample, cutting tuning compute ~40%.'
contribution: 'Implemented coarse-to-fine SVM GridSearchCV, 133-trial Keras Tuner Hyperband search with early stopping, and SHAP DeepExplainer feature attribution.'
---

Three-person ML study (CSCI 4502) on CDC BRFSS 2015 health survey records (`400,000+` respondents) using the balanced `70,692`-row diabetes-indicators dataset to evaluate screening recall–precision tradeoffs.

I built the **SVM** (`74.8%` test accuracy), **Keras neural network** (`75.5%` test accuracy after a 133-trial Keras Tuner Hyperband search), and **SHAP DeepExplainer** interpretability suite, cutting tuning compute by ~40% through coarse-to-fine grid search and early stopping. General health, BMI, high blood pressure, age, and cholesterol emerged as the strongest SHAP drivers.
