---
title: "Sparse random projection"
kind: models
order: 14
line: "Shrink medical images to fewer dimensions and keep the detail that matters for a diagnosis."
result: "Compresses high-dimensional medical images by 65% and cuts feature-extraction time by 35% against PCA, with the diagnostic detail kept."
headline: "65% dimensionality reduction"
where: "Australian Institute of Health Innovation"
employer: aihi
tools: ["Python", "OpenCV"]
stack: ["python-ml-dl"]
themes: ["technical-ai-ml"]
roles: ["data-scientist", "data-engineer"]
outcomes: ["65% dimensionality reduction", "Feature-extraction time cut by 35% against PCA", "10,000+ images standardised", "Scales to 3D with under 10% code change"]
evidence: { type: "none", note: "The work behind these figures was done within the internal systems of the Australian Institute of Health Innovation." }
---

I built a feature-extraction pipeline that uses sparse random projection to compress three-dimensional medical images into two-dimensional slices a clinician can read. It reduced dimensionality by 65% while keeping the diagnostically important features.

OpenCV preprocessing, with automated cropping and noise reduction, standardised more than 10,000 images of mixed quality.

The features combine pixel-intensity histograms, texture gradients and pixel-difference matrices. Sparse matrix operations cut feature-extraction time by 35% against PCA, and the pipeline moves to full 3D analysis with under 10% code change.
