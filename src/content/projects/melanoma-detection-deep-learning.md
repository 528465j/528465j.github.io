---
title: "AI-Driven Melanoma Detection"
valueLine: "A PyTorch deep-learning model for classifying dermoscopic melanoma images, built for early-detection use in healthcare."
themes: ["technical-ai-ml"]
tools: ["python-ml-dl"]
roles: ["data-scientist", "ai-ml-specialist"]
employer: "aihi"
metrics: ["+11% accuracy on imbalanced data", "93% precision", "Convergence time cut by 25%", "15,000+ images, 88% GPU utilisation"]
evidence: { type: "none", note: "The work behind these figures was done within the internal systems of the Australian Institute of Health Innovation and on NCI's Gadi supercomputer. Presented through explanation." }
order: 3
---

Built and evaluated a PyTorch model to classify dermoscopic images of melanoma at the Australian Institute of Health Innovation. Engineered domain-specific transformations such as rotational invariance and noise reduction to improve generalisation, lifting accuracy by 11% on imbalanced data. Used StepLR dynamic learning-rate scheduling to cut convergence time by 25% while holding precision at 93%.

Ran rigorous evaluation across more than 50 epochs, reporting AUC-ROC and F1 for transparency against clinical-grade expectations, and processed over 15,000 high-resolution images on NCI Gadi HPC at 88% GPU utilisation. Added Grad-CAM visualisations so clinicians could inspect the model's decision regions.
